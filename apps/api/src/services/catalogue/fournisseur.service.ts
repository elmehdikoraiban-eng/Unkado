import { randomBytes } from "node:crypto";
import { Inject, Injectable } from "@nestjs/common";
import type {
  AdminProductRequest,
  AdminSupplier,
  CatalogueHit,
  CategoryId,
  OfferImportResult,
  SellerOffer,
  SellerRequest,
  Supplier,
  SupplierSpace,
  SupplierStatus,
} from "@mamanona/shared";
import { SQL, type Sql } from "../../common/db";
import { lowStockAlerts, mailAndLog, rankOffers, sellerMail } from "../../common/offers";
import { normalizeSearch } from "./catalogue.service";

const SITE = (process.env.PUBLIC_SITE_URL || "https://unkado.com").replace(/\/$/, "");
type Text = { fr: string; ar?: string; en?: string };

/** Mots de recherche (comme la recherche du catalogue) → motifs « like ». */
function patterns(q: string) {
  return normalizeSearch(q).split(" ").filter((w) => w.length > 1).slice(0, 6).map((w) => `%${w.replace(/[%_\\]/g, "")}%`);
}

/**
 * Espace fournisseur, version marketplace : la boutique choisit des produits du catalogue commun (12 000+ fiches)
 * et ne met que son prix et son stock. Un produit introuvable est demandé, puis validé (ou refusé) par l'admin.
 */
@Injectable()
export class FournisseurService {
  constructor(@Inject(SQL) private readonly sql: Sql) {}

  async supplier(userId: string): Promise<Supplier | null> {
    const rows = await this.sql<Supplier>`select shop, city, phone, about, status, commission, low_stock as "lowStock", created_at as "createdAt" from mn_suppliers where user_id = ${userId}`;
    return rows[0] ?? null;
  }

  private async active(userId: string) {
    return (await this.supplier(userId))?.status === "active";
  }

  /** Demande d'ouverture (ou mise à jour des coordonnées). Une boutique refusée repasse en attente. */
  async apply(userId: string, v: { shop: string; city: string; phone: string; about: string }) {
    await this.sql`insert into mn_suppliers (user_id, shop, city, phone, about) values (${userId}, ${v.shop}, ${v.city}, ${v.phone}, ${v.about})
      on conflict (user_id) do update set shop = excluded.shop, city = excluded.city, phone = excluded.phone, about = excluded.about,
        status = case when mn_suppliers.status = 'refused' then 'pending' else mn_suppliers.status end`;
  }

  async space(userId: string): Promise<SupplierSpace> {
    const supplier = await this.supplier(userId);
    if (!supplier) return { supplier, products: [], offers: [], requests: [], orders: [], sales: 0, payout: 0 };
    const [offers, requests, orders] = await Promise.all([this.offers(userId), this.requests(userId), this.orders(userId)]);
    const sales = orders.reduce((s, o) => s + o.amount, 0);
    return { supplier, products: [], offers, requests, orders, sales, payout: Math.round((sales * (100 - supplier.commission)) / 100) };
  }

  /** Ses offres sur les produits du catalogue (validés), avec la concurrence : nombre de vendeurs, meilleur prix des autres. */
  private async offers(userId: string): Promise<SellerOffer[]> {
    const rows = await this.sql<{ product_id: string; name: string; image: string | null; category: CategoryId; price: number; stock: number;
      others: { price: number; stock: number; city: string }[] | null; city: string }>`
      select o.product_id, p.name->>'fr' as name, p.image_url as image, p.category, o.price, o.stock, me.city,
        (select json_agg(json_build_object('price', x.price, 'stock', x.stock, 'city', s.city)) from mn_offers x
          join mn_suppliers s on s.user_id = x.supplier_id and s.status = 'active'
          where x.product_id = o.product_id and x.supplier_id <> o.supplier_id and x.stock > 0) as others
      from mn_offers o join mn_products p on p.id = o.product_id join mn_suppliers me on me.user_id = o.supplier_id
      where o.supplier_id = ${userId} and p.active and p.review is null
      order by o.updated_at desc limit 2000`;
    return rows.map((r) => {
      const others = r.others ?? [];
      const mine = { price: r.price, stock: r.stock, city: r.city, me: true };
      // Sans ville de livraison connue, la meilleure offre est la moins chère ; à égalité, la plus grande quantité.
      const top = rankOffers([mine, ...others.map((o) => ({ ...o, me: false }))])[0];
      return {
        productId: r.product_id, name: r.name, image: r.image, category: r.category, price: r.price, stock: r.stock,
        sellers: 1 + others.length, best: others.length ? Math.min(...others.map((o) => o.price)) : null, winning: !!top?.me,
      };
    });
  }

  /** Produits qu'il a demandés et que l'admin n'a pas encore validés (en attente ou refusés). */
  private async requests(userId: string): Promise<SellerRequest[]> {
    return this.sql<SellerRequest>`
      select p.id, p.name->>'fr' as name, p.image_url as image, p.category, coalesce(o.price, p.price) as price, coalesce(o.stock, 0) as stock,
        p.review, p.review_note as note, p.updated_at as "createdAt"
      from mn_products p left join mn_offers o on o.product_id = p.id and o.supplier_id = ${userId}
      where p.requested_by = ${userId} and p.review is not null order by (p.review = 'pending') desc, p.updated_at desc limit 200`;
  }

  /** Cadeaux payés à préparer : ceux attribués à sa boutique (meilleure offre), et ceux de ses anciens produits. */
  private async orders(userId: string): Promise<SupplierSpace["orders"]> {
    return this.sql<SupplierSpace["orders"][number]>`
      select c.id, p.name->>'fr' as product, p.image_url as image, c.qty, c.amount, d.baby_name as list, d.occasion,
             d.delivery_city as city, d.status, c.paid_at as "paidAt", c.ship_status as ship
      from mn_claims c
      join mn_dossier_items i on i.id = c.item_id
      join mn_products p on p.id = i.product_id
      join mn_dossiers d on d.id = i.dossier_id
      where (c.seller_id = ${userId} or (c.seller_id is null and p.supplier_id = ${userId})) and c.status = 'paid'
      order by (c.ship_status is null) desc, (c.ship_status = 'prepared') desc, c.paid_at desc limit 200`;
  }

  /** Le vendeur marque un de ses cadeaux payés : préparé, envoyé, ou de nouveau à préparer (null). */
  async setShip(userId: string, claimId: string, status: "prepared" | "shipped" | null): Promise<boolean> {
    const rows = await this.sql`update mn_claims c set ship_status = ${status}, ship_at = now()
      from mn_dossier_items i, mn_products p
      where c.id = ${claimId}::uuid and i.id = c.item_id and p.id = i.product_id and c.status = 'paid'
        and (c.seller_id = ${userId} or (c.seller_id is null and p.supplier_id = ${userId})) returning c.id`;
    return rows.length > 0;
  }

  /**
   * Recherche dans le catalogue commun pour un vendeur : 24 produits par page, avec le nombre de vendeurs,
   * le meilleur prix en stock et sa propre offre. « ids » : produits précis (lien « C'est celui-là »).
   */
  async catalogue(userId: string, q: string, page: number, ids: string[] = []): Promise<CatalogueHit[]> {
    const pats = patterns(q);
    if (!pats.length && !ids.length) return [];
    const rows = await this.sql<{ id: string; name: Text; brand: string | null; image_url: string | null; category: CategoryId; price: number;
      sellers: number; best: number | null; my_price: number | null; my_stock: number | null }>`
      select p.id, p.name, p.brand, p.image_url, p.category, p.price,
        (select count(*)::int from mn_offers x join mn_suppliers s on s.user_id = x.supplier_id and s.status = 'active' where x.product_id = p.id) as sellers,
        (select min(x.price) from mn_offers x join mn_suppliers s on s.user_id = x.supplier_id and s.status = 'active' where x.product_id = p.id and x.stock > 0) as best,
        o.price as my_price, o.stock as my_stock
      from mn_products p left join mn_offers o on o.product_id = p.id and o.supplier_id = ${userId}
      where p.active and p.shop is not null and p.review is null
        and (${ids.length > 0} and p.id = any(${ids}::text[]) or ${pats.length > 0} and p.search like all (${pats}::text[]))
      order by (p.id = any(${ids}::text[])) desc, (o.price is not null) desc, (cardinality(p.gallery) > 0) desc, p.price, p.id
      limit 24 offset ${Math.max(0, Math.min(page, 100)) * 24}`;
    return rows.map((r) => ({
      id: r.id, name: r.name.fr, brand: r.brand, image: r.image_url, category: r.category, sellers: r.sellers, best: r.best,
      mine: r.my_price === null ? null : { price: r.my_price, stock: r.my_stock ?? 0 },
    }));
  }

  /** « Je le vends » : son prix et son stock sur un produit du catalogue (ou sur sa propre demande en attente). */
  async setOffer(userId: string, productId: string, price: number, stock: number): Promise<boolean> {
    if (!(await this.active(userId))) return false;
    const ok = await this.sql`select 1 from mn_products where id = ${productId}
      and ((active and shop is not null and review is null) or requested_by = ${userId} or supplier_id = ${userId})`;
    if (!ok.length) return false;
    await this.sql`insert into mn_offers (supplier_id, product_id, price, stock) values (${userId}, ${productId}, ${price}, ${stock})
      on conflict (supplier_id, product_id) do update set price = excluded.price, stock = excluded.stock, updated_at = now()`;
    await lowStockAlerts(this.sql, [userId]);
    return true;
  }

  async removeOffer(userId: string, productId: string): Promise<boolean> {
    const rows = await this.sql`delete from mn_offers where supplier_id = ${userId} and product_id = ${productId} returning 1`;
    return rows.length > 0;
  }

  async setLowStock(userId: string, lowStock: number): Promise<boolean> {
    const rows = await this.sql`update mn_suppliers set low_stock = ${lowStock} where user_id = ${userId} returning 1`;
    if (rows.length) await lowStockAlerts(this.sql, [userId]);
    return rows.length > 0;
  }

  /**
   * Produit introuvable dans le catalogue : le vendeur le demande (nom, sujet, prix, stock, photos ensuite).
   * Il reste caché, « en attente », jusqu'à la réponse de l'admin ; son offre est déjà prête.
   */
  async addProduct(userId: string, v: { category: string; name: string; price: number; stock: number }): Promise<string | null> {
    const s = await this.supplier(userId);
    if (s?.status !== "active") return null;
    const id = `f-${randomBytes(5).toString("hex")}`;
    const name = JSON.stringify({ fr: v.name, en: v.name, ar: v.name });
    await this.sql`insert into mn_products (id, category, emoji, name, price, stock, active, requested_by, shop, review, search, sort)
      values (${id}, ${v.category}, '🎁', ${name}::jsonb, ${v.price}, null, false, ${userId}, ${s.shop}, 'pending', ${normalizeSearch(`${v.name} ${s.shop}`)}, 10000)`;
    await this.sql`insert into mn_offers (supplier_id, product_id, price, stock) values (${userId}, ${id}, ${v.price}, ${v.stock})`;
    return id;
  }

  /** Ses produits : ses anciens produits, ou ses demandes pas encore validées (pour les photos). Seulement si la boutique est validée. */
  async owns(userId: string, productId: string): Promise<boolean> {
    return (await this.sql`select 1 from mn_products p join mn_suppliers s on s.user_id = ${userId}
      where p.id = ${productId} and (p.supplier_id = ${userId} or (p.requested_by = ${userId} and p.review is not null)) and s.status = 'active'`).length > 0;
  }

  /** Ancienne route « stock » : met aussi à jour son offre. */
  async setStock(userId: string, productId: string, stock: number) {
    await this.sql`update mn_products set stock = ${stock}, updated_at = now() where id = ${productId} and supplier_id = ${userId}`;
    await this.sql`update mn_offers set stock = ${stock}, updated_at = now() where product_id = ${productId} and supplier_id = ${userId}`;
    await lowStockAlerts(this.sql, [userId]);
  }

  /**
   * Import Excel du stock (lu dans le navigateur) : chaque ligne trouve son produit par la référence unkado,
   * sinon par le nom exact. Sans prix sur la ligne, on garde son prix actuel (ou le prix conseillé pour une nouvelle offre).
   */
  async importOffers(userId: string, rows: { line: number; ref: string; name: string; price: number | null; stock: number }[]): Promise<OfferImportResult | null> {
    if (!(await this.active(userId))) return null;
    const refs = [...new Set(rows.map((r) => r.ref.toLowerCase()).filter(Boolean))];
    const names = [...new Set(rows.filter((r) => !r.ref && r.name).map((r) => normalizeSearch(r.name)))];
    const nameSet = new Set(names);
    const found = refs.length ? await this.sql<{ id: string; price: number; mine: number | null }>`
      select p.id, p.price, o.price as mine from mn_products p left join mn_offers o on o.product_id = p.id and o.supplier_id = ${userId}
      where lower(p.id) = any(${refs}::text[]) and ((p.active and p.shop is not null and p.review is null) or p.requested_by = ${userId} or p.supplier_id = ${userId})` : [];
    // Nom exact (sans accents ni ponctuation) : on cherche les fiches qui commencent par ce nom, puis on compare le nom seul.
    const cands = names.length ? await this.sql<{ id: string; name: Text; price: number; mine: number | null }>`
      select p.id, p.name, p.price, o.price as mine from mn_products p left join mn_offers o on o.product_id = p.id and o.supplier_id = ${userId}
      where p.active and p.shop is not null and p.review is null and p.search like any (${names.map((n) => `${n.replace(/[%_\\]/g, "")}%`)}::text[])
      order by (o.price is not null) desc, p.id limit 20000` : [];
    const byName = cands.map((c) => ({ ...c, key: normalizeSearch(c.name.fr) })).filter((c) => nameSet.has(c.key));
    const idMap = new Map(found.map((f) => [f.id.toLowerCase(), f]));
    const nameMap = new Map<string, (typeof byName)[number]>();
    for (const f of byName) if (!nameMap.has(f.key)) nameMap.set(f.key, f);
    const result: OfferImportResult = { updated: 0, unknown: [] };
    const ok: { product_id: string; price: number; stock: number }[] = [];
    for (const r of rows) {
      const hit = r.ref ? idMap.get(r.ref.toLowerCase()) : nameMap.get(normalizeSearch(r.name));
      const label = (r.ref || r.name).slice(0, 80);
      if (!hit) { result.unknown.push({ line: r.line, label, reason: "notfound" }); continue; }
      const price = r.price ?? hit.mine;
      if (!price || price < 1) { result.unknown.push({ line: r.line, label, reason: "price" }); continue; }
      ok.push({ product_id: hit.id, price, stock: r.stock });
    }
    // Une même référence deux fois : la dernière ligne gagne.
    const last = [...new Map(ok.map((o) => [o.product_id, o])).values()];
    if (last.length) {
      await this.sql.query(
        `insert into mn_offers (supplier_id, product_id, price, stock)
         select $1::uuid, product_id, price, stock from jsonb_to_recordset($2::jsonb) as x(product_id text, price int, stock int)
         on conflict (supplier_id, product_id) do update set price = excluded.price, stock = excluded.stock, updated_at = now()`,
        [userId, JSON.stringify(last)],
      );
      await lowStockAlerts(this.sql, [userId]);
    }
    result.updated = last.length;
    return result;
  }

  /** Produits validés des anciennes boutiques (un produit par boutique), à proposer en plus dans le quiz pour ces sujets. */
  async forTopics(topics: CategoryId[]) {
    return this.sql<{ id: string; category: CategoryId; emoji: string; name: { fr: string; en: string; ar: string }; price: number; image_url: string | null }>`
      select p.id, p.category, p.emoji, p.name, p.price, p.image_url from mn_products p
      where p.supplier_id is not null and p.active and p.category = any(${topics})
        and exists (select 1 from mn_suppliers s where s.user_id = p.supplier_id and s.status = 'active')
      order by p.sort, p.updated_at desc limit 40`;
  }

  /** Produits du catalogue qui ressemblent à un nom (« Est-ce celui-là ? »), pour le vendeur et pour l'admin. */
  async similar(name: string, limit = 4, except?: string) {
    // Les 3 mots les plus longs du nom : assez précis pour trouver un doublon, assez larges pour une autre façon de l'écrire.
    const words = normalizeSearch(name).split(" ").filter((w) => w.length > 2).sort((a, b) => b.length - a.length).slice(0, 3);
    if (!words.length) return [];
    const pats = words.map((w) => `%${w.replace(/[%_\\]/g, "")}%`);
    const rows = await this.sql<{ id: string; name: Text; image_url: string | null; price: number; hits: number }>`
      select p.id, p.name, p.image_url, p.price,
        (select count(*)::int from unnest(${pats}::text[]) w where p.search like w) as hits
      from mn_products p where p.active and p.shop is not null and p.review is null and p.id <> ${except ?? ""}
        and p.search like any (${pats}::text[])
      order by hits desc, (cardinality(p.gallery) > 0) desc, p.price limit 200`;
    // Au moins 2 mots en commun (ou le seul mot du nom).
    return rows.filter((r) => r.hits >= Math.min(2, words.length)).slice(0, limit).map((r) => ({ id: r.id, name: r.name.fr, image: r.image_url, price: r.price }));
  }

  // ——— Admin ———

  async all(): Promise<AdminSupplier[]> {
    return this.sql<AdminSupplier>`
      select s.user_id as "userId", u.name, u.email, s.shop, s.city, s.phone, s.about, s.status, s.commission, s.low_stock as "lowStock", s.created_at as "createdAt",
        (select count(*)::int from mn_offers o where o.supplier_id = s.user_id) as products,
        (select coalesce(sum(c.amount), 0)::int from mn_claims c join mn_dossier_items i on i.id = c.item_id join mn_products p on p.id = i.product_id
          where (c.seller_id = s.user_id or (c.seller_id is null and p.supplier_id = s.user_id)) and c.status = 'paid') as sales,
        (select coalesce(sum(amount), 0)::int from mn_payouts y where y.user_id = s.user_id and y.kind = 'supplier') as "paidOut",
        (select coalesce(jsonb_agg(o order by (o.ship is null) desc, (o.ship = 'prepared') desc, o."paidAt" desc), '[]'::jsonb) from (
          select c.id, p.name->>'fr' as product, c.qty, c.amount, d.baby_name as list, d.code, d.delivery_city as city, c.ship_status as ship, c.paid_at as "paidAt"
          from mn_claims c join mn_dossier_items i on i.id = c.item_id join mn_products p on p.id = i.product_id join mn_dossiers d on d.id = i.dossier_id
          where (c.seller_id = s.user_id or (c.seller_id is null and p.supplier_id = s.user_id)) and c.status = 'paid'
          order by c.paid_at desc limit 50) o) as orders
      from mn_suppliers s join mn_users u on u.id = s.user_id order by (s.status = 'pending') desc, s.created_at desc`;
  }

  async setStatus(userId: string, status: SupplierStatus, commission?: number) {
    const rows = await this.sql`update mn_suppliers set status = ${status}, commission = coalesce(${commission ?? null}::int, commission) where user_id = ${userId} returning 1`;
    return rows.length > 0;
  }

  /** Admin : produits demandés par les vendeurs, en attente, avec les doublons possibles du catalogue. */
  async pendingRequests(): Promise<AdminProductRequest[]> {
    const rows = await this.sql<Omit<AdminProductRequest, "similar">>`
      select p.id, p.name->>'fr' as name, p.category, coalesce(o.price, p.price) as price, coalesce(o.stock, 0) as stock, p.image_url as image,
        s.shop, u.name as seller, u.email, p.updated_at as "createdAt"
      from mn_products p join mn_users u on u.id = p.requested_by left join mn_suppliers s on s.user_id = p.requested_by
      left join mn_offers o on o.product_id = p.id and o.supplier_id = p.requested_by
      where p.review = 'pending' order by p.updated_at limit 100`;
    return Promise.all(rows.map(async (r) => ({ ...r, shop: r.shop ?? "", similar: await this.similar(r.name, 3, r.id) })));
  }

  /**
   * Admin : valider (avec corrections) ou refuser un produit demandé. Validé, il entre dans le catalogue commun
   * (recherche, quiz, autres vendeurs) et l'offre du vendeur s'ouvre. Le vendeur est prévenu par e-mail.
   */
  async review(id: string, v: { decision: "accept" | "refuse"; name?: string; category?: string; price?: number; note: string }): Promise<boolean> {
    const p = (await this.sql<{ requested_by: string | null; name: string; shop: string | null; email: string | null }>`
      select p.requested_by, p.name->>'fr' as name, p.shop, u.email from mn_products p left join mn_users u on u.id = p.requested_by
      where p.id = ${id} and p.review = 'pending'`)[0];
    if (!p) return false;
    const name = v.name || p.name;
    if (v.decision === "accept") {
      const shop = p.shop || "unkado";
      await this.sql`update mn_products set name = ${JSON.stringify({ fr: name, en: name, ar: name })}::jsonb,
        category = coalesce(${v.category ?? null}, category), price = coalesce(${v.price ?? null}::int, price),
        active = true, review = null, review_note = null, shop = ${shop}, supplier_id = null,
        search = ${normalizeSearch(`${name} ${shop}`)}, updated_at = now() where id = ${id}`;
    } else {
      await this.sql`update mn_products set review = 'refused', review_note = ${v.note || null}, updated_at = now() where id = ${id}`;
    }
    if (p.email && p.requested_by) {
      const mail = v.decision === "accept"
        ? sellerMail(p.email, `Produit validé : ${name}`, "Ton produit est en ligne", [`« ${name} » est maintenant dans le catalogue unkado.`, "Ton prix et ton stock sont déjà enregistrés. Tu peux les changer quand tu veux."], "Voir mes offres", `${SITE}/fr/fournisseur#mes-offres`)
        : sellerMail(p.email, `Produit non retenu : ${p.name}`, "Ton produit n'a pas été retenu", [`« ${p.name} » n'a pas été ajouté au catalogue.`, ...(v.note ? [`Raison : ${v.note}`] : []), "Tu peux chercher s'il existe déjà sous un autre nom, ou en demander un autre."], "Mon espace vendeur", `${SITE}/fr/fournisseur`);
      await mailAndLog(this.sql, "product", p.requested_by, mail);
    }
    return true;
  }
}
