import "server-only";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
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

export type User = { id: string; name: string; role: string; phone: string | null };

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
  const rows = (await sql`select id, name, role, phone from mn_users where token_hash = ${hash(token)}`) as User[];
  return rows[0] ?? null;
}

export async function currentUser(): Promise<User | null> {
  const token = await sessionToken();
  return token ? userByToken(token) : null;
}

export async function createUser(input: { name: string; role: string; phone: string | null }): Promise<User> {
  const sql = await db();
  if (!sql) throw new Error("db unavailable");
  const token = newToken();
  const rows = (await sql`insert into mn_users (token_hash, name, role, phone)
    values (${hash(token)}, ${input.name}, ${input.role}, ${input.phone})
    returning id, name, role, phone`) as User[];
  await setSessionCookie(token);
  return rows[0];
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
