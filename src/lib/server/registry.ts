import "server-only";
import { randomInt } from "node:crypto";
import { z } from "zod";
import { getItem, TIERS } from "@/lib/catalog";
import { LOCALES } from "@/lib/i18n/locales";
import { db } from "@/lib/server/db";

const ALPHABET = "abcdefghijkmnpqrstuvwxyz23456789";
export const CODE_RE = /^[a-z2-9]{8}$/;

export function newCode(): string {
  let out = "";
  for (let i = 0; i < 8; i++) out += ALPHABET[randomInt(ALPHABET.length)];
  return out;
}

export const RegistryInput = z.object({
  name: z.string().trim().min(1).max(40),
  lang: z.enum(LOCALES),
  tier: z.enum(TIERS as [string, ...string[]]),
  lines: z
    .array(
      z.object({
        id: z.string().refine((id) => !!getItem(id), "unknown item"),
        qty: z.number().int().min(1).max(30),
        unitPrice: z.number().int().min(0).max(50000),
      }),
    )
    .min(1)
    .max(200),
});
export type RegistryInput = z.infer<typeof RegistryInput>;

export type SharedLine = { id: string; qty: number; unitPrice: number };
export type Registry = {
  id: string;
  code: string;
  name: string;
  lines: SharedLine[];
  reservations: Record<string, string>;
};

export async function fetchRegistry(code: string): Promise<Registry | null> {
  if (!CODE_RE.test(code)) return null;
  const sql = await db().catch(() => null);
  if (!sql) return null;
  const rows = (await sql`select id, code, name, lines from mamanona_registries where code = ${code}`) as Array<{
    id: string; code: string; name: string; lines: SharedLine[];
  }>;
  const reg = rows[0];
  if (!reg) return null;
  const res = (await sql`select item_id, giver from mamanona_reservations where registry_id = ${reg.id}`) as Array<{
    item_id: string; giver: string;
  }>;
  const reservations: Record<string, string> = {};
  for (const r of res) reservations[r.item_id] = r.giver;
  return { ...reg, lines: reg.lines.filter((l) => getItem(l.id)), reservations };
}
