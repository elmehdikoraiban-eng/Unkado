import "server-only";
import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { db } from "@/lib/server/db";

/**
 * Comptes classiques : nom complet, email, téléphone et mot de passe.
 * Le navigateur garde un jeton secret (cookie) ; la base ne garde que son empreinte.
 */
export const SESSION_COOKIE = "mn_s";
export const SIGNED_IN_COOKIE = "mn_in";
const ADMIN_COOKIE = "mn_admin";
const TWO_YEARS = 60 * 60 * 24 * 365 * 2;

export type User = { id: string; name: string; role: string; email: string | null; phone: string | null; hasPassword: boolean; avatarUrl: string | null };

/** Adresse de la photo de profil ; elle change à chaque nouvelle photo. */
export const avatarUrl = (id: string, v: string | null) => (v ? `/api/avatar/${id}?v=${v}` : null);

export const TOKEN_RE = /^[A-Za-z0-9_-]{32,64}$/;

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

export function newToken(): string {
  return randomBytes(24).toString("base64url");
}

async function setSessionCookie(token: string) {
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: TWO_YEARS,
  });
  // Simple repère lisible par la page (aucun secret) : affiche « Mes dossiers » au lieu de « Connexion ».
  (await cookies()).set(SIGNED_IN_COOKIE, "1", { sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: TWO_YEARS });
}

/** Ouvre une nouvelle session pour ce compte sur ce navigateur. */
async function openSession(sql: NonNullable<Awaited<ReturnType<typeof db>>>, userId: string) {
  const token = newToken();
  await sql`insert into mn_sessions (token_hash, user_id) values (${hash(token)}, ${userId})`;
  await setSessionCookie(token);
}

export async function sessionToken(): Promise<string | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value ?? null;
  return token && TOKEN_RE.test(token) ? token : null;
}

const USER_COLS = `id, name, role, email, phone, (password_hash is not null) as "hasPassword", case when avatar_v is null then null else '/api/avatar/' || id || '?v=' || avatar_v end as "avatarUrl"`;

export async function userByToken(token: string): Promise<User | null> {
  if (!TOKEN_RE.test(token)) return null;
  const sql = await db().catch(() => null);
  if (!sql) return null;
  const h = hash(token);
  const rows = (await sql.query(
    `select ${USER_COLS} from mn_users where token_hash = $1 or id = (select user_id from mn_sessions where token_hash = $1)`,
    [h],
  )) as User[];
  return rows[0] ?? null;
}

export async function currentUser(): Promise<User | null> {
  const token = await sessionToken();
  return token ? userByToken(token) : null;
}

// ——— Mot de passe ———

export const PASSWORD_MIN = 8;

/** Numéro marocain ramené à une seule forme : « +212 6 12… », « 00212612… » et « 0612… » donnent « 0612… ». */
export function normalizePhone(raw: string): string {
  let d = raw.replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("212") && d.length === 12) d = `0${d.slice(3)}`;
  return d;
}

export const normalizeEmail = (raw: string) => raw.trim().toLowerCase();

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(password, salt, 32).toString("hex")}`;
}

function checkPassword(password: string, stored: string): boolean {
  const [salt, h] = stored.split(":");
  if (!salt || !h) return false;
  const got = scryptSync(password, salt, 32);
  const want = Buffer.from(h, "hex");
  return got.length === want.length && timingSafeEqual(got, want);
}

/** Email ou téléphone déjà pris par un autre compte. */
export async function taken(v: { email: string; phone: string }, exceptUserId?: string): Promise<"email" | "phone" | null> {
  const sql = await db();
  if (!sql) return null;
  const rows = (await sql`select id, lower(email) as email, phone from mn_users
    where lower(email) = ${v.email} or (phone = ${v.phone} and password_hash is not null)`) as Array<{ id: string; email: string | null; phone: string | null }>;
  const others = rows.filter((r) => r.id !== exceptUserId);
  if (others.some((r) => r.email === v.email)) return "email";
  if (others.some((r) => r.phone === v.phone)) return "phone";
  return null;
}

export async function createUser(input: { name: string; role: string; email: string; phone: string; password: string }): Promise<User> {
  const sql = await db();
  if (!sql) throw new Error("db unavailable");
  const rows = (await sql.query(
    `insert into mn_users (token_hash, name, role, email, phone, password_hash) values ($1, $2, $3, $4, $5, $6) returning ${USER_COLS}`,
    [hash(newToken()), input.name, input.role, input.email, input.phone, hashPassword(input.password)],
  )) as User[];
  await openSession(sql, rows[0].id);
  return rows[0];
}

/** Change le nom, l'email, le téléphone et, si donné, le mot de passe. */
export async function updateAccount(userId: string, v: { name: string; email: string; phone: string; password: string | null }) {
  const sql = await db();
  if (!sql) throw new Error("db unavailable");
  if (v.password) {
    await sql`update mn_users set name = ${v.name}, email = ${v.email}, phone = ${v.phone}, password_hash = ${hashPassword(v.password)},
              pin_fails = 0, locked_until = null where id = ${userId}`;
  } else {
    await sql`update mn_users set name = ${v.name}, email = ${v.email}, phone = ${v.phone} where id = ${userId}`;
  }
}

export type LoginResult = { ok: true; user: User } | { ok: false; reason: "wrong" | "locked" };

/** Connexion avec l'email ou le téléphone. Après 5 essais ratés, le compte est bloqué 15 minutes. */
export async function loginWithPassword(identifier: string, password: string): Promise<LoginResult> {
  const sql = await db();
  if (!sql) throw new Error("db unavailable");
  const id = identifier.trim();
  const rows = (id.includes("@")
    ? await sql.query(
        `select ${USER_COLS}, password_hash, pin_fails, (locked_until > now()) as locked from mn_users where lower(email) = $1 and password_hash is not null`,
        [normalizeEmail(id)],
      )
    : await sql.query(
        `select ${USER_COLS}, password_hash, pin_fails, (locked_until > now()) as locked from mn_users where phone = $1 and password_hash is not null`,
        [normalizePhone(id)],
      )) as Array<User & { password_hash: string; pin_fails: number; locked: boolean }>;
  const u = rows[0];
  if (!u) return { ok: false, reason: "wrong" };
  if (u.locked) return { ok: false, reason: "locked" };
  if (!checkPassword(password, u.password_hash)) {
    const fails = u.pin_fails + 1;
    await sql`update mn_users set pin_fails = ${fails >= 5 ? 0 : fails},
              locked_until = case when ${fails >= 5} then now() + interval '15 minutes' else locked_until end where id = ${u.id}`;
    return { ok: false, reason: fails >= 5 ? "locked" : "wrong" };
  }
  await sql`update mn_users set pin_fails = 0, locked_until = null where id = ${u.id}`;
  await openSession(sql, u.id);
  return { ok: true, user: { id: u.id, name: u.name, role: u.role, email: u.email, phone: u.phone, hasPassword: true, avatarUrl: u.avatarUrl } };
}

export async function signOut() {
  const token = await sessionToken();
  const sql = token ? await db().catch(() => null) : null;
  if (sql && token) await sql`delete from mn_sessions where token_hash = ${hash(token)}`;
  (await cookies()).delete(SESSION_COOKIE);
  (await cookies()).delete(SIGNED_IN_COOKIE);
}

// ——— Admin : un seul mot de passe, réglé dans Vercel (ADMIN_PASSWORD) ———

function adminSignature(password: string): string {
  return createHmac("sha256", password).update("mamanona-admin-v1").digest("hex");
}

/** Espaces ou retour à la ligne collés par erreur dans Vercel : on les ignore. */
function adminPassword(): string {
  return (process.env.ADMIN_PASSWORD ?? "").trim();
}

export function adminConfigured(): boolean {
  return !!adminPassword();
}

export async function isAdmin(): Promise<boolean> {
  const password = adminPassword();
  if (!password) return false;
  const value = (await cookies()).get(ADMIN_COOKIE)?.value ?? "";
  const expected = adminSignature(password);
  return value.length === expected.length && timingSafeEqual(Buffer.from(value), Buffer.from(expected));
}

export async function adminSignIn(attempt: string): Promise<boolean> {
  const password = adminPassword();
  if (!password) return false;
  const a = createHash("sha256").update(attempt).digest();
  const b = createHash("sha256").update(password).digest();
  if (!timingSafeEqual(a, b)) return false;
  (await cookies()).set(ADMIN_COOKIE, adminSignature(password), {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return true;
}

export async function adminSignOut() {
  (await cookies()).delete(ADMIN_COOKIE);
}

export async function setAvatar(userId: string, data: string | null) {
  const sql = await db();
  if (!sql) throw new Error("db unavailable");
  const v = data ? Date.now().toString(36) : null;
  await sql`update mn_users set avatar = ${data}, avatar_v = ${v} where id = ${userId}`;
  return avatarUrl(userId, v);
}

export async function avatarData(userId: string): Promise<string | null> {
  const sql = await db();
  if (!sql) return null;
  const rows = (await sql`select avatar from mn_users where id = ${userId}`) as Array<{ avatar: string | null }>;
  return rows[0]?.avatar ?? null;
}
