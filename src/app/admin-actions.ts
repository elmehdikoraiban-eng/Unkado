"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { CATEGORIES } from "@/lib/catalog";
import { DOSSIER_STATUSES } from "@/lib/dossier";
import {
  adminConfirmClaim,
  adminDeleteUser,
  adminGrant,
  adminRevoke,
  adminRejectClaim,
  adminReleaseClaim,
  adminSetDossierStatus,
  listProducts,
  removeProductPhoto,
  saveProduct,
  saveSettings,
  setProductPhoto,
  SETTING_KEYS,
} from "@/lib/server/dossiers";
import { currentUser, isAdmin, isOwner, isOwnerEmail } from "@/lib/server/session";

const ADMIN = "/fr/admin";

async function guard() {
  if (!(await isAdmin())) redirect(ADMIN);
}

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

export async function confirmClaimAction(fd: FormData) {
  await guard();
  const id = z.string().uuid().parse(str(fd, "id"));
  await adminConfirmClaim(id);
  revalidatePath("/", "layout");
}

export async function rejectClaimAction(fd: FormData) {
  await guard();
  const id = z.string().uuid().parse(str(fd, "id"));
  await adminRejectClaim(id, str(fd, "note").slice(0, 200));
  revalidatePath("/", "layout");
}

export async function releaseClaimAction(fd: FormData) {
  await guard();
  const id = z.string().uuid().parse(str(fd, "id"));
  await adminReleaseClaim(id);
  revalidatePath("/", "layout");
}

export async function dossierStatusAction(fd: FormData) {
  await guard();
  const code = z.string().regex(/^[a-z2-9]{8}$/).parse(str(fd, "code"));
  const status = z.enum(DOSSIER_STATUSES).parse(str(fd, "status"));
  await adminSetDossierStatus(code, status);
  revalidatePath("/", "layout");
}

const intOrNull = (v: string) => (v === "" ? null : Math.max(0, Math.min(100000, Math.round(Number(v)))));

export async function productAction(fd: FormData) {
  await guard();
  const existing = new Map((await listProducts()).map((p) => [p.id, p]));
  const rawId = str(fd, "id") || str(fd, "name_fr").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50);
  const id = z.string().regex(/^[a-z0-9-]{2,60}$/).parse(rawId);
  const prev = existing.get(id);
  const category = z.enum(CATEGORIES.map((c) => c.id) as [string, ...string[]]).parse(str(fd, "category") || prev?.category);
  const price = intOrNull(str(fd, "price"));
  // Sans champ « lien », on garde la photo déjà envoyée.
  const imageUrl = fd.has("image_url") ? str(fd, "image_url") : (prev?.image_url ?? "");
  if (imageUrl && !/^(https:\/\/|\/)[^\s"'<>]+$/.test(imageUrl)) throw new Error("image url");
  await saveProduct({
    id,
    category: category as (typeof CATEGORIES)[number]["id"],
    emoji: str(fd, "emoji").slice(0, 8) || prev?.emoji || "🎁",
    name: {
      fr: str(fd, "name_fr") || prev?.name.fr || id,
      ar: str(fd, "name_ar") || prev?.name.ar || str(fd, "name_fr") || id,
      en: str(fd, "name_en") || prev?.name.en || str(fd, "name_fr") || id,
    },
    why: prev?.why ?? {},
    price: price ?? prev?.price ?? 0,
    stock: intOrNull(str(fd, "stock")),
    active: fd.get("active") === "on",
    image_url: imageUrl || null,
    sort: prev?.sort,
  });
  revalidatePath("/", "layout");
}

export async function settingsAction(fd: FormData) {
  await guard();
  const values: Record<string, string> = {};
  for (const k of SETTING_KEYS) if (fd.has(k)) values[k] = str(fd, k).slice(0, 300);
  await saveSettings(values);
  revalidatePath("/", "layout");
}

const PHOTO_RE = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;

/** Photo d'un produit, déjà réduite dans le navigateur (moins de 1 Mo). */
export async function productPhotoAction(input: { id: string; photo: string | null }): Promise<{ ok: boolean; url?: string | null }> {
  if (!(await isAdmin())) return { ok: false };
  const id = z.string().regex(/^[a-z0-9-]{2,60}$/).safeParse(input.id);
  if (!id.success) return { ok: false };
  if (input.photo === null) {
    await removeProductPhoto(id.data);
    revalidatePath("/", "layout");
    return { ok: true, url: null };
  }
  if (typeof input.photo !== "string" || input.photo.length > 1_300_000 || !PHOTO_RE.test(input.photo)) return { ok: false };
  const url = await setProductPhoto(id.data, input.photo);
  revalidatePath("/", "layout");
  return { ok: true, url };
}

const USERS = "/fr/admin?onglet=utilisateurs";

export async function deleteUserAction(fd: FormData) {
  await guard();
  const id = z.string().uuid().parse(str(fd, "id"));
  // On ne supprime pas son propre compte admin par erreur.
  if ((await currentUser())?.id === id) redirect(`${USERS}&id=${id}&msg=self`);
  const res = await adminDeleteUser(id);
  if (!res.ok) redirect(`${USERS}&id=${id}&msg=${res.reason}`);
  revalidatePath("/", "layout");
  redirect(`${USERS}&msg=deleted`);
}

const ROLES_TAB = "/fr/admin?onglet=roles";

export async function grantAdminAction(fd: FormData) {
  if (!(await isOwner())) redirect(`${ROLES_TAB}&msg=owner`);
  const email = z.string().email().safeParse(str(fd, "email"));
  if (!email.success) redirect(`${ROLES_TAB}&msg=email`);
  if (isOwnerEmail(email.data)) redirect(`${ROLES_TAB}&msg=already`);
  redirect(`${ROLES_TAB}&msg=${await adminGrant(email.data)}`);
}

export async function revokeAdminAction(fd: FormData) {
  if (!(await isOwner())) redirect(`${ROLES_TAB}&msg=owner`);
  await adminRevoke(z.string().uuid().parse(str(fd, "id")));
  redirect(`${ROLES_TAB}&msg=revoked`);
}
