import "server-only";
import { randomInt } from "node:crypto";
import type { CategoryId } from "@/lib/catalog";
import type { ClaimStatus, DossierStatus } from "@/lib/dossier";
import type { Text } from "@/lib/i18n/locales";
import { completeAnswers } from "@/lib/dossier";
import { buildList } from "@/lib/engine";
import type { Answers } from "@/lib/quiz";
import { newAccessCode } from "@/lib/server/access";
import { db, seedProducts } from "@/lib/server/db";
import { avatarUrl, isOwnerEmail } from "@/lib/server/session";
import { newCode } from "@/lib/server/registry";

type Sql = NonNullable<Awaited<ReturnType<typeof db>>>;

async function sqlOrThrow(): Promise<Sql> {
  const sql = await db();
  if (!sql) throw new Error("db unavailable");
  return sql;
}

// ——— Réglages modifiables dans l'admin ———

export const SETTING_KEYS = ["bank_holder", "bank_name", "bank_rib", "reservation_hours", "delivery_city", "delivery_note"] as const;
export type SettingKey = (typeof SETTING_KEYS)[number];
export type Settings = Record<SettingKey, string>;

const DEFAULT_SETTINGS: Settings = {
  bank_holder: "",
  bank_name: "",
  bank_rib: "",
  reservation_hours: "48",
  delivery_city: "Casablanca",
  delivery_note: "",
};

export async function getSettings(): Promise<Settings> {
  const sql = await sqlOrThrow();
  const rows = (await sql`select key, value from mn_settings`) as Array<{ key: string; value: string }>;
  const out = { ...DEFAULT_SETTINGS };
  for (const r of rows) if ((SETTING_KEYS as readonly string[]).includes(r.key)) out[r.key as SettingKey] = r.value;
  return out;
}

export async function saveSettings(values: Partial<Settings>) {
  const sql = await sqlOrThrow();
  for (const key of SETTING_KEYS) {
    const v = values[key];
    if (v === undefined) continue;
    await sql`insert into mn_settings (key, value) values (${key}, ${v})
              on conflict (key) do update set value = excluded.value`;
  }
}

function reservationHours(s: Settings): number {
  const n = Number.parseInt(s.reservation_hours, 10);
  return Number.isFinite(n) && n >= 1 && n <= 720 ? n : 48;
}

// ——— Produits ———

export type Product = {
  id: string;
  category: CategoryId;
  emoji: string;
  name: Text;
  why: Partial<Text>;
  price: number;
  stock: number | null;
  active: boolean;
  image_url: string | null;
  sort: number;
};

export async function listProducts(): Promise<Product[]> {
  const sql = await sqlOrThrow();
  return (await sql`select id, category, emoji, name, why, price, stock, active, image_url, sort
                    from mn_products order by sort, id`) as Product[];
}

export async function saveProduct(p: Omit<Product, "sort"> & { sort?: number }) {
  const sql = await sqlOrThrow();
  await sql`insert into mn_products (id, category, emoji, name, why, price, stock, active, image_url, sort)
    values (${p.id}, ${p.category}, ${p.emoji}, ${JSON.stringify(p.name)}::jsonb, ${JSON.stringify(p.why)}::jsonb,
            ${p.price}, ${p.stock}, ${p.active}, ${p.image_url}, ${p.sort ?? 1000})
    on conflict (id) do update set category = excluded.category, emoji = excluded.emoji, name = excluded.name,
      why = excluded.why, price = excluded.price, stock = excluded.stock, active = excluded.active,
      image_url = excluded.image_url, updated_at = now()`;
}

// ——— Expiration des réservations non payées ———

/** Libère les réservations dont le délai est passé sans reçu, et rend leur stock. */
async function releaseExpired(sql: Sql) {
  const freed = (await sql`delete from mn_claims c using mn_dossier_items i
    where c.item_id = i.id and c.status = 'reserved' and c.expires_at < now()
    returning i.product_id, c.qty`) as Array<{ product_id: string; qty: number }>;
  for (const f of freed) await sql`update mn_products set stock = stock + ${f.qty} where id = ${f.product_id} and stock is not null`;
}

/** Enregistre la photo d'un produit et renvoie sa nouvelle adresse. */
export async function setProductPhoto(id: string, data: string): Promise<string> {
  const sql = await sqlOrThrow();
  const url = `/api/photo/${id}?v=${Date.now().toString(36)}`;
  await sql`insert into mn_product_photos (product_id, data) values (${id}, ${data})
            on conflict (product_id) do update set data = excluded.data, updated_at = now()`;
  await sql`update mn_products set image_url = ${url}, updated_at = now() where id = ${id}`;
  return url;
}

export async function removeProductPhoto(id: string) {
  const sql = await sqlOrThrow();
  await sql`delete from mn_product_photos where product_id = ${id}`;
  await sql`update mn_products set image_url = null, updated_at = now() where id = ${id}`;
}

export async function productPhoto(id: string): Promise<string | null> {
  const sql = await sqlOrThrow();
  const rows = (await sql`select data from mn_product_photos where product_id = ${id}`) as Array<{ data: string }>;
  return rows[0]?.data ?? null;
}

// ——— Dossiers ———

export async function createDossier(input: {
  ownerId: string;
  ownerRole: string;
  babyName: string;
  shared: boolean;
  lang: string;
  topics: CategoryId[];
  answers: object;
  lines: Array<{ productId: string; qty: number }>;
}): Promise<string> {
  const sql = await sqlOrThrow();
  for (let attempt = 0; attempt < 4; attempt++) {
    const code = newCode();
    const rows = (await sql`insert into mn_dossiers (code, owner_id, owner_role, baby_name, shared, lang, topics, answers, access_code)
      values (${code}, ${input.ownerId}, ${input.ownerRole}, ${input.babyName}, ${input.shared}, ${input.lang}, ${input.topics}, ${JSON.stringify(input.answers)}::jsonb, ${newAccessCode()})
      on conflict (code) do nothing returning id`) as Array<{ id: string }>;
    const id = rows[0]?.id;
    if (!id) continue;
    await addLines(sql, id, input.lines);
    return code;
  }
  throw new Error("code collision");
}

type Line = { productId: string; qty: number };

export type PreviewProduct = { id: string; category: CategoryId; emoji: string; name: Text; price: number; qty: number; image: string | null; must: boolean };

/** Produits proposés pour ces sujets, avec les prix et photos du catalogue vendu, pour que la maman choisisse. */
export async function previewProducts(topics: CategoryId[], answers: object): Promise<PreviewProduct[]> {
  const full = completeAnswers(answers as Partial<Answers>, topics);
  const lines = buildList(full, "confort").lines.filter((l) => topics.includes(l.category));
  if (!lines.length) return [];
  const sql = await sqlOrThrow();
  let rows = (await sql`select id, emoji, name, price, image_url from mn_products where active and id = any(${lines.map((l) => l.id)})`) as Array<{ id: string; emoji: string; name: Text; price: number; image_url: string | null }>;
  if (!rows.length) {
    await seedProducts(sql);
    rows = (await sql`select id, emoji, name, price, image_url from mn_products where active and id = any(${lines.map((l) => l.id)})`) as typeof rows;
  }
  const byId = new Map(rows.map((r) => [r.id, r]));
  return lines.flatMap((l) => {
    const p = byId.get(l.id);
    return p ? [{ id: l.id, category: l.category, emoji: p.emoji, name: p.name, price: p.price, qty: l.qty, image: p.image_url, must: l.priority === "must" }] : [];
  });
}

/** Liste conseillée pour ces sujets et ces réponses (prix « confort »). */
export function linesFor(topics: CategoryId[], answers: object): Line[] {
  const full = completeAnswers(answers as Partial<Answers>, topics);
  return buildList(full, "confort").lines.filter((l) => topics.includes(l.category)).map((l) => ({ productId: l.id, qty: l.qty }));
}

/**
 * Ajoute les articles au dossier en une seule requête. Si le catalogue vendu est vide
 * (préparation de la base interrompue), on le remplit puis on réessaie.
 */
async function addLines(sql: Sql, dossierId: string, lines: Line[]): Promise<number> {
  if (!lines.length) return 0;
  const insert = async () =>
    ((await sql.query(
      `insert into mn_dossier_items (dossier_id, product_id, qty)
       select $1::uuid, p.id, x.qty
       from jsonb_to_recordset($2::jsonb) as x(product_id text, qty int)
       join mn_products p on p.id = x.product_id and p.active
       on conflict do nothing
       returning id`,
      [dossierId, JSON.stringify(lines.map((l) => ({ product_id: l.productId, qty: l.qty })))],
    )) as unknown[]).length;
  const n = await insert();
  if (n > 0) return n;
  const count = (await sql.query(`select count(*)::int as n from mn_products`)) as Array<{ n: number }>;
  if ((count[0]?.n ?? 0) > 0) return 0;
  await seedProducts(sql);
  return insert();
}

/** Dossier resté vide : on le remplit à nouveau à partir de ses sujets et réponses. Réservé à la personne qui l'a créé. */
export async function refillIfEmpty(code: string, ownerId: string): Promise<boolean> {
  const sql = await sqlOrThrow();
  const rows = (await sql`select d.id, d.topics, d.answers from mn_dossiers d
    where d.code = ${code} and d.owner_id = ${ownerId}
      and not exists (select 1 from mn_dossier_items i where i.dossier_id = d.id)`) as Array<{ id: string; topics: CategoryId[]; answers: object }>;
  const d = rows[0];
  if (!d) return false;
  return (await addLines(sql, d.id, linesFor(d.topics ?? [], d.answers ?? {}))) > 0;
}

export type ViewItem = {
  id: string;
  productId: string;
  category: CategoryId;
  emoji: string;
  name: Text;
  why: Partial<Text>;
  imageUrl: string | null;
  qty: number;
  unitPrice: number;
  /** Stock validé dans l'admin et suffisant pour la quantité demandée. */
  available: boolean;
  claim: null | {
    status: ClaimStatus;
    byName: string;
    byAvatar: string | null;
    byRole: string;
    byId: string | null;
    mine: boolean;
    reference?: string;
    amount?: number;
    hasReceipt?: boolean;
    expiresAt?: string | null;
    adminNote?: string | null;
  };
};

export type DossierView = {
  code: string;
  babyName: string;
  shared: boolean;
  status: DossierStatus;
  topics: CategoryId[];
  isOwner: boolean;
  owner: { id: string; name: string; role: string };
  items: ViewItem[];
  members: Array<{ id: string; name: string; role: string; allPaid: boolean; count: number; avatar: string | null }>;
  progress: { paid: number; total: number };
  delivery: { city: string | null; address: string | null; phone: string | null } | null;
};

type ItemRow = {
  id: string; product_id: string; qty: number; category: CategoryId; emoji: string; name: Text; why: Partial<Text>;
  image_url: string | null; price: number; stock: number | null; active: boolean;
  claim_status: ClaimStatus | null; claim_user: string | null; reference: string | null; amount: number | null;
  has_receipt: boolean | null; expires_at: string | null; admin_note: string | null; by_name: string | null; by_role: string | null; by_avatar_v: string | null;
};

export async function fetchDossier(code: string, viewerId: string | null): Promise<DossierView | "private" | null> {
  if (!/^[a-z2-9]{8}$/.test(code)) return null;
  const sql = await db().catch(() => null);
  if (!sql) return null;
  await releaseExpired(sql);
  const rows = (await sql`select d.id, d.code, d.baby_name, d.shared, d.status, d.topics, d.owner_id,
      d.delivery_city, d.delivery_address, d.delivery_phone, u.name as owner_name, coalesce(d.owner_role, u.role) as owner_role, u.avatar_v as owner_avatar_v
    from mn_dossiers d join mn_users u on u.id = d.owner_id where d.code = ${code}`) as Array<{
    id: string; code: string; baby_name: string; shared: boolean; status: DossierStatus; topics: CategoryId[]; owner_id: string;
    delivery_city: string | null; delivery_address: string | null; delivery_phone: string | null; owner_name: string; owner_role: string; owner_avatar_v: string | null;
  }>;
  const d = rows[0];
  if (!d) return null;
  const isOwner = viewerId === d.owner_id;
  if (!d.shared && !isOwner) return "private";

  const itemRows = (await sql`select i.id, i.product_id, i.qty, p.category, p.emoji, p.name, p.why, p.image_url, p.price, p.stock, p.active,
      c.status as claim_status, c.user_id as claim_user, c.reference, c.amount, (c.receipt is not null) as has_receipt,
      c.expires_at, c.admin_note, cu.name as by_name, cu.role as by_role, cu.avatar_v as by_avatar_v
    from mn_dossier_items i
    join mn_products p on p.id = i.product_id
    left join mn_claims c on c.item_id = i.id
    left join mn_users cu on cu.id = c.user_id
    where i.dossier_id = ${d.id}
    order by p.sort, p.id`) as ItemRow[];

  const items: ViewItem[] = itemRows
    .filter((r) => r.active || r.claim_status)
    .map((r) => {
      const mine = !!viewerId && r.claim_user === viewerId;
      return {
        id: r.id,
        productId: r.product_id,
        category: r.category,
        emoji: r.emoji,
        name: r.name,
        why: r.why,
        imageUrl: r.image_url,
        qty: r.qty,
        unitPrice: r.price,
        available: r.stock !== null && r.stock >= r.qty,
        claim: r.claim_status
          ? {
              status: r.claim_status,
              byName: r.by_name ?? "",
              byAvatar: r.claim_user ? avatarUrl(r.claim_user, r.by_avatar_v) : null,
              byRole: r.by_role ?? "",
              byId: r.claim_user ?? null,
              mine,
              ...(mine
                ? {
                    reference: r.reference ?? undefined,
                    amount: r.amount ?? undefined,
                    hasReceipt: !!r.has_receipt,
                    expiresAt: r.expires_at ? new Date(r.expires_at).toISOString() : null,
                    adminNote: r.admin_note,
                  }
                : {}),
            }
          : null,
      };
    });

  const byMember = new Map<string, { id: string; name: string; role: string; allPaid: boolean; count: number; avatar: string | null }>();
  byMember.set(`owner`, { id: d.owner_id, name: d.owner_name, role: d.owner_role, allPaid: true, count: 0, avatar: avatarUrl(d.owner_id, d.owner_avatar_v) });
  for (const r of itemRows) {
    if (!r.claim_status || !r.claim_user) continue;
    const key = r.claim_user === d.owner_id ? "owner" : r.claim_user;
    const m = byMember.get(key) ?? { id: r.claim_user ?? "", name: r.by_name ?? "", role: r.by_role ?? "", allPaid: true, count: 0, avatar: avatarUrl(r.claim_user, r.by_avatar_v) };
    m.count += 1;
    if (r.claim_status !== "paid") m.allPaid = false;
    byMember.set(key, m);
  }

  return {
    code: d.code,
    babyName: d.baby_name,
    shared: d.shared,
    status: d.status,
    topics: d.topics,
    isOwner,
    owner: { id: d.owner_id, name: d.owner_name, role: d.owner_role },
    items,
    members: [...byMember.values()],
    progress: { paid: items.filter((i) => i.claim?.status === "paid").length, total: items.length },
    delivery: isOwner ? { city: d.delivery_city, address: d.delivery_address, phone: d.delivery_phone } : null,
  };
}

async function dossierId(sql: Sql, code: string): Promise<{ id: string; owner_id: string; shared: boolean } | null> {
  const rows = (await sql`select id, owner_id, shared from mn_dossiers where code = ${code}`) as Array<{ id: string; owner_id: string; shared: boolean }>;
  return rows[0] ?? null;
}

function newReference(code: string): string {
  const ALPHA = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let r = "";
  for (let i = 0; i < 4; i++) r += ALPHA[randomInt(ALPHA.length)];
  return `MN-${code.slice(0, 4).toUpperCase()}-${r}`;
}

export type ClaimResult = { ok: true } | { ok: false; reason: "taken" | "unavailable" | "notfound" | "private" };

/** « Moi je prends ça » : réserve l'article, retire le stock, et donne une référence de virement. */
export async function claimItem(code: string, itemId: string, userId: string): Promise<ClaimResult> {
  const sql = await sqlOrThrow();
  await releaseExpired(sql);
  const d = await dossierId(sql, code);
  if (!d) return { ok: false, reason: "notfound" };
  if (!d.shared && d.owner_id !== userId) return { ok: false, reason: "private" };
  const rows = (await sql`select i.id, i.qty, p.id as product_id, p.price from mn_dossier_items i join mn_products p on p.id = i.product_id
    where i.id = ${itemId} and i.dossier_id = ${d.id} and p.active`) as Array<{ id: string; qty: number; product_id: string; price: number }>;
  const item = rows[0];
  if (!item) return { ok: false, reason: "notfound" };
  const taken = (await sql`select 1 from mn_claims where item_id = ${item.id}`) as unknown[];
  if (taken.length) return { ok: false, reason: "taken" };
  const stock = (await sql`update mn_products set stock = stock - ${item.qty}
    where id = ${item.product_id} and stock is not null and stock >= ${item.qty} returning stock`) as unknown[];
  if (!stock.length) return { ok: false, reason: "unavailable" };
  const hours = reservationHours(await getSettings());
  try {
    await sql`insert into mn_claims (item_id, user_id, status, reference, amount, qty, expires_at)
      values (${item.id}, ${userId}, 'reserved', ${newReference(code)}, ${item.price * item.qty}, ${item.qty}, now() + ${hours}::int * interval '1 hour')`;
    return { ok: true };
  } catch {
    await sql`update mn_products set stock = stock + ${item.qty} where id = ${item.product_id} and stock is not null`;
    return { ok: false, reason: "taken" };
  }
}

/** La personne envoie la capture de son virement : l'article attend la confirmation de l'admin. */
export async function attachReceipt(itemId: string, userId: string, receipt: string): Promise<boolean> {
  const sql = await sqlOrThrow();
  const rows = (await sql`update mn_claims set receipt = ${receipt}, status = 'review', expires_at = null, admin_note = null
    where item_id = ${itemId} and user_id = ${userId} and status in ('reserved', 'review') returning id`) as unknown[];
  return rows.length > 0;
}

/** Annule sa propre réservation tant qu'elle n'est pas payée. */
export async function cancelClaim(itemId: string, userId: string): Promise<boolean> {
  const sql = await sqlOrThrow();
  const rows = (await sql`delete from mn_claims c using mn_dossier_items i
    where c.item_id = i.id and c.item_id = ${itemId} and c.user_id = ${userId} and c.status <> 'paid'
    returning i.product_id, c.qty`) as Array<{ product_id: string; qty: number }>;
  for (const r of rows) await sql`update mn_products set stock = stock + ${r.qty} where id = ${r.product_id} and stock is not null`;
  return rows.length > 0;
}

export async function setShared(code: string, ownerId: string, shared: boolean) {
  const sql = await sqlOrThrow();
  await sql`update mn_dossiers set shared = ${shared} where code = ${code} and owner_id = ${ownerId}`;
}

/** Supprime une liste de la maman, sauf si un proche a déjà payé ou envoyé un reçu (son argent doit rester traçable). */
export async function deleteDossier(code: string, ownerId: string): Promise<"ok" | "locked" | "missing"> {
  const sql = await sqlOrThrow();
  const rows = (await sql`select d.id,
      exists (select 1 from mn_dossier_items i join mn_claims c on c.item_id = i.id
              where i.dossier_id = d.id and (c.status in ('review', 'paid') or c.receipt is not null)) as locked
    from mn_dossiers d where d.code = ${code} and d.owner_id = ${ownerId}`) as Array<{ id: string; locked: boolean }>;
  if (!rows[0]) return "missing";
  if (rows[0].locked) return "locked";
  await sql`delete from mn_dossiers where id = ${rows[0].id} and owner_id = ${ownerId}`;
  return "ok";
}

export async function setDelivery(code: string, ownerId: string, v: { city: string; address: string; phone: string }) {
  const sql = await sqlOrThrow();
  await sql`update mn_dossiers set delivery_city = ${v.city || null}, delivery_address = ${v.address || null}, delivery_phone = ${v.phone || null}
            where code = ${code} and owner_id = ${ownerId}`;
}

/** Le parent retire un article qui n'a pas encore été pris. */
export async function removeItem(code: string, ownerId: string, itemId: string) {
  const sql = await sqlOrThrow();
  await sql`delete from mn_dossier_items i using mn_dossiers d
    where i.dossier_id = d.id and d.code = ${code} and d.owner_id = ${ownerId} and i.id = ${itemId}
      and not exists (select 1 from mn_claims c where c.item_id = i.id)`;
}

export type DossierSummary = { code: string; babyName: string; owner: boolean; paid: number; total: number; topics: string[]; createdAt: string; status: DossierStatus; pinned: boolean };

export async function dossiersOf(userId: string): Promise<DossierSummary[]> {
  const sql = await sqlOrThrow();
  return (await sql`select d.code, d.baby_name as "babyName", (d.owner_id = ${userId}) as owner, d.topics, d.created_at as "createdAt", d.status,
      exists (select 1 from mn_pins p where p.dossier_id = d.id and p.user_id = ${userId}) as pinned,
      (select count(*)::int from mn_dossier_items i join mn_claims c on c.item_id = i.id where i.dossier_id = d.id and c.status = 'paid') as paid,
      (select count(*)::int from mn_dossier_items i where i.dossier_id = d.id) as total
    from mn_dossiers d
    where d.owner_id = ${userId}
       or exists (select 1 from mn_dossier_items i join mn_claims c on c.item_id = i.id where i.dossier_id = d.id and c.user_id = ${userId})
    order by d.created_at desc`) as DossierSummary[];
}

/** Épingle ou retire une liste de la barre de gauche. Seulement une liste que la personne voit déjà. */
export async function setPinned(code: string, userId: string, pin: boolean) {
  const sql = await sqlOrThrow();
  const mine = (await dossiersOf(userId)).some((d) => d.code === code);
  if (!mine) return false;
  if (pin) await sql`insert into mn_pins (user_id, dossier_id) select ${userId}, id from mn_dossiers where code = ${code} on conflict do nothing`;
  else await sql`delete from mn_pins where user_id = ${userId} and dossier_id = (select id from mn_dossiers where code = ${code})`;
  return true;
}

// ——— Admin ———

export type AdminClaim = {
  id: string; status: ClaimStatus; reference: string; amount: number; qty: number; receipt: string | null; admin_note: string | null;
  created_at: string; expires_at: string | null; payer: string; payer_role: string; payer_phone: string | null;
  product: Text; code: string; baby_name: string;
};

export async function adminClaims(): Promise<AdminClaim[]> {
  const sql = await sqlOrThrow();
  await releaseExpired(sql);
  return (await sql`select c.id, c.status, c.reference, c.amount, c.qty, c.receipt, c.admin_note, c.created_at, c.expires_at,
      u.name as payer, u.role as payer_role, u.phone as payer_phone, p.name as product, d.code, d.baby_name
    from mn_claims c join mn_users u on u.id = c.user_id join mn_dossier_items i on i.id = c.item_id
    join mn_products p on p.id = i.product_id join mn_dossiers d on d.id = i.dossier_id
    where c.status <> 'paid' or c.paid_at > now() - interval '7 days'
    order by (c.status = 'review') desc, c.created_at desc limit 300`) as AdminClaim[];
}

export async function adminConfirmClaim(claimId: string) {
  const sql = await sqlOrThrow();
  await sql`update mn_claims set status = 'paid', paid_at = now(), expires_at = null where id = ${claimId}`;
}

/** Virement introuvable : la réservation repart en attente, avec un nouveau délai et un mot pour la personne. */
export async function adminRejectClaim(claimId: string, note: string) {
  const sql = await sqlOrThrow();
  const hours = reservationHours(await getSettings());
  await sql`update mn_claims set status = 'reserved', receipt = null, admin_note = ${note || null},
            expires_at = now() + ${hours}::int * interval '1 hour' where id = ${claimId} and status <> 'paid'`;
}

export async function adminReleaseClaim(claimId: string) {
  const sql = await sqlOrThrow();
  const rows = (await sql`delete from mn_claims c using mn_dossier_items i where c.item_id = i.id and c.id = ${claimId}
    returning i.product_id, c.qty`) as Array<{ product_id: string; qty: number }>;
  for (const r of rows) await sql`update mn_products set stock = stock + ${r.qty} where id = ${r.product_id} and stock is not null`;
}

export type AdminDossier = {
  code: string; baby_name: string; shared: boolean; status: DossierStatus; created_at: string;
  owner: string; owner_role: string; owner_phone: string | null;
  delivery_city: string | null; delivery_address: string | null; delivery_phone: string | null;
  paid: number; review: number; reserved: number; total: number; paid_amount: number;
};

export async function adminDossiers(): Promise<AdminDossier[]> {
  const sql = await sqlOrThrow();
  return (await sql`select d.code, d.baby_name, d.shared, d.status, d.created_at, u.name as owner, coalesce(d.owner_role, u.role) as owner_role, u.phone as owner_phone,
      d.delivery_city, d.delivery_address, d.delivery_phone,
      count(c.id) filter (where c.status = 'paid')::int as paid,
      count(c.id) filter (where c.status = 'review')::int as review,
      count(c.id) filter (where c.status = 'reserved')::int as reserved,
      count(i.id)::int as total,
      coalesce(sum(c.amount) filter (where c.status = 'paid'), 0)::int as paid_amount
    from mn_dossiers d join mn_users u on u.id = d.owner_id
    left join mn_dossier_items i on i.dossier_id = d.id left join mn_claims c on c.item_id = i.id
    group by d.id, u.id order by d.created_at desc limit 300`) as AdminDossier[];
}

export async function adminSetDossierStatus(code: string, status: DossierStatus) {
  const sql = await sqlOrThrow();
  await sql`update mn_dossiers set status = ${status} where code = ${code}`;
}

export async function adminStats(): Promise<{ dossiers: number; users: number; paidMonth: number; review: number }> {
  const sql = await sqlOrThrow();
  const rows = (await sql`select
      (select count(*)::int from mn_dossiers) as dossiers,
      (select count(*)::int from mn_users) as users,
      (select coalesce(sum(amount), 0)::int from mn_claims where status = 'paid' and paid_at >= date_trunc('month', now())) as "paidMonth",
      (select count(*)::int from mn_claims where status = 'review') as review`) as Array<{ dossiers: number; users: number; paidMonth: number; review: number }>;
  return rows[0];
}

// ——— Tableau de bord de l'admin ———

export type Dist = { key: string; count: number }[];
export type AdminDashboard = {
  users: number; newUsers: number; dossiers: number; newDossiers: number; sharedDossiers: number;
  items: number; reserved: number; review: number; paid: number; paidAmount: number; paidAmountAll: number;
  dossiersWithGift: number;
  series: { day: string; signups: number; dossiers: number; claims: number; paid: number }[];
  roles: Dist; topics: Dist; sex: Dist; babies: Dist; stage: Dist; langs: Dist;
  topProducts: { id: string; name: { fr: string }; count: number }[];
  latestUsers: { id: string; name: string; role: string; email: string | null; created_at: string }[];
  latestDossiers: { code: string; baby_name: string; owner: string; items: number; created_at: string }[];
};

/** Tous les chiffres du tableau de bord pour les `days` derniers jours (0 = depuis le début). */
export async function adminDashboard(days: number): Promise<AdminDashboard> {
  const sql = await sqlOrThrow();
  const since = days > 0 ? new Date(Date.now() - days * 86400000).toISOString() : "2000-01-01T00:00:00Z";
  const [k] = (await sql`select
      (select count(*)::int from mn_users) as users,
      (select count(*)::int from mn_users where created_at >= ${since}) as "newUsers",
      (select count(*)::int from mn_dossiers) as dossiers,
      (select count(*)::int from mn_dossiers where created_at >= ${since}) as "newDossiers",
      (select count(*)::int from mn_dossiers where created_at >= ${since} and shared) as "sharedDossiers",
      (select count(*)::int from mn_dossier_items where created_at >= ${since}) as items,
      (select count(*)::int from mn_claims where created_at >= ${since} and status = 'reserved') as reserved,
      (select count(*)::int from mn_claims where status = 'review') as review,
      (select count(*)::int from mn_claims where status = 'paid' and paid_at >= ${since}) as paid,
      (select coalesce(sum(amount), 0)::int from mn_claims where status = 'paid' and paid_at >= ${since}) as "paidAmount",
      (select coalesce(sum(amount), 0)::int from mn_claims where status = 'paid') as "paidAmountAll",
      (select count(distinct i.dossier_id)::int from mn_claims c join mn_dossier_items i on i.id = c.item_id join mn_dossiers d on d.id = i.dossier_id where d.created_at >= ${since}) as "dossiersWithGift"`) as Array<Omit<AdminDashboard, "series" | "roles" | "topics" | "sex" | "babies" | "stage" | "langs" | "topProducts" | "latestUsers" | "latestDossiers">>;
  // Courbe : au plus 365 jours, à partir de la première donnée si la période est « depuis le début ».
  const start = (await sql`select greatest(${since}::timestamptz, coalesce(least((select min(created_at) from mn_users), (select min(created_at) from mn_dossiers)), now()), now() - interval '365 days')::date as d`) as Array<{ d: string }>;
  const series = (await sql`select to_char(day, 'YYYY-MM-DD') as day,
      (select count(*)::int from mn_users where created_at::date = day) as signups,
      (select count(*)::int from mn_dossiers where created_at::date = day) as dossiers,
      (select count(*)::int from mn_claims where created_at::date = day) as claims,
      (select count(*)::int from mn_claims where status = 'paid' and paid_at::date = day) as paid
    from generate_series(${start[0].d}::date, now()::date, interval '1 day') as day order by day`) as AdminDashboard["series"];
  const dist = async (q: Promise<unknown>) => ((await q) as Dist).filter((r) => r.key);
  const [roles, topics, sex, babies, stage, langs] = await Promise.all([
    dist(sql`select coalesce(owner_role, u.role) as key, count(*)::int as count from mn_dossiers d join mn_users u on u.id = d.owner_id where d.created_at >= ${since} group by 1 order by 2 desc`),
    dist(sql`select t as key, count(*)::int as count from mn_dossiers, unnest(topics) t where created_at >= ${since} group by 1 order by 2 desc`),
    dist(sql`select answers->>'sex' as key, count(*)::int as count from mn_dossiers where created_at >= ${since} and answers ? 'sex' group by 1 order by 2 desc`),
    dist(sql`select answers->>'babies' as key, count(*)::int as count from mn_dossiers where created_at >= ${since} group by 1 order by 2 desc`),
    dist(sql`select answers->>'stage' as key, count(*)::int as count from mn_dossiers where created_at >= ${since} group by 1 order by 2 desc`),
    dist(sql`select lang as key, count(*)::int as count from mn_dossiers where created_at >= ${since} group by 1 order by 2 desc`),
  ]);
  const topProducts = (await sql`select p.id, p.name, count(*)::int as count from mn_claims c join mn_dossier_items i on i.id = c.item_id join mn_products p on p.id = i.product_id
    where c.created_at >= ${since} group by p.id order by 3 desc limit 10`) as AdminDashboard["topProducts"];
  const latestUsers = (await sql`select id, name, role, email, created_at from mn_users order by created_at desc limit 6`) as AdminDashboard["latestUsers"];
  const latestDossiers = (await sql`select d.code, d.baby_name, u.name as owner, (select count(*)::int from mn_dossier_items i where i.dossier_id = d.id) as items, d.created_at
    from mn_dossiers d join mn_users u on u.id = d.owner_id order by d.created_at desc limit 6`) as AdminDashboard["latestDossiers"];
  return { ...k, series, roles, topics, sex, babies, stage, langs, topProducts, latestUsers, latestDossiers };
}

export type AdminUser = { id: string; name: string; role: string; email: string | null; phone: string | null; created_at: string; dossiers: number; claims: number; paid_amount: number };

export async function adminUsers(): Promise<AdminUser[]> {
  const sql = await sqlOrThrow();
  return (await sql`select u.id, u.name, u.role, u.email, u.phone, u.created_at,
      (select count(*)::int from mn_dossiers d where d.owner_id = u.id) as dossiers,
      (select count(*)::int from mn_claims c where c.user_id = u.id) as claims,
      (select coalesce(sum(amount), 0)::int from mn_claims c where c.user_id = u.id and c.status = 'paid') as paid_amount
    from mn_users u order by u.created_at desc limit 500`) as AdminUser[];
}

export type AdminUserDetail = AdminUser & {
  lists: { code: string; baby_name: string; shared: boolean; status: DossierStatus; items: number; paid: number; created_at: string }[];
  gifts: { reference: string; status: ClaimStatus; amount: number; product: Text; code: string; baby_name: string; created_at: string }[];
};

export async function adminUserDetail(id: string): Promise<AdminUserDetail | null> {
  const sql = await sqlOrThrow();
  const [u] = (await sql`select u.id, u.name, u.role, u.email, u.phone, u.created_at,
      (select count(*)::int from mn_dossiers d where d.owner_id = u.id) as dossiers,
      (select count(*)::int from mn_claims c where c.user_id = u.id) as claims,
      (select coalesce(sum(amount), 0)::int from mn_claims c where c.user_id = u.id and c.status = 'paid') as paid_amount
    from mn_users u where u.id = ${id}`) as AdminUser[];
  if (!u) return null;
  const lists = (await sql`select d.code, d.baby_name, d.shared, d.status, d.created_at,
      (select count(*)::int from mn_dossier_items i where i.dossier_id = d.id) as items,
      (select count(*)::int from mn_dossier_items i join mn_claims c on c.item_id = i.id where i.dossier_id = d.id and c.status = 'paid') as paid
    from mn_dossiers d where d.owner_id = ${id} order by d.created_at desc`) as AdminUserDetail["lists"];
  const gifts = (await sql`select c.reference, c.status, c.amount, p.name as product, d.code, d.baby_name, c.created_at
    from mn_claims c join mn_dossier_items i on i.id = c.item_id join mn_products p on p.id = i.product_id join mn_dossiers d on d.id = i.dossier_id
    where c.user_id = ${id} order by c.created_at desc`) as AdminUserDetail["gifts"];
  return { ...u, lists, gifts };
}

/**
 * Supprime un compte, ses listes et ses réservations. Refusé s'il y a de l'argent en jeu
 * (cadeau payé ou reçu envoyé, par lui ou sur ses listes) : on garderait sinon une trace incomplète des virements.
 */
export async function adminDeleteUser(id: string): Promise<{ ok: true } | { ok: false; reason: "missing" | "money" | "self" }> {
  const sql = await sqlOrThrow();
  const owner = (await sql`select email from mn_users where id = ${id}`) as Array<{ email: string | null }>;
  if (owner[0] && isOwnerEmail(owner[0].email)) return { ok: false, reason: "self" };
  const [r] = (await sql`select exists(select 1 from mn_users where id = ${id}) as found,
      exists(select 1 from mn_claims c where c.status in ('paid', 'review') and (c.user_id = ${id}
        or c.item_id in (select i.id from mn_dossier_items i join mn_dossiers d on d.id = i.dossier_id where d.owner_id = ${id}))) as money`) as Array<{ found: boolean; money: boolean }>;
  if (!r.found) return { ok: false, reason: "missing" };
  if (r.money) return { ok: false, reason: "money" };
  await sql`delete from mn_users where id = ${id}`;
  return { ok: true };
}

// ——— Rôles : qui a accès à l'admin ———

export type AdminMember = { id: string; name: string; email: string | null; added_at: string | null };

export async function adminMembers(): Promise<AdminMember[]> {
  const sql = await sqlOrThrow();
  return (await sql`select u.id, u.name, u.email, a.added_at from mn_admins a join mn_users u on u.id = a.user_id order by a.added_at`) as AdminMember[];
}

/** Donne l'accès à un compte existant (avec mot de passe), trouvé par son e-mail. */
export async function adminGrant(email: string): Promise<"ok" | "unknown" | "already"> {
  const sql = await sqlOrThrow();
  const rows = (await sql`select id from mn_users where lower(email) = ${email.trim().toLowerCase()} and password_hash is not null`) as Array<{ id: string }>;
  if (!rows[0]) return "unknown";
  const added = (await sql`insert into mn_admins (user_id) values (${rows[0].id}) on conflict do nothing returning user_id`) as unknown[];
  return added.length ? "ok" : "already";
}

export async function adminRevoke(userId: string) {
  const sql = await sqlOrThrow();
  await sql`delete from mn_admins where user_id = ${userId}`;
}
