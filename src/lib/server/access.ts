import "server-only";
import { createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { db } from "@/lib/server/db";

/**
 * Mot de passe d'un dossier partagé (6 chiffres). Le proche l'entre une fois ;
 * le navigateur garde ensuite un cookie signé pour ce dossier. Changer le mot de passe
 * ferme l'accès à ceux qui ne l'ont pas encore utilisé pour réserver.
 */
type Sql = NonNullable<Awaited<ReturnType<typeof db>>>;

const cookieName = (code: string) => `mn_k_${code}`;
let secret: string | null = null;

async function sqlOrThrow(): Promise<Sql> {
  const sql = await db();
  if (!sql) throw new Error("db unavailable");
  return sql;
}

/** Clé de signature, créée une seule fois et gardée dans la base. */
async function getSecret(sql: Sql): Promise<string> {
  if (secret) return secret;
  await sql`insert into mn_settings (key, value) values ('_access_secret', ${randomBytes(32).toString("hex")}) on conflict (key) do nothing`;
  const rows = (await sql`select value from mn_settings where key = '_access_secret'`) as Array<{ value: string }>;
  secret = rows[0].value;
  return secret;
}

const sign = (key: string, code: string, accessCode: string) => createHmac("sha256", key).update(`${code}:${accessCode}`).digest("base64url");

export const newAccessCode = () => String(randomInt(0, 1_000_000)).padStart(6, "0");

type Row = { id: string; owner_id: string; shared: boolean; access_code: string | null; locked: boolean; access_fails: number };

async function row(sql: Sql, code: string): Promise<Row | null> {
  const rows = (await sql`select id, owner_id, shared, access_code, access_fails, (access_locked_until > now()) as locked
    from mn_dossiers where code = ${code}`) as Row[];
  return rows[0] ?? null;
}

/** « open » : on peut voir le dossier. « locked » : il faut le mot de passe. */
export async function accessState(code: string, viewerId: string | null): Promise<"open" | "locked" | "missing"> {
  const sql = await sqlOrThrow();
  const d = await row(sql, code);
  if (!d) return "missing";
  if (viewerId === d.owner_id) return "open";
  if (!d.shared || !d.access_code) return "open"; // dossier privé : la page affiche déjà « privé »
  if (viewerId) {
    const mine = (await sql`select 1 from mn_claims c join mn_dossier_items i on i.id = c.item_id
      where i.dossier_id = ${d.id} and c.user_id = ${viewerId} limit 1`) as unknown[];
    if (mine.length) return "open";
  }
  const got = (await cookies()).get(cookieName(code))?.value ?? "";
  const want = sign(await getSecret(sql), code, d.access_code);
  return got.length === want.length && timingSafeEqual(Buffer.from(got), Buffer.from(want)) ? "open" : "locked";
}

/** Vérifie le mot de passe. Après 10 essais ratés, le dossier refuse les essais pendant 15 minutes. */
export async function unlockDossier(code: string, password: string): Promise<"ok" | "wrong" | "locked"> {
  const sql = await sqlOrThrow();
  const d = await row(sql, code);
  if (!d || !d.access_code) return "wrong";
  if (d.locked) return "locked";
  const given = password.replace(/\D/g, "");
  if (given.length !== d.access_code.length || !timingSafeEqual(Buffer.from(given), Buffer.from(d.access_code))) {
    const fails = d.access_fails + 1;
    await sql`update mn_dossiers set access_fails = ${fails >= 10 ? 0 : fails},
              access_locked_until = case when ${fails >= 10} then now() + interval '15 minutes' else access_locked_until end where id = ${d.id}`;
    return fails >= 10 ? "locked" : "wrong";
  }
  await sql`update mn_dossiers set access_fails = 0 where id = ${d.id}`;
  (await cookies()).set(cookieName(code), sign(await getSecret(sql), code, d.access_code), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  return "ok";
}

export async function ownerAccessCode(code: string, ownerId: string): Promise<string | null> {
  const sql = await sqlOrThrow();
  const rows = (await sql`select access_code from mn_dossiers where code = ${code} and owner_id = ${ownerId}`) as Array<{ access_code: string | null }>;
  let value = rows[0]?.access_code ?? null;
  if (rows.length && !value) {
    value = newAccessCode();
    await sql`update mn_dossiers set access_code = ${value} where code = ${code} and owner_id = ${ownerId}`;
  }
  return value;
}

/** Nouveau mot de passe : les proches qui n'ont encore rien réservé devront entrer le nouveau. */
export async function resetAccessCode(code: string, ownerId: string): Promise<string | null> {
  const sql = await sqlOrThrow();
  const value = newAccessCode();
  const rows = (await sql`update mn_dossiers set access_code = ${value}, access_fails = 0, access_locked_until = null
    where code = ${code} and owner_id = ${ownerId} returning access_code`) as Array<{ access_code: string }>;
  return rows[0]?.access_code ?? null;
}
