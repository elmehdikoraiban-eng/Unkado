"use server";

import { z } from "zod";
import { CODE_RE, fetchRegistry, newCode, RegistryInput } from "@/lib/server/registry";
import { db } from "@/lib/server/db";

export type CreateResult = { ok: true; code: string } | { ok: false; reason: "unavailable" | "invalid" | "error" };

const UNIQUE_VIOLATION = "23505";
const pgCode = (e: unknown) => (e as { code?: string })?.code;

export async function createRegistry(input: unknown): Promise<CreateResult> {
  const parsed = RegistryInput.safeParse(input);
  if (!parsed.success) return { ok: false, reason: "invalid" };
  let sql;
  try {
    sql = await db();
  } catch {
    return { ok: false, reason: "error" };
  }
  if (!sql) return { ok: false, reason: "unavailable" };
  const { name, lang, tier, lines } = parsed.data;
  // Un code déjà pris est très improbable ; on réessaie quelques fois au cas où.
  for (let attempt = 0; attempt < 4; attempt++) {
    const code = newCode();
    try {
      await sql`insert into mamanona_registries (code, name, lang, tier, lines)
                values (${code}, ${name}, ${lang}, ${tier}, ${JSON.stringify(lines)}::jsonb)`;
      return { ok: true, code };
    } catch (e) {
      if (pgCode(e) !== UNIQUE_VIOLATION) return { ok: false, reason: "error" };
    }
  }
  return { ok: false, reason: "error" };
}

const ReserveInput = z.object({
  code: z.string().regex(CODE_RE),
  itemId: z.string().min(1).max(60),
  giver: z.string().trim().min(1).max(40),
});

export type ReserveResult = { ok: true } | { ok: false; reason: "taken" | "notfound" | "invalid" | "error" };

export async function reserveItem(input: unknown): Promise<ReserveResult> {
  const parsed = ReserveInput.safeParse(input);
  if (!parsed.success) return { ok: false, reason: "invalid" };
  const sql = await db().catch(() => null);
  if (!sql) return { ok: false, reason: "error" };
  const registry = await fetchRegistry(parsed.data.code);
  if (!registry) return { ok: false, reason: "notfound" };
  if (!registry.lines.some((l) => l.id === parsed.data.itemId)) return { ok: false, reason: "invalid" };
  try {
    await sql`insert into mamanona_reservations (registry_id, item_id, giver)
              values (${registry.id}, ${parsed.data.itemId}, ${parsed.data.giver})`;
    return { ok: true };
  } catch (e) {
    return { ok: false, reason: pgCode(e) === UNIQUE_VIOLATION ? "taken" : "error" };
  }
}
