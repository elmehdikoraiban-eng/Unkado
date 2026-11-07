import "server-only";
import { randomInt } from "node:crypto";
import { z } from "zod";
import { getItem, TIERS } from "@/lib/catalog";
import { LOCALES } from "@/lib/i18n/locales";
import { supabase } from "@/lib/server/supabase";

const ALPHABET = "abcdefghijkmnpqrstuvwxyz23456789";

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
  lang: string;
  tier: string;
  lines: SharedLine[];
  reservations: Record<string, string>;
};

export async function fetchRegistry(code: string): Promise<Registry | null> {
  const db = supabase();
  if (!db || !/^[a-z2-9]{8}$/.test(code)) return null;
  const { data, error } = await db.from("mamanona_registries").select("id, code, name, lang, tier, lines").eq("code", code).maybeSingle();
  if (error || !data) return null;
  const { data: res } = await db.from("mamanona_reservations").select("item_id, giver").eq("registry_id", data.id);
  const reservations: Record<string, string> = {};
  for (const r of res ?? []) reservations[r.item_id] = r.giver;
  return { ...data, lines: (data.lines as SharedLine[]).filter((l) => getItem(l.id)), reservations };
}
