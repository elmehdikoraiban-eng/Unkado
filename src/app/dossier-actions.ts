"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { CategoryId } from "@/lib/catalog";
import { completeAnswers, ROLE_IDS, TOPIC_IDS } from "@/lib/dossier";
import { buildList } from "@/lib/engine";
import { LOCALES } from "@/lib/i18n/locales";
import { QUESTIONS } from "@/lib/quiz";
import { db } from "@/lib/server/db";
import { attachReceipt, cancelClaim, claimItem, createDossier, removeItem, setDelivery, setShared } from "@/lib/server/dossiers";
import { createUser, currentUser } from "@/lib/server/session";

const Name = z.string().trim().min(1).max(40);
const Phone = z
  .string()
  .trim()
  .max(20)
  .transform((v) => v.replace(/[^\d+]/g, ""))
  .refine((v) => v === "" || (v.length >= 6 && v.length <= 20))
  .optional();
const Code = z.string().regex(/^[a-z2-9]{8}$/);
const Uuid = z.string().uuid();

/** Réponses autorisées, d'après les options du questionnaire existant. */
const answerShape = Object.fromEntries(
  QUESTIONS.filter((q) => !q.multiple && q.id !== "budget").map((q) => [q.id, z.enum(q.options.map((o) => o.value) as [string, ...string[]]).optional()]),
);

const CreateInput = z.object({
  lang: z.enum(LOCALES),
  role: z.enum(ROLE_IDS as [string, ...string[]]),
  shared: z.boolean(),
  babyName: Name,
  topics: z.array(z.enum(TOPIC_IDS as [string, ...string[]])).min(1).max(TOPIC_IDS.length),
  answers: z.object(answerShape).strict(),
  me: z.object({ name: Name, phone: Phone }).optional(),
});

export type ActionResult<T = object> = ({ ok: true } & T) | { ok: false; reason: string };

async function ensureUser(me: { name: string; phone?: string } | undefined, role: string) {
  const existing = await currentUser();
  if (existing) return existing;
  if (!me) return null;
  return createUser({ name: me.name, role, phone: me.phone || null });
}

export async function createDossierAction(input: unknown): Promise<ActionResult<{ code: string }>> {
  const parsed = CreateInput.safeParse(input);
  if (!parsed.success) return { ok: false, reason: "invalid" };
  const sql = await db().catch(() => null);
  if (!sql) return { ok: false, reason: "unavailable" };
  const { lang, role, shared, babyName, topics, answers, me } = parsed.data;
  const user = await ensureUser(me, role);
  if (!user) return { ok: false, reason: "noname" };
  const full = completeAnswers(answers, topics as CategoryId[]);
  const list = buildList(full, "confort");
  const lines = list.lines.filter((l) => topics.includes(l.category)).map((l) => ({ productId: l.id, qty: l.qty }));
  try {
    const code = await createDossier({ ownerId: user.id, babyName, shared, lang, topics: topics as CategoryId[], answers: full, lines });
    return { ok: true, code };
  } catch {
    return { ok: false, reason: "error" };
  }
}

const ClaimInput = z.object({
  code: Code,
  itemId: Uuid,
  me: z.object({ name: Name, role: z.enum(ROLE_IDS as [string, ...string[]]) }).optional(),
});

export async function claimAction(input: unknown): Promise<ActionResult> {
  const parsed = ClaimInput.safeParse(input);
  if (!parsed.success) return { ok: false, reason: "invalid" };
  const { code, itemId, me } = parsed.data;
  try {
    const user = await ensureUser(me && { name: me.name }, me?.role ?? "autre");
    if (!user) return { ok: false, reason: "noname" };
    const res = await claimItem(code, itemId, user.id);
    revalidatePath(`/[lang]/d/${code}`, "page");
    return res;
  } catch {
    return { ok: false, reason: "error" };
  }
}

/** La capture est réduite côté navigateur en JPEG (environ 100 à 300 Ko). */
const RECEIPT_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const ReceiptInput = z.object({ code: Code, itemId: Uuid, receipt: z.string().max(1_400_000).regex(RECEIPT_RE) });

export async function receiptAction(input: unknown): Promise<ActionResult> {
  const parsed = ReceiptInput.safeParse(input);
  if (!parsed.success) return { ok: false, reason: "invalid" };
  const user = await currentUser();
  if (!user) return { ok: false, reason: "noname" };
  const ok = await attachReceipt(parsed.data.itemId, user.id, parsed.data.receipt).catch(() => false);
  revalidatePath(`/[lang]/d/${parsed.data.code}`, "page");
  return ok ? { ok: true } : { ok: false, reason: "error" };
}

const ItemInput = z.object({ code: Code, itemId: Uuid });

export async function cancelClaimAction(input: unknown): Promise<ActionResult> {
  const parsed = ItemInput.safeParse(input);
  if (!parsed.success) return { ok: false, reason: "invalid" };
  const user = await currentUser();
  if (!user) return { ok: false, reason: "noname" };
  await cancelClaim(parsed.data.itemId, user.id);
  revalidatePath(`/[lang]/d/${parsed.data.code}`, "page");
  return { ok: true };
}

export async function removeItemAction(input: unknown): Promise<ActionResult> {
  const parsed = ItemInput.safeParse(input);
  if (!parsed.success) return { ok: false, reason: "invalid" };
  const user = await currentUser();
  if (!user) return { ok: false, reason: "noname" };
  await removeItem(parsed.data.code, user.id, parsed.data.itemId);
  revalidatePath(`/[lang]/d/${parsed.data.code}`, "page");
  return { ok: true };
}

export async function setSharedAction(input: unknown): Promise<ActionResult> {
  const parsed = z.object({ code: Code, shared: z.boolean() }).safeParse(input);
  if (!parsed.success) return { ok: false, reason: "invalid" };
  const user = await currentUser();
  if (!user) return { ok: false, reason: "noname" };
  await setShared(parsed.data.code, user.id, parsed.data.shared);
  revalidatePath(`/[lang]/d/${parsed.data.code}`, "page");
  return { ok: true };
}

const DeliveryInput = z.object({
  code: Code,
  city: z.string().trim().max(60),
  address: z.string().trim().max(300),
  phone: z.string().trim().max(20),
});

export async function setDeliveryAction(input: unknown): Promise<ActionResult> {
  const parsed = DeliveryInput.safeParse(input);
  if (!parsed.success) return { ok: false, reason: "invalid" };
  const user = await currentUser();
  if (!user) return { ok: false, reason: "noname" };
  const { code, ...v } = parsed.data;
  await setDelivery(code, user.id, v);
  revalidatePath(`/[lang]/d/${code}`, "page");
  return { ok: true };
}
