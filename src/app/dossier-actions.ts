"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { CategoryId } from "@/lib/catalog";
import { ACCOUNT_KINDS, completeAnswers, genderOf, ROLE_IDS, TOPIC_IDS } from "@/lib/dossier";
import { LOCALES } from "@/lib/i18n/locales";
import { QUESTIONS } from "@/lib/quiz";
import { accessState, resetAccessCode, unlockDossier } from "@/lib/server/access";
import { db } from "@/lib/server/db";
import { deleteDossier, setPinned, previewProducts, type PreviewProduct, attachReceipt, cancelClaim, claimItem, createDossier, linesFor, removeItem, setDelivery, setShared } from "@/lib/server/dossiers";
import { createUser, currentUser, loginWithPassword, normalizeEmail, normalizePhone, PASSWORD_MIN, setAvatar, signOut, taken, updateAccount } from "@/lib/server/session";

const Name = z.string().trim().min(1).max(40);
const Email = z.string().trim().max(120).transform(normalizeEmail).pipe(z.string().email());
const Phone = z
  .string()
  .trim()
  .max(24)
  .transform(normalizePhone)
  .refine((v) => v.length >= 9 && v.length <= 15);
const Password = z.string().min(PASSWORD_MIN).max(100);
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
  products: z.array(z.string().regex(/^[a-z0-9-]{2,60}$/)).min(1).max(200).optional(),
});

export type ActionResult<T = object> = ({ ok: true } & T) | { ok: false; reason: string };

const PreviewInput = z.object({ topics: CreateInput.shape.topics, answers: CreateInput.shape.answers });

export async function previewProductsAction(input: unknown): Promise<ActionResult<{ products: PreviewProduct[] }>> {
  const parsed = PreviewInput.safeParse(input);
  if (!parsed.success) return { ok: false, reason: "invalid" };
  try {
    return { ok: true, products: await previewProducts(parsed.data.topics as CategoryId[], parsed.data.answers) };
  } catch (e) {
    console.error("previewProducts", e);
    return { ok: false, reason: "unavailable" };
  }
}

export async function createDossierAction(input: unknown): Promise<ActionResult<{ code: string }>> {
  const parsed = CreateInput.safeParse(input);
  if (!parsed.success) return { ok: false, reason: "invalid" };
  const sql = await db().catch(() => null);
  if (!sql) return { ok: false, reason: "unavailable" };
  const { lang, role, shared, babyName, topics, answers } = parsed.data;
  const user = await currentUser();
  if (!user) return { ok: false, reason: "noname" };
  const full = completeAnswers(answers, topics as CategoryId[]);
  // La maman a choisi ses produits : on ne garde que ceux-là (toujours parmi les produits proposés).
  const chosen = parsed.data.products ? new Set(parsed.data.products) : null;
  const lines = linesFor(topics as CategoryId[], full).filter((l) => !chosen || chosen.has(l.productId));
  if (!lines.length) return { ok: false, reason: "noproducts" };
  try {
    const code = await createDossier({ ownerId: user.id, ownerRole: role, babyName, shared, lang, topics: topics as CategoryId[], answers: full, lines });
    return { ok: true, code };
  } catch (e) {
    console.error("createDossier", e);
    return { ok: false, reason: "error" };
  }
}

const ClaimInput = z.object({ code: Code, itemId: Uuid });

export async function claimAction(input: unknown): Promise<ActionResult> {
  const parsed = ClaimInput.safeParse(input);
  if (!parsed.success) return { ok: false, reason: "invalid" };
  const { code, itemId } = parsed.data;
  try {
    const user = await currentUser();
    if (!user) return { ok: false, reason: "noname" };
    if ((await accessState(code, user.id)) !== "open") return { ok: false, reason: "locked" };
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

export async function deleteDossierAction(input: unknown): Promise<ActionResult> {
  const parsed = z.object({ code: Code }).safeParse(input);
  if (!parsed.success) return { ok: false, reason: "invalid" };
  const user = await currentUser();
  if (!user) return { ok: false, reason: "noname" };
  const res = await deleteDossier(parsed.data.code, user.id);
  if (res !== "ok") return { ok: false, reason: res };
  revalidatePath("/[lang]/d/[code]", "page");
  return { ok: true };
}

export async function pinDossierAction(input: unknown): Promise<ActionResult> {
  const parsed = z.object({ code: Code, pin: z.boolean() }).safeParse(input);
  if (!parsed.success) return { ok: false, reason: "invalid" };
  const user = await currentUser();
  if (!user) return { ok: false, reason: "noname" };
  if (!(await setPinned(parsed.data.code, user.id, parsed.data.pin))) return { ok: false, reason: "missing" };
  revalidatePath("/[lang]", "layout");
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

// ——— Compte : inscription, connexion, modification ———

const SignupInput = z.object({
  name: z.string().trim().min(2).max(40),
  email: Email,
  phone: Phone,
  password: Password,
  role: z.enum([...ACCOUNT_KINDS, ...ROLE_IDS] as [string, ...string[]]),
});

/** Les deux mots de passe sont comparés dans le navigateur ; ici on vérifie le reste. */
export async function signupAction(input: unknown): Promise<ActionResult> {
  const parsed = SignupInput.safeParse(input);
  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path[0];
    return { ok: false, reason: field === "email" ? "email" : field === "phone" ? "phone" : field === "password" ? "short" : "invalid" };
  }
  try {
    const clash = await taken(parsed.data);
    if (clash) return { ok: false, reason: clash === "email" ? "emailTaken" : "phoneTaken" };
    // Le compte ne garde que le genre ; le rôle de la liste est gardé sur la liste elle-même.
    await createUser({ ...parsed.data, role: genderOf(parsed.data.role) === "m" ? "homme" : "femme" });
    return { ok: true };
  } catch (e) {
    console.error("signup", e);
    return { ok: false, reason: "error" };
  }
}

export async function loginAction(input: unknown): Promise<ActionResult> {
  const parsed = z.object({ identifier: z.string().trim().min(3).max(120), password: z.string().min(1).max(100) }).safeParse(input);
  if (!parsed.success) return { ok: false, reason: "wrong" };
  try {
    const res = await loginWithPassword(parsed.data.identifier, parsed.data.password);
    return res.ok ? { ok: true } : { ok: false, reason: res.reason };
  } catch {
    return { ok: false, reason: "error" };
  }
}

export async function logoutAction(): Promise<ActionResult> {
  await signOut();
  return { ok: true };
}

const AccountInput = z.object({ name: z.string().trim().min(2).max(40), email: Email, phone: Phone, password: z.union([z.literal(""), Password]) });

export async function updateAccountAction(input: unknown): Promise<ActionResult> {
  const parsed = AccountInput.safeParse(input);
  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path[0];
    return { ok: false, reason: field === "email" ? "email" : field === "phone" ? "phone" : field === "password" ? "short" : "invalid" };
  }
  const user = await currentUser();
  if (!user) return { ok: false, reason: "noname" };
  const { name, email, phone, password } = parsed.data;
  if (!password && !user.hasPassword) return { ok: false, reason: "passwordRequired" };
  const clash = await taken({ email, phone }, user.id);
  if (clash) return { ok: false, reason: clash === "email" ? "emailTaken" : "phoneTaken" };
  await updateAccount(user.id, { name, email, phone, password: password || null });
  revalidatePath("/[lang]/moi", "page");
  return { ok: true };
}

// ——— Mot de passe du dossier ———

export async function unlockAction(input: unknown): Promise<ActionResult> {
  const parsed = z.object({ code: Code, password: z.string().max(20) }).safeParse(input);
  if (!parsed.success) return { ok: false, reason: "wrong" };
  try {
    const res = await unlockDossier(parsed.data.code, parsed.data.password);
    return res === "ok" ? { ok: true } : { ok: false, reason: res };
  } catch {
    return { ok: false, reason: "error" };
  }
}

export async function resetAccessAction(input: unknown): Promise<ActionResult<{ password: string }>> {
  const parsed = z.object({ code: Code }).safeParse(input);
  if (!parsed.success) return { ok: false, reason: "invalid" };
  const user = await currentUser();
  if (!user) return { ok: false, reason: "noname" };
  const password = await resetAccessCode(parsed.data.code, user.id);
  revalidatePath(`/[lang]/d/${parsed.data.code}`, "page");
  return password ? { ok: true, password } : { ok: false, reason: "error" };
}

// ——— Photo de profil ———

const AVATAR_RE = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;

export async function avatarAction(input: unknown): Promise<ActionResult<{ url: string | null }>> {
  const parsed = z.object({ photo: z.union([z.null(), z.string().max(200_000).regex(AVATAR_RE)]) }).safeParse(input);
  if (!parsed.success) return { ok: false, reason: "invalid" };
  const user = await currentUser();
  if (!user) return { ok: false, reason: "noname" };
  const url = await setAvatar(user.id, parsed.data.photo);
  revalidatePath("/", "layout");
  return { ok: true, url };
}
