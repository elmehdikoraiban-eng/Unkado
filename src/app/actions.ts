"use server";

import { z } from "zod";
import { fetchRegistry, newCode, RegistryInput } from "@/lib/server/registry";
import { supabase } from "@/lib/server/supabase";

export type CreateResult = { ok: true; code: string } | { ok: false; reason: "unavailable" | "invalid" | "error" };

export async function createRegistry(input: unknown): Promise<CreateResult> {
  const db = supabase();
  if (!db) return { ok: false, reason: "unavailable" };
  const parsed = RegistryInput.safeParse(input);
  if (!parsed.success) return { ok: false, reason: "invalid" };
  // Un code déjà pris est très improbable ; on réessaie quelques fois au cas où.
  for (let attempt = 0; attempt < 4; attempt++) {
    const code = newCode();
    const { error } = await db.from("mamanona_registries").insert({ code, ...parsed.data });
    if (!error) return { ok: true, code };
    if (error.code !== "23505") return { ok: false, reason: "error" };
  }
  return { ok: false, reason: "error" };
}

const ReserveInput = z.object({
  code: z.string().regex(/^[a-z2-9]{8}$/),
  itemId: z.string().min(1).max(60),
  giver: z.string().trim().min(1).max(40),
});

export type ReserveResult = { ok: true } | { ok: false; reason: "taken" | "notfound" | "invalid" | "error" };

export async function reserveItem(input: unknown): Promise<ReserveResult> {
  const db = supabase();
  const parsed = ReserveInput.safeParse(input);
  if (!parsed.success) return { ok: false, reason: "invalid" };
  if (!db) return { ok: false, reason: "error" };
  const registry = await fetchRegistry(parsed.data.code);
  if (!registry) return { ok: false, reason: "notfound" };
  if (!registry.lines.some((l) => l.id === parsed.data.itemId)) return { ok: false, reason: "invalid" };
  const { error } = await db
    .from("mamanona_reservations")
    .insert({ registry_id: registry.id, item_id: parsed.data.itemId, giver: parsed.data.giver });
  if (error) return { ok: false, reason: error.code === "23505" ? "taken" : "error" };
  return { ok: true };
}
