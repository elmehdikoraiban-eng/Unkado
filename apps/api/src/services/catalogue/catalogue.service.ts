import { Inject, Injectable } from "@nestjs/common";
import {
  buildList,
  completeAnswers,
  ITEMS,
  MODEL_QUERIES,
  modelRegex,
  SALES,
  SETTING_KEYS,
  type Answers,
  type CategoryId,
  type PreviewProduct,
  type Product,
  type Settings,
  type ShopProduct,
  type Text,
} from "@mamanona/shared";
import { SQL, type Sql } from "../../common/db";
import { type Candidate, pickModel, qtyFor } from "./pickModels";

/** Recalcule les vrais modèles de chaque idée du quiz (table mn_idea_models), à chaque déploiement. */
export async function refreshIdeaModels(sql: Sql): Promise<number> {
  await sql`delete from mn_idea_models`;
  for (const id of Object.keys(MODEL_QUERIES)) {
    const re = modelRegex(id);
    if (!re) continue;
    await sql`insert into mn_idea_models (idea, product_id, rank)
      select ${id}, id, row_number() over (order by (search like ${`${MODEL_QUERIES[id].split(/[|!]/)[0].trim()}%`}) desc, (cardinality(gallery) > 0) desc, price, id)
      from mn_products where shop is not null and price > 0 and search ~ ${re.match} and (${re.exclude ?? ""} = '' or search !~ ${re.exclude ?? ""})`;
  }
  return (await sql<{ n: number }>`select count(*)::int as n from mn_idea_models`)[0]?.n ?? 0;
}

/**
 * Une seule fois (2026-11-21) : les idées du quiz qui avaient une photo ajoutée au hasard dans l'admin prennent la photo
 * de leur premier vrai modèle en boutique (ou l'émoji s'il n'y en a pas). Les photos envoyées restent en base, juste plus utilisées.
 */
export async function photosFromModels(sql: Sql): Promise<number> {
  let n = 0;
  for (const id of Object.keys(MODEL_QUERIES)) {
    const re = modelRegex(id);
    if (!re) continue;
    const rows = await sql<{ image_url: string | null }>`select image_url from mn_products where id = ${id} and shop is null and image_url like '/api/catalogue/photo/%'`;
    if (!rows[0]) continue;
    const top = (await sql<{ image_url: string }>`select image_url from mn_products
      where shop is not null and active and price > 0 and image_url is not null and search ~ ${re.match} and (${re.exclude ?? ""} = '' or search !~ ${re.exclude ?? ""})
      order by (search like ${`${MODEL_QUERIES[id].split(/[|!]/)[0].trim()}%`}) desc, (cardinality(gallery) > 0) desc, price, id limit 1`)[0];
    await sql`update mn_products set image_url = ${top?.image_url ?? null}, gallery = '{}', updated_at = now() where id = ${id} and shop is null`;
    n++;
  }
  return n;
}

/** À chaque déploiement : une idée sans photo prend celle de son premier vrai modèle (sinon elle reste en émoji). */
export async function fillIdeaPhotos(sql: Sql): Promise<number> {
  const rows = await sql`update mn_products p set image_url = t.image_url, updated_at = now()
    from (select distinct on (m.idea) m.idea, s.image_url from mn_idea_models m join mn_products s on s.id = m.product_id
          where s.image_url is not null order by m.idea, m.rank) t
    where p.id = t.idea and p.shop is null and (p.image_url is null or p.image_url = '') returning p.id`;
  return rows.length;
}

/** Catalogue vendu (produits, photos) et réglages du site. Seul service qui écrit dans mn_products, mn_product_photos et mn_settings. */

/** Ajoute au catalogue vendu les articles qui n'y sont pas encore, sans toucher à ceux modifiés dans l'admin.
 *  Seule exception : un produit encore sans photo, ou avec l'ancienne image par défaut, reçoit la photo du catalogue. */
export async function seedProducts(sql: Sql) {
  const rows = ITEMS.filter((i) => i.price[1] > 0).map((it, i) => ({
    id: it.id, category: it.category, emoji: it.emoji, name: it.name, why: it.why, price: it.price[1], sort: i, image_url: it.image ?? null,
  }));
  await sql.query(
    `insert into mn_products (id, category, emoji, name, why, price, sort, image_url)
     select id, category, emoji, name, why, price, sort, image_url
     from jsonb_to_recordset($1::jsonb) as x(id text, category text, emoji text, name jsonb, why jsonb, price int, sort int, image_url text)
     on conflict (id) do update set image_url = excluded.image_url
       where excluded.image_url is not null
         and (mn_products.image_url is null or mn_products.image_url = '/produits/' || mn_products.id || '.webp')`,
    [JSON.stringify(rows)],
  );
  // Textes arabes du catalogue passés de la darija à l'arabe classique (2026-11-21) : on remet à jour la seule partie « ar ».
  await sql.query(
    `update mn_products p set name = jsonb_set(p.name, '{ar}', x.name->'ar'), why = jsonb_set(p.why, '{ar}', coalesce(x.why->'ar', p.why->'ar', '""'))
     from jsonb_to_recordset($1::jsonb) as x(id text, name jsonb, why jsonb)
     where p.id = x.id and x.name ? 'ar' and (p.name->>'ar' is distinct from x.name->>'ar' or p.why->>'ar' is distinct from x.why->>'ar')`,
    [JSON.stringify(rows)],
  );
}

/** Texte de recherche : minuscules, sans accents ni ponctuation. Le même calcul sert à l'import et à la recherche. */
export const normalizeSearch = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9\u0600-\u06ff]+/g, " ").trim();

/** Une ligne de apps/api/data/boutiques.json (produit des boutiques marocaines, préparé par scripts/import-boutiques). */
export type ShopImportRow = { id: string; category: string; name: string; brand: string | null; shop: string; url: string; price: number; image: string; gallery?: string[]; offers: { shop: string; price: number; url: string }[];
  /** Photo principale sur fond blanc (mesurée par scripts/clean-catalogue.mjs). */
  white?: boolean;
  /** Ids des doublons fusionnés dans cette fiche : les listes et offres qui les utilisent passent sur celle-ci. */
  aliases?: string[] };

/**
 * Met le catalogue des boutiques à jour depuis le fichier d'import : ajoute ou met à jour chaque produit,
 * et désactive ceux qui ne sont plus dans le fichier (ils restent dans les listes qui les ont déjà).
 */
export async function seedShopProducts(sql: Sql, rows: ShopImportRow[]) {
  for (let i = 0; i < rows.length; i += 1000) {
    const chunk = rows.slice(i, i + 1000).map((r) => ({
      id: r.id, category: r.category, name: { fr: r.name, ar: r.name, en: r.name }, price: r.price, image_url: r.image, gallery: r.gallery ?? [],
      brand: r.brand, shop: r.shop, source_url: r.url, offers: r.offers, search: normalizeSearch(`${r.name} ${r.brand ?? ""}`), photo_white: r.white ?? null,
    }));
    await sql.query(
      `insert into mn_products (id, category, emoji, name, why, price, sort, image_url, gallery, brand, shop, source_url, offers, search, photo_white, active)
       select id, category, '🎁', name, '{}'::jsonb, price, 10000, image_url, array(select jsonb_array_elements_text(gallery)), brand, shop, source_url, offers, search, photo_white, true
       from jsonb_to_recordset($1::jsonb) as x(id text, category text, name jsonb, price int, image_url text, gallery jsonb, brand text, shop text, source_url text, offers jsonb, search text, photo_white boolean)
       on conflict (id) do update set category = case when mn_products.admin_locked then mn_products.category else excluded.category end, name = excluded.name, price = excluded.price, image_url = excluded.image_url, gallery = excluded.gallery,
         brand = excluded.brand, shop = excluded.shop, source_url = excluded.source_url, offers = excluded.offers, search = excluded.search, photo_white = excluded.photo_white,
         active = mn_products.active or not mn_products.admin_locked, updated_at = now()
       where mn_products.shop is not null`,
      [JSON.stringify(chunk)],
    );
  }
  if (rows.length) await sql.query(`update mn_products set active = false where shop is not null and requested_by is null and active and not (id = any($1::text[]))`, [rows.map((r) => r.id)]);
  const pairs = rows.flatMap((r) => (r.aliases ?? []).map((old) => ({ old, id: r.id })));
  // Une fusion faite dans l'Admin gagne : si la fiche gardée par le fichier a été fusionnée ailleurs, on suit le choix de l'admin.
  if (pairs.length) await sql.query(`insert into mn_product_alias (old_id, new_id)
    select x.old, coalesce(a.new_id, x.id) from jsonb_to_recordset($1::jsonb) as x(old text, id text) left join mn_product_alias a on a.old_id = x.id
    where x.old <> coalesce(a.new_id, x.id)
    on conflict (old_id) do nothing`, [JSON.stringify(pairs)]);
  await followAliases(sql);
}

/** Une fiche d'un groupe de doublons, dans l'Admin. */
export type DupItem = { id: string; name: string; brand: string | null; shop: string; price: number; image: string | null; url: string | null; category: string; white: boolean; photos: number; lists: number; sellers: number };

/** Doublons probables (data/doublons.json, préparé par scripts/clean-catalogue.mjs) : rechargés à chaque déploiement pour l'Admin. */
export async function seedDupGroups(sql: Sql, groups: string[][]) {
  await sql`delete from mn_dup_groups`;
  if (groups.length) await sql.query(`insert into mn_dup_groups (ids) select array(select jsonb_array_elements_text(g)) from jsonb_array_elements($1::jsonb) g`, [JSON.stringify(groups)]);
}

/**
 * Doublons fusionnés : les listes, offres et modèles d'idées qui utilisent une ancienne fiche passent sur la fiche gardée.
 * Si la liste (ou le vendeur) a déjà la fiche gardée, on laisse l'ancienne ligne telle quelle (rien n'est perdu).
 */
export async function followAliases(sql: Sql): Promise<number> {
  // Chaînes (a → b, puis b → c) : on va directement à la dernière fiche.
  for (let i = 0; i < 5; i++) {
    const r = await sql.query(`update mn_product_alias a set new_id = b.new_id from mn_product_alias b where a.new_id = b.old_id and a.new_id <> b.new_id returning a.old_id`);
    if (!(r as unknown[]).length) break;
  }
  await sql.query(`delete from mn_product_alias where old_id = new_id`);
  await sql.query(`update mn_products p set active = false from mn_product_alias a where p.id = a.old_id and p.active and p.requested_by is null`);
  const items = await sql.query(`update mn_dossier_items d set product_id = a.new_id from mn_product_alias a, mn_products p
    where d.product_id = a.old_id and p.id = a.new_id
      and not exists (select 1 from mn_dossier_items x where x.dossier_id = d.dossier_id and x.product_id = a.new_id) returning d.id`);
  await sql.query(`update mn_offers o set product_id = a.new_id from mn_product_alias a, mn_products p
    where o.product_id = a.old_id and p.id = a.new_id
      and not exists (select 1 from mn_offers x where x.supplier_id = o.supplier_id and x.product_id = a.new_id)`);
  await sql.query(`update mn_idea_models m set product_id = a.new_id from mn_product_alias a
    where m.product_id = a.old_id and not exists (select 1 from mn_idea_models x where x.idea = m.idea and x.product_id = a.new_id)`);
  await sql.query(`delete from mn_idea_models m using mn_product_alias a where m.product_id = a.old_id`);
  // La fiche gardée reste visible, même si le fichier l'avait fusionnée ailleurs (sauf si l'admin l'a cachée).
  await sql.query(`update mn_products p set active = true from mn_product_alias a
    where p.id = a.new_id and not p.active and not p.admin_locked and p.shop is not null and p.review is null`);
  return (items as unknown[]).length;
}

const slug = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50);

export type ProductEdit = {
  id?: string;
  category?: string;
  emoji?: string;
  name: { fr: string; ar?: string; en?: string };
  price?: number | null;
  stock?: number | null;
  /** Promo : undefined = on garde l'ancienne, null = plus de promo. Date au format AAAA-MM-JJ (fin de journée, heure du Maroc). */
  promoPrice?: number | null;
  promoUntil?: string | null;
  active: boolean;
  imageUrl?: string;
};

@Injectable()
export class CatalogueService {
  constructor(@Inject(SQL) private readonly sql: Sql) {}

  /** Vrais produits pour les idées d'une liste créée sans choix (voir pickModels.ts) ; une idée sans modèle reste l'idée. */
  async modelsFor(ideas: { id: string; qty: number }[], answers: Partial<Answers>): Promise<{ id: string; qty: number }[]> {
    if (!ideas.length) return [];
    const rows = await this.sql<Candidate & { idea: string }>`select m.idea, p.id, p.price, p.shop, coalesce(p.search, '') as search, coalesce(p.name->>'fr', '') as title, cardinality(p.gallery) as photos
      from mn_idea_models m join mn_products p on p.id = m.product_id
      where m.idea = any(${ideas.map((i) => i.id)}) and p.active and p.price > 0`;
    const taken: Candidate[] = [];
    return ideas.map((i) => {
      const m = pickModel(i.id, rows.filter((r) => r.idea === i.id), answers, taken);
      if (!m) return { id: i.id, qty: i.qty };
      taken.push(m);
      return { id: m.id, qty: qtyFor(i.qty, m) };
    });
  }

  /** Produits proposés pour ces sujets, avec les prix et photos du catalogue vendu, pour que la maman choisisse. */
  async preview(topics: CategoryId[], answers: Partial<Answers>): Promise<PreviewProduct[]> {
    const full = completeAnswers(answers, topics);
    const lines = buildList(full, "confort").lines.filter((l) => topics.includes(l.category));
    const ids = lines.map((l) => l.id);
    type Row = { id: string; emoji: string; name: Text; price: number; image_url: string | null; available: boolean };
    const rows = ids.length ? await this.sql<Row>`select id, emoji, name, price, image_url, (${!SALES} or (stock is not null and stock > 0)) as available from mn_products where active and id = any(${ids})` : [];
    const byId = new Map(rows.map((r) => [r.id, r]));
    // « Un cadeau coûte au plus… » : les plus chers restent proposés, mais pas cochés d'avance.
    const max = { small: 500, mid: 1500, any: Infinity }[full.gift];
    const suggested = lines.flatMap((l) => {
      const p = byId.get(l.id);
      // Déjà des enfants : le lit, la poussette… sont proposés mais pas cochés d'avance. Sans stock non plus (« Bientôt disponible »).
      return p ? [{ id: l.id, category: l.category, emoji: p.emoji, name: p.name, price: p.price, qty: l.qty, image: p.image_url, must: l.priority === "must" && l.fits && !l.maybeOwned && p.available, available: p.available,
        pre: l.pre && p.available && p.price * l.qty <= max }] : [];
    });
    // Produits des boutiques partenaires validés par l'admin : proposés en plus, jamais cochés d'avance.
    const shops = await this.sql<Row & { category: CategoryId }>`select p.id, p.category, p.emoji, p.name, p.price, p.image_url, (${!SALES} or (p.stock is not null and p.stock > 0)) as available from mn_products p
      where p.supplier_id is not null and p.active and p.category = any(${topics})
        and exists (select 1 from mn_suppliers s where s.user_id = p.supplier_id and s.status = 'active')
      order by p.sort, p.updated_at desc limit 40`;
    // Vrais modèles des boutiques de chaque idée, préparés au déploiement (mn_idea_models) : deux lectures rapides.
    const ideaIds = suggested.map((p) => p.id);
    const counts = await this.sql<{ id: string; n: number }>`select m.idea as id, count(*)::int as n from mn_idea_models m
      join mn_products p on p.id = m.product_id and p.active where m.idea = any(${ideaIds}) group by m.idea`;
    const models = new Map(counts.map((c) => [c.id, c.n]));
    type Sample = { idea: string; id: string; category: string; emoji: string; name: Text; price: number; image_url: string | null; gallery: string[] | null; brand: string | null; shop: string | null };
    const samples = await this.sql<Sample>`select x.idea, p.id, p.category, p.emoji, p.name, p.price, p.image_url, p.gallery, p.brand, p.shop
      from (select m.idea, m.product_id, row_number() over (partition by m.idea order by m.rank) as k from mn_idea_models m
            join mn_products p on p.id = m.product_id and p.active where m.idea = any(${ideaIds})) x
      join mn_products p on p.id = x.product_id where x.k <= 12 order by x.idea, x.k`;
    for (const p of suggested as PreviewProduct[]) {
      p.models = models.get(p.id) ?? 0;
      p.samples = samples.filter((r) => r.idea === p.id).map((r) => ({
        id: r.id, category: r.category, emoji: r.emoji, name: r.name, why: {}, price: r.price, oldPrice: null, promoUntil: null,
        image: r.image_url, gallery: r.gallery ?? [], available: true, must: false, brand: r.brand, shop: r.shop,
      }));
    }
    return [...suggested, ...shops.map((p) => ({ id: p.id, category: p.category, emoji: p.emoji, name: p.name, price: p.price, qty: 1, image: p.image_url, must: false, available: p.available, pre: false }))];
  }

  /**
   * Boutique « Acheter pour moi » : les produits en vente, avec leur vrai prix. « available » : le stock est validé
   * dans l'admin et il en reste ; sinon le produit est montré « Bientôt disponible ».
   */
  async shop(): Promise<ShopProduct[]> {
    const must = new Set(ITEMS.filter((i) => i.priority === "must").map((i) => i.id));
    const rows = await this.sql<{ id: string; category: string; emoji: string; name: Text; why: Partial<Text>; price: number; base: number; promo_until: string | null;
      image_url: string | null; gallery: string[] | null; available: boolean }>`
      select p.id, p.category, p.emoji, p.name, p.why, mn_price(p) as price, p.price as base, p.promo_until, p.image_url, p.gallery,
        (${!SALES} or (p.stock is not null and p.stock > 0)) as available from mn_products p
      where p.active and p.price > 0 and p.shop is null
        and (p.supplier_id is null or exists (select 1 from mn_suppliers s where s.user_id = p.supplier_id and s.status = 'active'))
      order by p.sort, p.id`;
    return rows.map((r) => {
      const promo = r.price < r.base;
      return {
        id: r.id, category: r.category, emoji: r.emoji, name: r.name, why: r.why ?? {}, price: r.price, oldPrice: promo ? r.base : null,
        promoUntil: promo && r.promo_until ? new Date(r.promo_until).toISOString() : null,
        image: r.image_url, gallery: r.gallery ?? [], available: r.available, must: must.has(r.id),
      };
    });
  }

  async list(): Promise<Product[]> {
    return this.sql<Product>`select id, category, emoji, name, why, price, stock, active, image_url, sort, promo_price,
      to_char(promo_until at time zone 'Africa/Casablanca', 'YYYY-MM-DD') as promo_until from mn_products where shop is null order by sort, id`;
  }

  /**
   * Recherche dans le catalogue des boutiques marocaines (des milliers de produits) : par mots (nom, marque, boutique)
   * et/ou par sujet. Chaque mot doit se trouver dans le texte de recherche (sans accents). 48 résultats par page.
   */
  async search(q: string, category: string | null, page: number, type: string | null = null): Promise<ShopProduct[]> {
    const words = normalizeSearch(q).split(" ").filter((w) => w.length > 1).slice(0, 6);
    // « type » : une idée du quiz (siege-auto…) → tous ses vrais modèles dans les boutiques.
    if (type) {
      const rows = await this.sql<{ id: string; category: string; emoji: string; name: Text; price: number; image_url: string | null; gallery: string[] | null; brand: string | null; shop: string | null; source_url: string | null }>`
        select p.id, p.category, p.emoji, p.name, p.price, p.image_url, p.gallery, p.brand, p.shop, p.source_url from mn_idea_models m
        join mn_products p on p.id = m.product_id and p.active where m.idea = ${type} order by m.rank
        limit 48 offset ${Math.max(0, Math.min(page, 50)) * 48}`;
      return rows.map((r) => ({
        id: r.id, category: r.category, emoji: r.emoji, name: r.name, why: {}, price: r.price, oldPrice: null, promoUntil: null,
        image: r.image_url, gallery: r.gallery ?? [], available: true, must: false, brand: r.brand, shop: r.shop, url: r.source_url,
      }));
    }
    if (!words.length && !category) return [];
    // Sujet : ses produits, et d'abord les modèles de ses idées (valise, Sbou3… n'ont pas de produits rangés chez eux).
    const patterns = words.map((w) => `%${w.replace(/[%_\\]/g, "")}%`);
    const rows = await this.sql<{ id: string; category: string; emoji: string; name: Text; price: number; image_url: string | null; gallery: string[] | null; brand: string | null; shop: string | null; source_url: string | null }>`
      with t as (select m.product_id, min(m.rank) as rank from mn_idea_models m join mn_products i on i.id = m.idea
        where i.category = ${category} group by m.product_id)
      select p.id, p.category, p.emoji, p.name, p.price, p.image_url, p.gallery, p.brand, p.shop, p.source_url from mn_products p
      left join t on t.product_id = p.id
      where shop is not null and active and price > 0
        and (${category}::text is null or p.category = ${category} or t.rank is not null)
        and search like all (${patterns}::text[])
      order by t.rank nulls last, (search like ${words[0] ? `${words[0]}%` : "%"}) desc, (cardinality(p.gallery) > 0) desc, p.price, p.id
      limit 48 offset ${Math.max(0, Math.min(page, 50)) * 48}`;
    return rows.map((r) => ({
      id: r.id, category: r.category, emoji: r.emoji, name: r.name, why: {}, price: r.price, oldPrice: null, promoUntil: null,
      image: r.image_url, gallery: r.gallery ?? [], available: true, must: false, brand: r.brand, shop: r.shop, url: r.source_url,
    }));
  }

  /** Admin : produits des boutiques marocaines (aussi masqués), recherche, sujet, boutique et état, 60 par page. */
  async adminShopProducts(o: { q: string; category: string | null; shop: string | null; state: "" | "visible" | "hidden"; photos?: boolean; page: number }) {
    const words = normalizeSearch(o.q).split(" ").filter((w) => w.length > 1).slice(0, 6);
    const patterns = words.map((w) => `%${w.replace(/[%_\\]/g, "")}%`);
    const where = `shop is not null and review is null and search like all ($1::text[]) and ($2::text is null or category = $2)
      and ($3::text is null or shop = $3) and ($4 = '' or active = ($4 = 'visible')) and (not $5::boolean or photo_white is false)`;
    const params = [patterns, o.category, o.shop, o.state, !!o.photos];
    const [count, items, shops, photos, doublons] = await Promise.all([
      this.sql.query<{ n: number }>(`select count(*)::int as n from mn_products where ${where}`, params),
      this.sql.query<{ id: string; category: string; name: Text; brand: string | null; shop: string; price: number; image_url: string | null; source_url: string | null; active: boolean }>(
        `select id, category, name, brand, shop, price, image_url, source_url, active from mn_products where ${where}
         order by shop, name->>'fr', id limit 60 offset $6`, [...params, Math.max(0, Math.min(o.page, 500)) * 60]),
      this.sql<{ shop: string; n: number }>`select shop, count(*)::int as n from mn_products where shop is not null and review is null group by shop order by shop`,
      this.sql<{ n: number }>`select count(*)::int as n from mn_products where shop is not null and review is null and active and photo_white is false`,
      this.dupCount(),
    ]);
    return { total: count[0]?.n ?? 0, items, shops, counts: { photos: photos[0]?.n ?? 0, doublons } };
  }

  /** Groupes de doublons probables encore à voir : au moins deux fiches visibles, pas marqués « Pas des doublons ». */
  private openDupGroups() {
    return this.sql<{ id: number; key: string; ids: string[] }>`select g.id, array_to_string(array(select unnest(g.ids) order by 1), ' ') as key, array(select p.id from mn_products p where p.id = any(g.ids) and p.active order by p.id) as ids from mn_dup_groups g
      where not exists (select 1 from mn_dup_ignored i where i.key = array_to_string(array(select unnest(g.ids) order by 1), ' '))
        and (select count(*) from mn_products p where p.id = any(g.ids) and p.active) >= 2
      order by g.id`;
  }

  async dupCount(): Promise<number> {
    return (await this.openDupGroups()).length;
  }

  /** Admin → Doublons à vérifier : 20 groupes par page, chaque fiche avec ce qui aide à choisir celle à garder. */
  async dupGroups(page: number) {
    const all = await this.openDupGroups();
    const slice = all.slice(Math.max(0, page) * 20, Math.max(0, page) * 20 + 20);
    const ids = slice.flatMap((g) => g.ids);
    const rows = ids.length ? await this.sql<DupItem>`select p.id, p.name->>'fr' as name, p.brand, p.shop, p.price, p.image_url as image, p.source_url as url, p.category,
        coalesce(p.photo_white, false) as white, cardinality(p.gallery) as photos,
        (select count(*)::int from mn_dossier_items d where d.product_id = p.id) as lists,
        (select count(*)::int from mn_offers o where o.product_id = p.id) as sellers
      from mn_products p where p.id = any(${ids})` : [];
    const byId = new Map(rows.map((r) => [r.id, r]));
    const rank = (a: DupItem, b: DupItem) => Number(b.white) - Number(a.white) || b.lists - a.lists || b.photos - a.photos || a.id.localeCompare(b.id);
    return { total: all.length, groups: slice.map((g) => ({ key: g.key, ids: g.ids, items: g.ids.flatMap((id) => byId.get(id) ?? []).sort(rank) })) };
  }

  /**
   * Fusionne des doublons dans la fiche « keep » : les autres sont cachées pour de bon, et leurs listes, offres
   * et prix des autres boutiques passent sur la fiche gardée.
   */
  async mergeProducts(keep: string, ids: string[]): Promise<boolean> {
    const others = [...new Set(ids)].filter((id) => id !== keep);
    if (!others.length || others.length > 10) return false;
    const rows = await this.sql<{ id: string; shop: string | null; price: number; source_url: string | null; offers: { shop: string; price: number; url: string }[] | null; brand: string | null }>`
      select id, shop, price, source_url, offers, brand from mn_products where id = any(${[keep, ...others]}) and shop is not null`;
    const head = rows.find((r) => r.id === keep);
    if (!head || rows.length !== others.length + 1) return false;
    const rest = rows.filter((r) => r.id !== keep);
    const offers = [...(head.offers ?? []), ...rest.flatMap((r) => [{ shop: r.shop!, price: r.price, url: r.source_url ?? "" }, ...(r.offers ?? [])])];
    const merged = [...new Map(offers.filter((o) => o.shop && o.shop !== head.shop).map((o) => [o.shop, o])).values()];
    await this.sql`update mn_products set offers = ${JSON.stringify(merged)}::jsonb, brand = coalesce(brand, ${rest.find((r) => r.brand)?.brand ?? null}), updated_at = now() where id = ${keep}`;
    await this.sql`update mn_products set active = false, admin_locked = true, updated_at = now() where id = any(${others})`;
    for (const id of others) {
      await this.sql`insert into mn_product_alias (old_id, new_id) values (${id}, ${keep}) on conflict (old_id) do update set new_id = excluded.new_id`;
    }
    await this.sql`update mn_product_alias set new_id = ${keep} where new_id = any(${others})`;
    await followAliases(this.sql);
    return true;
  }

  /** « Pas des doublons » : le groupe ne revient plus dans la liste à vérifier. */
  async ignoreDup(key: string): Promise<void> {
    await this.sql`insert into mn_dup_ignored (key) values (${key}) on conflict do nothing`;
  }

  /** Admin : masquer / remontrer un produit de boutique, ou changer son sujet. */
  async saveShopProduct(id: string, v: { active: boolean; category: string }): Promise<boolean> {
    const rows = await this.sql`update mn_products set active = ${v.active}, category = ${v.category}, admin_locked = true, updated_at = now() where id = ${id} and shop is not null returning id`;
    return rows.length > 0;
  }

  /** Crée ou modifie un produit depuis l'admin. Un champ laissé vide garde l'ancienne valeur. */
  async save(edit: ProductEdit): Promise<string | null> {
    const id = edit.id || slug(edit.name.fr);
    if (!/^[a-z0-9-]{2,60}$/.test(id)) return null;
    const prev = (await this.sql<Product>`select * from mn_products where id = ${id}`)[0];
    const category = edit.category || prev?.category;
    if (!category) return null;
    const name = {
      fr: edit.name.fr || prev?.name.fr || id,
      ar: edit.name.ar || prev?.name.ar || edit.name.fr || id,
      en: edit.name.en || prev?.name.en || edit.name.fr || id,
    };
    const imageUrl = edit.imageUrl === undefined ? (prev?.image_url ?? null) : edit.imageUrl || null;
    const promoPrice = edit.promoPrice === undefined ? (prev?.promo_price ?? null) : edit.promoPrice || null;
    // Fin de la promo : la date choisie, à 23 h 59 heure du Maroc.
    const day = edit.promoUntil && /^\d{4}-\d{2}-\d{2}$/.test(edit.promoUntil) ? edit.promoUntil : null;
    const promoUntil = edit.promoUntil === undefined ? (prev?.promo_until ?? null)
      : day ? (await this.sql<{ t: Date }>`select ((${day}::date + time '23:59:59') at time zone 'Africa/Casablanca') as t`)[0].t : null;
    await this.sql`insert into mn_products (id, category, emoji, name, why, price, stock, active, image_url, sort, promo_price, promo_until)
      values (${id}, ${category}, ${edit.emoji || prev?.emoji || "🎁"}, ${JSON.stringify(name)}::jsonb, ${JSON.stringify(prev?.why ?? {})}::jsonb,
              ${edit.price ?? prev?.price ?? 0}, ${edit.stock ?? null}, ${edit.active}, ${imageUrl}, ${prev?.sort ?? 1000}, ${promoPrice}, ${promoUntil})
      on conflict (id) do update set category = excluded.category, emoji = excluded.emoji, name = excluded.name,
        price = excluded.price, stock = excluded.stock, active = excluded.active, image_url = excluded.image_url,
        promo_price = excluded.promo_price, promo_until = excluded.promo_until, updated_at = now()`;
    return id;
  }

  /** Enregistre (ou retire) la photo d'un produit et renvoie sa nouvelle adresse. */
  async setPhoto(id: string, data: string | null): Promise<string | null> {
    if (!data) {
      await this.sql`delete from mn_product_photos where product_id = ${id}`;
      await this.sql`update mn_products set image_url = null, updated_at = now() where id = ${id}`;
      return null;
    }
    const url = `/api/catalogue/photo/${id}?v=${Date.now().toString(36)}`;
    await this.sql`insert into mn_product_photos (product_id, data) values (${id}, ${data})
      on conflict (product_id) do update set data = excluded.data, updated_at = now()`;
    await this.sql`update mn_products set image_url = ${url}, updated_at = now() where id = ${id}`;
    return url;
  }

  /** Photo en plus (carrousel), pos 1 à 3. Les adresses sont recopiées dans mn_products.gallery, dans l'ordre. */
  async setGalleryPhoto(id: string, pos: number, data: string | null): Promise<string | null> {
    if (data) {
      await this.sql`insert into mn_product_gallery (product_id, pos, data) values (${id}, ${pos}, ${data})
        on conflict (product_id, pos) do update set data = excluded.data, updated_at = now()`;
    } else {
      await this.sql`delete from mn_product_gallery where product_id = ${id} and pos = ${pos}`;
    }
    const rows = await this.sql<{ pos: number; v: string }>`
      select pos, extract(epoch from updated_at)::bigint::text as v from mn_product_gallery where product_id = ${id} order by pos`;
    const urls = rows.map((r) => `/api/catalogue/photo/${id}/${r.pos}?v=${Number(r.v).toString(36)}`);
    await this.sql`update mn_products set gallery = ${urls}, updated_at = now() where id = ${id}`;
    return data ? (urls.find((u) => u.includes(`/${pos}?`)) ?? null) : null;
  }

  async galleryPhoto(id: string, pos: number): Promise<string | null> {
    const rows = await this.sql<{ data: string }>`select data from mn_product_gallery where product_id = ${id} and pos = ${pos}`;
    return rows[0]?.data ?? null;
  }

  async photo(id: string): Promise<string | null> {
    const rows = await this.sql<{ data: string }>`select data from mn_product_photos where product_id = ${id}`;
    return rows[0]?.data ?? null;
  }

  async saveSettings(values: Partial<Settings>) {
    for (const key of SETTING_KEYS) {
      const v = values[key];
      if (v === undefined) continue;
      await this.sql`insert into mn_settings (key, value) values (${key}, ${v}) on conflict (key) do update set value = excluded.value`;
    }
  }
}
