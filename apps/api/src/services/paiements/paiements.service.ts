import { randomInt } from "node:crypto";
import { Inject, Injectable } from "@nestjs/common";
import { SQL, type Sql } from "../../common/db";
import { SALES, listCheckout, shippingFee, type CartGroup, type CartView, type ClaimStatus, type DossierKind, type DossierStatus, type PotContribution, type PurchaseEntry, type SelfOrder, type ShippingRate, type Text } from "@mamanona/shared";
import { Domain, newCode, reservationHours } from "../../common/domain";
import { hasOffers, newOrderMails, takeOffer } from "../../common/offers";

/** Cadeaux réservés et virements. Écrit dans mn_claims, et dans le stock des produits réservés. */

/** « closed » : liste finalisée, fermée aux proches. « pot » : l'article est déjà couvert par la cagnotte du reste. */
export type ClaimResult = { ok: true } | { ok: false; reason: "taken" | "unavailable" | "notfound" | "private" | "limit" | "closed" | "pot" };
/** paid : tout est payé avec le crédit de la cagnotte, pas de virement à faire. */
export type CartBatchResult = { ok: true; reference: string; total: number; shipping: number; paid: boolean } | { ok: false; reason: "notfound" | "delivery" | "listdelivery" };

/** Quantité maximale d'un même article dans une commande pour soi (comme dans une liste). */
export const MAX_SELF_QTY = 30;

/**
 * Réservations en attente (sans reçu) qu'une personne peut garder en même temps, toutes listes confondues.
 * Le stock est commun à toutes les listes : sans plafond, un seul compte pourrait bloquer tout le catalogue pendant le délai de réservation.
 */
export const MAX_OPEN_CLAIMS = 30;

const REF_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

/** Référence à écrire dans le motif du virement, par exemple « MN-AB3D-K7QX ». */
export function newReference(code: string): string {
  let r = "";
  for (let i = 0; i < 4; i++) r += REF_ALPHABET[randomInt(REF_ALPHABET.length)];
  return `MN-${code.slice(0, 4).toUpperCase()}-${r}`;
}

@Injectable()
export class PaiementsService {
  constructor(
    @Inject(SQL) private readonly sql: Sql,
    @Inject(Domain) private readonly domain: Domain,
  ) {}

  /** « Moi je prends ça » : réserve l'article, retire le stock, et donne une référence de virement. */
  async claim(code: string, itemId: string, userId: string): Promise<ClaimResult> {
    // MVP sans vente sur le site : on ne réserve plus pour payer ici (voir SALES).
    if (!SALES) return { ok: false, reason: "notfound" };
    await this.domain.releaseExpired();
    const d = (await this.sql<{ id: string; owner_id: string; shared: boolean; mode: string; kind: string; rest_pot: boolean; finalized: boolean; city: string | null }>`
      select id, owner_id, shared, mode, kind, rest_pot, finalized_at is not null as finalized, delivery_city as city from mn_dossiers where code = ${code}`)[0];
    if (!d) return { ok: false, reason: "notfound" };
    const owner = d.owner_id === userId;
    // Liste finalisée : seule la créatrice prend encore des articles, avec le crédit de sa cagnotte, au prix de La boutique.
    const shopping = d.finalized && owner;
    if (d.finalized && !owner) return { ok: false, reason: "closed" };
    // Une cagnotte se paie par participations, jamais article par article.
    if (d.mode === "pot" && !shopping) return { ok: false, reason: "notfound" };
    if (!d.shared && !owner) return { ok: false, reason: "private" };
    const item = (await this.sql<{ id: string; qty: number; product_id: string; price: number }>`
      select i.id, i.qty, p.id as product_id, case when ${d.kind === "self" || shopping} then mn_price(p) else p.price end as price
      from mn_dossier_items i join mn_products p on p.id = i.product_id
      where i.id = ${itemId} and i.dossier_id = ${d.id} and p.active
        and (p.supplier_id is null or exists (select 1 from mn_suppliers s where s.user_id = p.supplier_id and s.status = 'active'))`)[0];
    if (!item) return { ok: false, reason: "notfound" };
    if ((await this.sql`select 1 from mn_claims where item_id = ${item.id}`).length) return { ok: false, reason: "taken" };
    // Reste en cagnotte : l'article ne se prend que si les participations tiennent encore dans ce qui resterait.
    if (d.rest_pot && !d.finalized && d.mode === "items") {
      if ((await this.potRoom(d.id, true)) < item.qty * item.price) return { ok: false, reason: "pot" };
    }
    const [{ n }] = await this.sql<{ n: number }>`select count(*)::int as n from mn_claims where user_id = ${userId} and status = 'reserved'`;
    if (n >= MAX_OPEN_CLAIMS) return { ok: false, reason: "limit" };
    // Marketplace : le produit a des vendeurs → le stock se prend chez la meilleure offre (prix, ville de livraison) ;
    // sinon, sur la fiche du produit comme avant.
    let seller: string | null = null;
    if (await hasOffers(this.sql, item.product_id)) {
      const best = await takeOffer(this.sql, item.product_id, item.qty, d.city);
      if (!best) return { ok: false, reason: "unavailable" };
      seller = best.supplierId;
    } else {
      const stock = await this.sql`update mn_products set stock = stock - ${item.qty}
        where id = ${item.product_id} and stock is not null and stock >= ${item.qty} returning stock`;
      if (!stock.length) return { ok: false, reason: "unavailable" };
    }
    const hours = reservationHours(await this.domain.settings());
    try {
      await this.sql`insert into mn_claims (item_id, user_id, status, reference, amount, qty, expires_at, seller_id)
        values (${item.id}, ${userId}, 'reserved', ${newReference(code)}, ${item.price * item.qty}, ${item.qty}, now() + ${hours}::int * interval '1 hour', ${seller})`;
      return { ok: true };
    } catch {
      // Quelqu'un a réservé le même article au même moment : on rend le stock.
      await this.domain.restock([{ product_id: item.product_id, qty: item.qty, seller_id: seller }]);
      return { ok: false, reason: "taken" };
    }
  }

  /** La personne envoie la capture de son virement : l'article attend la confirmation de l'admin. */
  async attachReceipt(itemId: string, userId: string, receipt: string, note?: string): Promise<boolean> {
    const rows = await this.sql`update mn_claims set receipt = ${receipt}, gift_note = ${note || null}, status = 'review', expires_at = null, admin_note = null
      where item_id = ${itemId} and user_id = ${userId} and status in ('reserved', 'review') returning id`;
    return rows.length > 0;
  }

  /**
   * « Tout payer en un virement » : regroupe les articles réservés par la personne dans ce dossier
   * sous une seule référence, celle à écrire dans le motif du virement.
   */
  async batch(code: string, userId: string): Promise<{ ok: true; reference: string } | { ok: false; reason: "notfound" }> {
    await this.domain.releaseExpired();
    const rows = await this.sql<{ id: string; batch_ref: string | null }>`select c.id, c.batch_ref from mn_claims c
      join mn_dossier_items i on i.id = c.item_id join mn_dossiers d on d.id = i.dossier_id
      where d.code = ${code} and c.user_id = ${userId} and c.status = 'reserved'
        and not (d.finalized_at is not null and d.owner_id = ${userId})`;
    if (!rows.length) return { ok: false, reason: "notfound" };
    // Même groupe qu'avant (au plus un article retiré, annulé ou expiré) : on garde la référence.
    // Un article ajouté depuis donne un nouveau total, donc une nouvelle référence.
    const refs = new Set(rows.map((r) => r.batch_ref));
    const kept = refs.size === 1 ? rows[0].batch_ref : null;
    if (kept) return { ok: true, reference: kept };
    const reference = newReference(code);
    await this.sql`update mn_claims set batch_ref = ${reference} where id = any(${rows.map((r) => r.id)}::uuid[])`;
    return { ok: true, reference };
  }

  /** Une seule capture pour le virement groupé : tous les articles du groupe passent en vérification. */
  async attachBatchReceipt(code: string, reference: string, userId: string, receipt: string, note?: string): Promise<boolean> {
    const rows = await this.sql`update mn_claims c set receipt = ${receipt}, status = 'review', expires_at = null, admin_note = null
      from mn_dossier_items i, mn_dossiers d
      where i.id = c.item_id and d.id = i.dossier_id and d.code = ${code}
        and c.batch_ref = ${reference} and c.user_id = ${userId} and c.status in ('reserved', 'review') returning c.id`;
    if (!rows.length) return false;
    // Le petit mot est gardé une seule fois, sur le premier article du virement, pour ne pas le répéter sur la liste.
    const ids = rows.map((r) => (r as { id: string }).id);
    await this.sql`update mn_claims set gift_note = null where id = any(${ids}::uuid[])`;
    if (note) await this.sql`update mn_claims set gift_note = ${note} where id = (select id from mn_claims where id = any(${ids}::uuid[]) order by created_at, id limit 1)`;
    return true;
  }

  /**
   * Annule sa propre réservation tant que le reçu n'est pas envoyé. Après le reçu, l'argent est
   * peut-être déjà parti : seule l'admin peut libérer l'article, pour garder la trace du virement.
   */
  async cancel(itemId: string, userId: string): Promise<boolean> {
    const rows = await this.sql<{ product_id: string; qty: number; seller_id: string | null }>`delete from mn_claims c using mn_dossier_items i
      where c.item_id = i.id and c.item_id = ${itemId} and c.user_id = ${userId} and c.status = 'reserved' and c.receipt is null
      returning i.product_id, c.qty, c.seller_id`;
    await this.domain.restock(rows);
    // Achat pour soi, ou article ajouté à une liste finalisée : il n'a plus de raison d'être dans la commande.
    if (rows.length) await this.sql`delete from mn_dossier_items i using mn_dossiers d
      where i.dossier_id = d.id and i.id = ${itemId} and d.owner_id = ${userId}
        and (d.kind = 'self' or (d.finalized_at is not null and i.created_at > d.finalized_at))`;
    return rows.length > 0;
  }

  // ——— « Acheter pour moi » et panier ———

  /**
   * Commande pour soi en cours : la dernière commande de la personne dont rien n'est encore payé ni en vérification.
   * Une fois le reçu envoyé, la commande est figée ; le prochain achat ouvre une nouvelle commande.
   */
  private async openSelf(userId: string): Promise<{ id: string; code: string } | null> {
    const rows = await this.sql<{ id: string; code: string }>`select d.id, d.code from mn_dossiers d
      where d.owner_id = ${userId} and d.kind = 'self' and d.status = 'open'
        and not exists (select 1 from mn_dossier_items i join mn_claims c on c.item_id = i.id where i.dossier_id = d.id and c.status in ('review', 'paid'))
      order by d.created_at desc limit 1`;
    return rows[0] ?? null;
  }

  private async ensureSelf(userId: string, lang: string): Promise<{ id: string; code: string }> {
    const open = await this.openSelf(userId);
    if (open) return open;
    // L'adresse de la commande précédente est reprise : la personne n'a pas à la retaper.
    const last = (await this.sql<{ delivery_city: string | null; delivery_address: string | null; delivery_phone: string | null }>`
      select delivery_city, delivery_address, delivery_phone from mn_dossiers where owner_id = ${userId} and kind = 'self' and delivery_address is not null
      order by created_at desc limit 1`)[0];
    for (let attempt = 0; attempt < 4; attempt++) {
      const code = newCode();
      const rows = await this.sql<{ id: string }>`insert into mn_dossiers (code, owner_id, owner_role, baby_name, occasion, shared, mode, kind, lang, delivery_city, delivery_address, delivery_phone)
        values (${code}, ${userId}, 'moi', 'Mes achats', 'autre', false, 'items', 'self', ${lang},
                ${last?.delivery_city ?? null}, ${last?.delivery_address ?? null}, ${last?.delivery_phone ?? null})
        on conflict (code) do nothing returning id`;
      if (rows[0]) return { id: rows[0].id, code };
    }
    throw new Error("code collision");
  }

  /** « Acheter pour moi » : ajoute un article à sa commande (ou un de plus s'il y est déjà), et le réserve comme un cadeau. */
  async addSelf(userId: string, productId: string, lang: string): Promise<ClaimResult> {
    // MVP sans vente sur le site : on ne réserve plus pour payer ici (voir SALES).
    if (!SALES) return { ok: false, reason: "notfound" };
    await this.domain.releaseExpired();
    const p = (await this.sql<{ id: string; price: number }>`select p.id, mn_price(p) as price from mn_products p where p.id = ${productId} and p.active and p.price > 0
      and (p.supplier_id is null or exists (select 1 from mn_suppliers s where s.user_id = p.supplier_id and s.status = 'active'))`)[0];
    if (!p) return { ok: false, reason: "notfound" };
    return this.addTo(await this.ensureSelf(userId, lang), userId, p);
  }

  /**
   * Liste finalisée : la créatrice ajoute un article de La boutique à sa liste (ou un de plus), payé avec le crédit
   * de la cagnotte et livré avec la liste. Un article déjà là et libre est simplement pris.
   */
  async addToList(userId: string, code: string, productId: string): Promise<ClaimResult> {
    // MVP sans vente sur le site : on ne réserve plus pour payer ici (voir SALES).
    if (!SALES) return { ok: false, reason: "notfound" };
    await this.domain.releaseExpired();
    const d = (await this.sql<{ id: string; code: string }>`select id, code from mn_dossiers
      where code = ${code} and owner_id = ${userId} and kind = 'list' and finalized_at is not null`)[0];
    if (!d) return { ok: false, reason: "notfound" };
    const p = (await this.sql<{ id: string; price: number }>`select p.id, mn_price(p) as price from mn_products p where p.id = ${productId} and p.active and p.price > 0
      and (p.supplier_id is null or exists (select 1 from mn_suppliers s where s.user_id = p.supplier_id and s.status = 'active'))`)[0];
    if (!p) return { ok: false, reason: "notfound" };
    return this.addTo(d, userId, p);
  }

  private async addTo(target: { id: string; code: string }, userId: string, p: { id: string; price: number }): Promise<ClaimResult> {
    const existing = (await this.sql<{ id: string; qty: number; claim_id: string | null; claim_user: string | null; claim_status: string | null; seller_id: string | null }>`
      select i.id, i.qty, c.id as claim_id, c.user_id as claim_user, c.status as claim_status, c.seller_id from mn_dossier_items i
      left join mn_claims c on c.item_id = i.id where i.dossier_id = ${target.id} and i.product_id = ${p.id}`)[0];
    if (existing?.claim_id) {
      // Déjà offert par un proche, ou déjà payé : on ne touche pas à son article.
      if (existing.claim_user !== userId || existing.claim_status !== "reserved") return { ok: false, reason: "taken" };
      if (existing.qty >= MAX_SELF_QTY) return { ok: false, reason: "limit" };
      // Un exemplaire de plus, chez le même vendeur que les autres (marketplace) ou sur la fiche.
      if (existing.seller_id) {
        if (!(await takeOffer(this.sql, p.id, 1, null, existing.seller_id))) return { ok: false, reason: "unavailable" };
      } else {
        const stock = await this.sql`update mn_products set stock = stock - 1 where id = ${p.id} and stock is not null and stock >= 1 returning stock`;
        if (!stock.length) return { ok: false, reason: "unavailable" };
      }
      const hours = reservationHours(await this.domain.settings());
      // Nouveau total : l'ancienne référence de virement groupé ne vaut plus.
      await this.sql`update mn_dossier_items set qty = qty + 1 where id = ${existing.id}`;
      await this.sql`update mn_claims set qty = qty + 1, amount = amount + ${p.price}, batch_ref = null,
        expires_at = now() + ${hours}::int * interval '1 hour' where id = ${existing.claim_id} and status = 'reserved'`;
      return { ok: true };
    }
    const item = existing ?? (await this.sql<{ id: string }>`insert into mn_dossier_items (dossier_id, product_id, qty) values (${target.id}, ${p.id}, 1)
      on conflict (dossier_id, product_id) do update set qty = mn_dossier_items.qty returning id`)[0];
    const res = await this.claim(target.code, item.id, userId);
    if (!res.ok && !existing) await this.sql`delete from mn_dossier_items i where i.id = ${item.id} and not exists (select 1 from mn_claims c where c.item_id = i.id)`;
    return res;
  }

  /** Panier, achat pour soi : un exemplaire de moins (le dernier ne s'enlève qu'avec « Annuler »). */
  async removeOneSelf(userId: string, itemId: string): Promise<boolean> {
    const rows = await this.sql<{ product_id: string; seller_id: string | null }>`update mn_claims c set qty = c.qty - 1, amount = c.amount - c.amount / c.qty, batch_ref = null
      from mn_dossier_items i, mn_dossiers d, mn_products p
      where c.item_id = i.id and i.dossier_id = d.id and p.id = i.product_id and c.item_id = ${itemId} and c.user_id = ${userId}
        and (d.kind = 'self' or d.finalized_at is not null) and d.owner_id = ${userId} and c.status = 'reserved' and c.receipt is null and c.qty > 1
      returning i.product_id, c.seller_id`;
    if (!rows.length) return false;
    await this.sql`update mn_dossier_items set qty = qty - 1 where id = ${itemId} and qty > 1`;
    await this.domain.restock([{ product_id: rows[0].product_id, qty: 1, seller_id: rows[0].seller_id }]);
    return true;
  }

  /** Panier : tout ce que la personne a réservé et pas encore payé, rangé par liste, avec ses achats pour elle à part. */
  async cart(userId: string): Promise<CartView> {
    await this.domain.releaseExpired();
    type Row = { code: string; kind: DossierKind; title: string; occasion: string; item_id: string; product_id: string; name: Text; emoji: string;
      image_url: string | null; qty: number; amount: number; expires_at: string | null; admin_note: string | null };
    const rows = await this.sql<Row>`select d.code, d.kind, d.baby_name as title, d.occasion, i.id as item_id, p.id as product_id, p.name, p.emoji, p.image_url,
        c.qty, c.amount, c.expires_at, c.admin_note
      from mn_claims c join mn_dossier_items i on i.id = c.item_id join mn_dossiers d on d.id = i.dossier_id join mn_products p on p.id = i.product_id
      where c.user_id = ${userId} and c.status = 'reserved' and c.receipt is null
      order by (d.kind = 'self'), d.created_at, c.created_at`;
    const groups = new Map<string, CartGroup>();
    for (const r of rows) {
      const g = groups.get(r.code) ?? { code: r.code, kind: r.kind, title: r.title, occasion: r.occasion, items: [] };
      g.items.push({ itemId: r.item_id, productId: r.product_id, name: r.name, emoji: r.emoji, imageUrl: r.image_url, qty: r.qty, amount: r.amount,
        expiresAt: r.expires_at ? new Date(r.expires_at).toISOString() : null, adminNote: r.admin_note });
      groups.set(r.code, g);
    }
    const self = await this.openSelf(userId);
    const d = (await this.sql<{ city: string | null; address: string | null; phone: string | null; user_phone: string | null }>`
      select d.delivery_city as city, d.delivery_address as address, d.delivery_phone as phone, u.phone as user_phone from mn_users u
      left join mn_dossiers d on d.id = ${self?.id ?? null} where u.id = ${userId}`)[0];
    const mine = rows.filter((r) => r.kind === "self").reduce((sum, r) => sum + r.amount, 0);
    const rates = await this.shippingRates();
    const shipping = shippingFee(mine, d?.city, rates);
    // Listes finalisées de la personne : crédit de la cagnotte et livraison de la liste.
    const fin = await this.finalizedLists(userId);
    let listShipping = 0, credit = 0;
    for (const g of groups.values()) {
      const f = fin.get(g.code);
      if (!f) continue;
      const co = listCheckout({ goods: g.items.reduce((n, i) => n + i.amount, 0), shippedBefore: f.shipped, shippingPaid: f.shippingPaid, credit: f.creditLeft, city: f.city, rates });
      g.finalized = { credit: co.credit, shipping: co.shipping, freeLeft: co.freeLeft, creditLeft: f.creditLeft };
      listShipping += co.shipping;
      credit += co.credit;
    }
    return {
      groups: [...groups.values()],
      total: rows.reduce((sum, r) => sum + r.amount, 0) + shipping + listShipping - credit,
      delivery: { city: d?.city ?? "", address: d?.address ?? "", phone: d?.phone ?? d?.user_phone ?? "" },
      selfCode: self?.code ?? null,
      shipping,
      listShipping,
      credit,
    };
  }

  /**
   * Listes finalisées de la personne, par code : crédit encore libre, ce qui part déjà chez elle
   * (articles en vérification ou payés) et la livraison déjà payée.
   */
  private async finalizedLists(userId: string) {
    const rows = await this.sql<{ code: string; city: string | null; address: string | null; phone: string | null; credit_left: number; shipped: number; shipping_paid: number }>`
      select d.code, d.delivery_city as city, d.delivery_address as address, d.delivery_phone as phone,
        greatest(0, d.credit - coalesce(sum(c.credit), 0))::int as credit_left,
        coalesce(sum(c.amount), 0)::int as shipped, coalesce(sum(c.shipping), 0)::int as shipping_paid
      from mn_dossiers d
      left join mn_dossier_items i on i.dossier_id = d.id
      left join mn_claims c on c.item_id = i.id and c.status in ('review', 'paid')
      where d.owner_id = ${userId} and d.kind = 'list' and d.finalized_at is not null
      group by d.id`;
    return new Map(rows.map((r) => [r.code, { city: r.city, address: r.address, phone: r.phone, creditLeft: r.credit_left, shipped: r.shipped, shippingPaid: r.shipping_paid }]));
  }

  /**
   * « Payer en un seul virement » : une seule référence pour tout le panier, cadeaux des listes et achats pour soi.
   * Les achats pour soi ont besoin d'une adresse de livraison avant de payer.
   */
  async cartBatch(userId: string): Promise<CartBatchResult> {
    await this.domain.releaseExpired();
    const rows = await this.sql<{ id: string; batch_ref: string | null; code: string; kind: DossierKind; city: string | null; address: string | null; phone: string | null; amount: number }>`
      select c.id, c.batch_ref, d.code, d.kind, d.delivery_city as city, d.delivery_address as address, d.delivery_phone as phone, c.amount from mn_claims c
      join mn_dossier_items i on i.id = c.item_id join mn_dossiers d on d.id = i.dossier_id
      where c.user_id = ${userId} and c.status = 'reserved' and c.receipt is null order by c.created_at`;
    if (!rows.length) return { ok: false, reason: "notfound" };
    if (rows.some((r) => r.kind === "self" && (!r.address || !r.phone))) return { ok: false, reason: "delivery" };
    // Frais de livraison des achats pour soi : retenus sur la commande au moment de payer (la ville a pu changer).
    const self = rows.filter((r) => r.kind === "self");
    const rates = await this.shippingRates();
    const shipping = shippingFee(self.reduce((n, r) => n + r.amount, 0), self[0]?.city, rates);
    if (self.length) await this.sql`update mn_dossiers set shipping_fee = ${shipping} where code = ${self[0].code}`;
    // Listes finalisées : la livraison va sur le premier article, puis le crédit de la cagnotte paie ce qu'il peut, article par article.
    const fin = await this.finalizedLists(userId);
    let listShipping = 0, credit = 0;
    for (const [code, f] of fin) {
      const mine = rows.filter((r) => r.code === code);
      if (!mine.length) continue;
      if (!f.address || !f.phone) return { ok: false, reason: "listdelivery" };
      const co = listCheckout({ goods: mine.reduce((n, r) => n + r.amount, 0), shippedBefore: f.shipped, shippingPaid: f.shippingPaid, credit: f.creditLeft, city: f.city, rates });
      let left = co.credit;
      for (const [k, r] of mine.entries()) {
        const ship = k === 0 ? co.shipping : 0;
        const use = Math.min(left, r.amount + ship);
        left -= use;
        await this.sql`update mn_claims set shipping = ${ship}, credit = ${use} where id = ${r.id}`;
      }
      listShipping += co.shipping;
      credit += co.credit;
    }
    const total = rows.reduce((n, r) => n + r.amount, 0) + shipping + listShipping - credit;
    const refs = new Set(rows.map((r) => r.batch_ref));
    const kept = refs.size === 1 ? rows[0].batch_ref : null;
    const reference = kept ?? newReference(rows[0].code);
    if (!kept) await this.sql`update mn_claims set batch_ref = ${reference} where id = any(${rows.map((r) => r.id)}::uuid[])`;
    // Tout est couvert par le crédit : rien à virer, les articles sont payés tout de suite.
    if (total <= 0) {
      await this.sql`update mn_claims set status = 'paid', paid_at = now(), expires_at = null where id = any(${rows.map((r) => r.id)}::uuid[]) and status = 'reserved'`;
      await newOrderMails(this.sql);
      return { ok: true, reference, total: 0, shipping: shipping + listShipping, paid: true };
    }
    return { ok: true, reference, total, shipping: shipping + listShipping, paid: false };
  }

  /** Prix de livraison réglés dans l'admin (clé de ville, '*' = autres villes). */
  async shippingRates(): Promise<ShippingRate[]> {
    return this.sql<ShippingRate>`select city_key as key, city, price from mn_shipping_rates order by city`;
  }

  /** Une seule capture pour tout le panier. Le petit mot va sur les cadeaux de chaque liste, jamais sur les achats pour soi. */
  async cartReceipt(userId: string, reference: string, receipt: string, note?: string): Promise<boolean> {
    const rows = await this.sql<{ id: string }>`update mn_claims set receipt = ${receipt}, status = 'review', expires_at = null, admin_note = null, gift_note = null
      where batch_ref = ${reference} and user_id = ${userId} and status in ('reserved', 'review') returning id`;
    if (!rows.length) return false;
    if (note) {
      const ids = rows.map((r) => r.id);
      await this.sql`update mn_claims set gift_note = ${note} where id in (
        select distinct on (i.dossier_id) c.id from mn_claims c join mn_dossier_items i on i.id = c.item_id join mn_dossiers d on d.id = i.dossier_id
        where c.id = any(${ids}::uuid[]) and d.kind = 'list' order by i.dossier_id, c.created_at, c.id)`;
    }
    return true;
  }

  /** « Mes commandes » : les commandes pour soi déjà envoyées (reçu en vérification ou payées), de la plus récente à la plus ancienne. */
  async orders(userId: string): Promise<SelfOrder[]> {
    type Row = { code: string; created_at: string; status: DossierStatus; review: boolean; amount: number; city: string | null; items: SelfOrder["items"] };
    const rows = await this.sql<Row>`select d.code, d.created_at, d.status, d.delivery_city as city,
        bool_or(c.status <> 'paid') as review, coalesce(sum(c.amount), 0)::int as amount,
        jsonb_agg(jsonb_build_object('name', p.name, 'emoji', p.emoji, 'qty', c.qty) order by c.created_at) as items
      from mn_dossiers d join mn_dossier_items i on i.dossier_id = d.id join mn_claims c on c.item_id = i.id join mn_products p on p.id = i.product_id
      where d.owner_id = ${userId} and d.kind = 'self' and c.status in ('review', 'paid')
      group by d.id order by d.created_at desc limit 50`;
    return rows.map((r) => ({ code: r.code, createdAt: new Date(r.created_at).toISOString(), status: r.status, pay: (r.review ? "review" : "paid") as ClaimStatus,
      items: r.items, amount: r.amount, city: r.city }));
  }

  /**
   * Historique d'achats : commandes pour soi et cadeaux offerts (un virement = une ligne), du plus récent au plus ancien.
   * Seulement ce qui a un reçu (en vérification) ou est payé ; le panier en cours n'y est pas.
   */
  async history(userId: string): Promise<PurchaseEntry[]> {
    type Row = { kind: "self" | "gift"; code: string; title: string; occasion: string; date: string; review: boolean; status: DossierStatus;
      items: PurchaseEntry["items"]; amount: number; shipping: number; city: string | null };
    const rows = await this.sql<Row>`select * from (
      select case when d.kind = 'self' then 'self' else 'gift' end as kind, d.code, d.baby_name as title, d.occasion, d.status,
        max(coalesce(c.paid_at, c.created_at)) as date, bool_or(c.status <> 'paid') as review, coalesce(sum(c.amount - c.credit + c.shipping), 0)::int as amount,
        case when d.kind = 'self' then d.shipping_fee else 0 end as shipping, case when d.kind = 'self' then d.delivery_city end as city,
        jsonb_agg(jsonb_build_object('name', p.name, 'emoji', p.emoji, 'qty', c.qty) order by c.created_at) as items
      from mn_claims c join mn_dossier_items i on i.id = c.item_id join mn_dossiers d on d.id = i.dossier_id join mn_products p on p.id = i.product_id
      where c.user_id = ${userId} and c.status in ('review', 'paid')
      group by d.id, case when d.kind = 'self' then '' else coalesce(c.batch_ref, c.reference) end
      union all
      select 'gift', d.code, d.baby_name, d.occasion, d.status, coalesce(k.paid_at, k.created_at), k.status <> 'paid', k.amount, 0, null,
        jsonb_build_array(jsonb_build_object('name', '{"fr":"Participation à la cagnotte","en":"Group gift contribution","ar":"مساهمة في صندوق المساهمة"}'::jsonb, 'emoji', '💝', 'qty', 1))
      from mn_contributions k join mn_dossiers d on d.id = k.dossier_id
      where k.user_id = ${userId} and k.status in ('review', 'paid')
    ) x order by date desc limit 100`;
    return rows.map((r) => ({ kind: r.kind, code: r.code, title: r.title, occasion: r.occasion, date: new Date(r.date).toISOString(),
      pay: (r.review ? "review" : "paid") as ClaimStatus, status: r.status, items: r.items, amount: r.amount + r.shipping, shipping: r.shipping, city: r.city }));
  }

  // ——— Cagnotte : chaque proche donne le montant qu'il veut ———

  /**
   * « Je participe » : garde le montant choisi pour la personne, avec une référence de virement.
   * Le montant ne peut pas dépasser ce qui reste à financer (total moins les autres participations).
   */
  async contribute(code: string, userId: string, amount: number): Promise<({ ok: true } & PotContribution) | { ok: false; reason: "notfound" | "private" | "toomuch" | "full" }> {
    if (!SALES) return { ok: false, reason: "notfound" };
    await this.domain.releaseExpired();
    const d = (await this.sql<{ id: string; owner_id: string; shared: boolean; mode: string; status: string; rest_pot: boolean; finalized: boolean }>`
      select id, owner_id, shared, mode, status, rest_pot, finalized_at is not null as finalized from mn_dossiers where code = ${code}`)[0];
    // Cagnotte de toute la liste, ou du reste quand la créatrice l'a choisi ; plus rien une fois la liste finalisée.
    const rest = d?.mode === "items" && d.rest_pot;
    if (!d || (d.mode !== "pot" && !rest) || d.status !== "open" || d.finalized) return { ok: false, reason: "notfound" };
    if (!d.shared && d.owner_id !== userId) return { ok: false, reason: "private" };
    const hours = reservationHours(await this.domain.settings());
    // Une seule requête : le montant n'est gardé que s'il tient encore dans ce qui reste, même si deux proches participent en même temps.
    const rows = await this.sql<{ id: string; reference: string; expires_at: string }>`insert into mn_contributions (dossier_id, user_id, status, reference, amount, expires_at)
      select ${d.id}, ${userId}, 'reserved', ${newReference(code)}, ${amount}, now() + ${hours}::int * interval '1 hour'
      where ${amount} <= (select coalesce(sum(i.qty * p.price), 0) from mn_dossier_items i join mn_products p on p.id = i.product_id where i.dossier_id = ${d.id} and p.active
                            and (not ${rest} or not exists (select 1 from mn_claims k where k.item_id = i.id)))
                      - (select coalesce(sum(c.amount), 0) from mn_contributions c where c.dossier_id = ${d.id})
      returning id, reference, expires_at`;
    const r = rows[0];
    if (r) return { ok: true, id: r.id, status: "reserved", amount, reference: r.reference, expiresAt: new Date(r.expires_at).toISOString(), adminNote: null, hasReceipt: false };
    const open = await this.potRoom(d.id, rest);
    return { ok: false, reason: open > 0 ? "toomuch" : "full" };
  }

  /** Ce que la cagnotte peut encore recevoir : la liste (ou ce qui n'est pas pris, pour le reste) moins les participations. */
  private async potRoom(dossierId: string, rest: boolean): Promise<number> {
    const r = await this.sql<{ open: number }>`select (
        (select coalesce(sum(i.qty * p.price), 0) from mn_dossier_items i join mn_products p on p.id = i.product_id where i.dossier_id = ${dossierId} and p.active
          and (not ${rest} or not exists (select 1 from mn_claims k where k.item_id = i.id)))
      - (select coalesce(sum(c.amount), 0) from mn_contributions c where c.dossier_id = ${dossierId}))::int as open`;
    return Math.max(0, r[0]?.open ?? 0);
  }

  async contributionReceipt(id: string, userId: string, receipt: string, note?: string): Promise<boolean> {
    const rows = await this.sql`update mn_contributions set receipt = ${receipt}, gift_note = ${note || null}, status = 'review', expires_at = null, admin_note = null
      where id = ${id} and user_id = ${userId} and status in ('reserved', 'review') returning id`;
    return rows.length > 0;
  }

  async cancelContribution(id: string, userId: string): Promise<boolean> {
    // Même règle que pour un cadeau : plus d'annulation une fois le reçu envoyé.
    const rows = await this.sql`delete from mn_contributions where id = ${id} and user_id = ${userId} and status = 'reserved' and receipt is null returning id`;
    return rows.length > 0;
  }

  // ——— Admin : vérification des virements ———
  // Les mêmes boutons servent aux cadeaux et aux participations à la cagnotte : un identifiant n'existe que dans une des deux tables.

  async confirm(claimId: string) {
    await this.sql`update mn_claims set status = 'paid', paid_at = now(), expires_at = null where id = ${claimId}`;
    await this.sql`update mn_contributions set status = 'paid', paid_at = now(), expires_at = null where id = ${claimId}`;
    await newOrderMails(this.sql);
  }

  /** Virement introuvable : la réservation repart en attente, avec un nouveau délai et un mot pour la personne. */
  async reject(claimId: string, note: string) {
    const hours = reservationHours(await this.domain.settings());
    await this.sql`update mn_claims set status = 'reserved', receipt = null, admin_note = ${note || null},
      expires_at = now() + ${hours}::int * interval '1 hour' where id = ${claimId} and status <> 'paid'`;
    await this.sql`update mn_contributions set status = 'reserved', receipt = null, admin_note = ${note || null},
      expires_at = now() + ${hours}::int * interval '1 hour' where id = ${claimId} and status <> 'paid'`;
  }

  /** Virement groupé : confirme ou refuse d'un coup tous les articles qui partagent sa référence. */
  async confirmBatch(reference: string) {
    await this.sql`update mn_claims set status = 'paid', paid_at = now(), expires_at = null where batch_ref = ${reference} and status <> 'paid'`;
    await newOrderMails(this.sql);
  }

  async rejectBatch(reference: string, note: string) {
    const hours = reservationHours(await this.domain.settings());
    await this.sql`update mn_claims set status = 'reserved', receipt = null, admin_note = ${note || null},
      expires_at = now() + ${hours}::int * interval '1 hour' where batch_ref = ${reference} and status <> 'paid'`;
  }

  async release(claimId: string) {
    const rows = await this.sql<{ product_id: string; qty: number; seller_id: string | null }>`delete from mn_claims c using mn_dossier_items i
      where c.item_id = i.id and c.id = ${claimId} returning i.product_id, c.qty, c.seller_id`;
    await this.domain.restock(rows);
    await this.sql`delete from mn_contributions where id = ${claimId}`;
  }
}
