import "server-only";
import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { db } from "@/lib/server/db";

/**
 * Comptes sans vérification : un prénom, un rôle, un téléphone facultatif.
 * Le navigateur garde un jeton secret (cookie). Le même jeton, mis dans un « lien perso »,
 * permet de retrouver son compte sur un autre téléphone. La base ne garde que son empreinte.
 */
export const SESSION_COOKIE = "mn_s";
const ADMIN_COOKIE = "mn_admin";
const TWO_YEARS = 60 * 60 * 24 * 365 * 2;

export type User = { id: string; name: string; role: string; phone: string | null; hasPin: boolean };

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
}

export async function sessionToken(): Promise<string | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value ?? null;
  return token && TOKEN_RE.test(token) ? token : null;
}

export async function userByToken(token: string): Promise<User | null> {
  if (!TOKEN_RE.test(token)) return null;
  const sql = await db().catch(() => null);
  if (!sql) return null;
  const h = hash(token);
  const rows = (await sql`select id, name, role, phone, (pin_hash is not null) as "hasPin" from mn_users
    where token_hash = ${h} or id = (select user_id from mn_sessions where token_hash = ${h})`) as User[];
  return rows[0] ?? null;
}

export async function currentUser(): Promise<User | null> {
  const token = await sessionToken();
  return token ? userByToken(token) : null;
}

// ——— Téléphone + code à 4 chiffres ———

export const PIN_RE = /^\d{4}$/;

/** Numéro marocain ramené à une seule forme : « +212 6 12… », « 00212612… » et « 0612… » donnent « 0612… ». */
export function normalizePhone(raw: string): string {
  let d = raw.replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("212") && d.length === 12) d = `0${d.slice(3)}`;
  return d;
}

function hashPin(pin: string): string {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(pin, salt, 32).toString("hex")}`;
}

function checkPin(pin: string, stored: string): boolean {
  const [salt, h] = stored.split(":");
  if (!salt || !h) return false;
  const got = scryptSync(pin, salt, 32);
  const want = Buffer.from(h, "hex");
  return got.length === want.length && timingSafeEqual(got, want);
}

export async function phoneTaken(phone: string, exceptUserId?: string): Promise<boolean> {
  const sql = await db();
  if (!sql) return false;
  const rows = (await sql`select id from mn_users where phone = ${phone} and pin_hash is not null`) as Array<{ id: string }>;
  return rows.some((r) => r.id !== exceptUserId);
}

export async function createUser(input: { name: string; role: string; phone: string | null; pin?: string | null }): Promise<User> {
  const sql = await db();
  if (!sql) throw new Error("db unavailable");
  const token = newToken();
  const pinHash = input.phone && input.pin ? hashPin(input.pin) : null;
  const rows = (await sql`insert into mn_users (token_hash, name, role, phone, pin_hash)
    values (${hash(token)}, ${input.name}, ${input.role}, ${input.phone}, ${pinHash})
    returning id, name, role, phone, (pin_hash is not null) as "hasPin"`) as User[];
  await setSessionCookie(token);
  return rows[0];
}

/** Ajoute ou change le numéro, le code et le prénom d'un compte existant. */
export async function updateAccount(userId: string, v: { name: string; phone: string; pin: string | null }) {
  const sql = await db();
  if (!sql) throw new Error("db unavailable");
  if (v.pin) {
    await sql`update mn_users set name = ${v.name}, phone = ${v.phone || null}, pin_hash = ${v.phone ? hashPin(v.pin) : null}, pin_fails = 0, locked_until = null where id = ${userId}`;
  } else {
    await sql`update mn_users set name = ${v.name}, phone = ${v.phone || null}, pin_hash = case when ${v.phone || null}::text is null then null else pin_hash end where id = ${userId}`;
  }
}

export type LoginResult = { ok: true; user: User } | { ok: false; reason: "wrong" | "locked" };

/** Connexion sur un nouveau téléphone. Après 5 essais ratés, le compte est bloqué 15 minutes. */
export async function loginWithPhone(phoneRaw: string, pin: string): Promise<LoginResult> {
  const sql = await db();
  if (!sql) throw new Error("db unavailable");
  const phone = normalizePhone(phoneRaw);
  const rows = (await sql`select id, name, role, phone, pin_hash, pin_fails, (locked_until > now()) as locked
    from mn_users where phone = ${phone} and pin_hash is not null`) as Array<User & { pin_hash: string; pin_fails: number; locked: boolean }>;
  const u = rows[0];
  if (!u) return { ok: false, reason: "wrong" };
  if (u.locked) return { ok: false, reason: "locked" };
  if (!PIN_RE.test(pin) || !checkPin(pin, u.pin_hash)) {
    const fails = u.pin_fails + 1;
    await sql`update mn_users set pin_fails = ${fails >= 5 ? 0 : fails},
              locked_until = case when ${fails >= 5} then now() + interval '15 minutes' else locked_until end where id = ${u.id}`;
    return { ok: false, reason: fails >= 5 ? "locked" : "wrong" };
  }
  await sql`update mn_users set pin_fails = 0, locked_until = null where id = ${u.id}`;
  const token = newToken();
  await sql`insert into mn_sessions (token_hash, user_id) values (${hash(token)}, ${u.id})`;
  await setSessionCookie(token);
  return { ok: true, user: { id: u.id, name: u.name, role: u.role, phone: u.phone, hasPin: true } };
}

export async function signOut() {
  (await cookies()).delete(SESSION_COOKIE);
}

/** Ouvre la session depuis un lien perso. */
export async function signInWithToken(token: string): Promise<User | null> {
  const user = await userByToken(token);
  if (user) await setSessionCookie(token);
  return user;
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
