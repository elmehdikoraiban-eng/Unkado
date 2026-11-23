import { Inject, Injectable } from "@nestjs/common";
import {
  completeAnswers,
  FREE_SHIPPING,
  linesFor,
  isLocale,
  isOccasion,
  type DossierPreview,
  type DossierBrowse,
  QuizAnswers,
  SALES,
  shippingFee,
  type Answers,
  type CategoryId,
  type ClaimStatus,
  type DossierMode,
  type DossierStatus,
  type OccasionId,
  type DossierSummary,
  type DossierView,
  type Text,
  type ViewItem,
} from "@mamanona/shared";
import { SQL, type Sql } from "../../common/db";
import { Domain, newAccessCode, newCode, sameText } from "../../common/domain";
import { avatarUrl } from "../../common/session";

/** Dossiers de naissance : création, vue, partage, mot de passe, épingles, livraison. Écrit dans mn_dossiers, mn_dossier_items et mn_pins. */

type ItemRow = {
  id: string; product_id: string | null; custom_url: string | null; qty: number; category: CategoryId; emoji: string; name: Text; why: Partial<Text>;
  image_url: string | null; gallery: string[] | null; price: number; stock: number | null; active: boolean;
  claim_status: ClaimStatus | null; claim_user: string | null; reference: string | null; batch_ref: string | null; gift_note: string | null; amount: number | null;
  has_receipt: boolean | null; expires_at: string | null; admin_note: string | null; by_name: string | null; by_role: string | null; by_avatar_v: string | null;
};

type DossierRow = {
  id: string; code: string; baby_name: string; occasion: OccasionId; shared: boolean; mode: DossierMode; status: DossierStatus; topics: CategoryId[]; owner_id: string; access_code: string | null;
  delivery_city: string | null; delivery_address: string | null; delivery_phone: string | null; owner_name: string; owner_role: string; owner_avatar_v: string | null;
  rest_pot: boolean; finalized_at: string | null; credit: number; kind: string;
};

const MAX_UNLOCK_FAILS = 10;

@Injectable()
export class DossiersService {
  constructor(
    @Inject(SQL) private readonly sql: Sql,
    @Inject(Domain) private readonly domain: Domain,
  ) {}

  async create(input: {
    ownerId: string; ownerRole: string; babyName: string; occasion: OccasionId; refCode?: string | null; shared: boolean; mode: DossierMode; lang: string;
    topics: CategoryId[]; answers: Partial<Answers>; products?: string[];
  }): Promise<string | null> {
    const answers = completeAnswers(input.answers, input.topics);
    // MVP sans vente : pas de cagnotte, un cadeau chacun.
    if (!SALES) input = { ...input, mode: "items" };
    // La maman a choisi ses produits : on ne garde que ceux-là, toujours parmi les produits proposés.
    const chosen = input.products ? new Set(input.products) : null;
    const lines: { productId: string; qty: number }[] = linesFor(input.topics, answers, !!chosen).filter((l) => !chosen || chosen.has(l.productId));
    // Produits de boutiques partenaires choisis dans le quiz : seulement s'ils sont validés et dans les sujets de la liste.
    const extra = [...(chosen ?? [])].filter((id) => !lines.some((l) => l.productId === id));
    if (extra.length) {
      const shop = await this.sql<{ id: string }>`select p.id from mn_products p where p.id = any(${extra}) and p.supplier_id is not null and p.active
        and p.category = any(${input.topics}) and exists (select 1 from mn_suppliers s where s.user_id = p.supplier_id and s.status = 'active')`;
      lines.push(...shop.map((p) => ({ productId: p.id, qty: 1 })));
      // Vrais modèles des boutiques marocaines choisis à la place d'une idée (« Voir les modèles »).
      const models = await this.sql<{ id: string }>`select p.id from mn_products p where p.id = any(${extra}) and p.shop is not null and p.active`;
      lines.push(...models.map((p) => ({ productId: p.id, qty: 1 })));
    }
    if (!lines.length) return null;
    for (let attempt = 0; attempt < 4; attempt++) {
      const code = newCode();
      const rows = await this.sql<{ id: string }>`insert into mn_dossiers (code, owner_id, owner_role, baby_name, occasion, ref_code, shared, mode, lang, topics, answers, access_code)
        values (${code}, ${input.ownerId}, ${input.ownerRole}, ${input.babyName}, ${input.occasion}, ${input.refCode ?? null}, ${input.shared}, ${input.mode}, ${input.lang}, ${input.topics},
                ${JSON.stringify(answers)}::jsonb, ${newAccessCode()})
        on conflict (code) do nothing returning id`;
      if (!rows[0]) continue;
      await this.addLines(rows[0].id, lines);
      return code;
    }
    throw new Error("code collision");
  }

  /** Ajoute les articles en une seule requête, seulement ceux encore en vente. */
  private async addLines(dossierId: string, lines: { productId: string; qty: number }[]): Promise<number> {
    if (!lines.length) return 0;
    const rows = await this.sql.query(
      `insert into mn_dossier_items (dossier_id, product_id, qty)
       select $1::uuid, p.id, x.qty
       from jsonb_to_recordset($2::jsonb) as x(product_id text, qty int)
       join mn_products p on p.id = x.product_id and p.active
       on conflict do nothing
       returning id`,
      [dossierId, JSON.stringify(lines.map((l) => ({ product_id: l.productId, qty: l.qty })))],
    );
    return rows.length;
  }

  /** Dossier resté vide : on le remplit à nouveau à partir de ses sujets et réponses. */
  private async refillIfEmpty(d: { id: string }) {
    const rows = await this.sql<{ topics: CategoryId[]; answers: Partial<Answers> }>`select topics, answers from mn_dossiers d
      where d.id = ${d.id} and not exists (select 1 from mn_dossier_items i where i.dossier_id = d.id)`;
    if (rows[0]) await this.addLines(d.id, linesFor(rows[0].topics ?? [], rows[0].answers ?? {}));
  }

  /** `admin` : un compte admin voit aussi les listes privées (en lecture, sans les droits de la créatrice). */
  /**
   * Infos de l'image d'aperçu du lien (WhatsApp, Instagram…), même pour une liste verrouillée :
   * prénom, occasion, fille/garçon, sujets, langue, prénom et photo de la créatrice (choix d'El Mehdi, 2026-11-23).
   * Jamais les cadeaux, ni le code d'accès.
   */
  async preview(code: string): Promise<DossierPreview | null> {
    const rows = await this.sql<{ baby_name: string; occasion: string; topics: string[] | null; lang: string | null; sex: string | null; shared: boolean; owner_id: string; owner_name: string; owner_avatar_v: string | null }>`
      select d.baby_name, d.occasion, d.topics, d.lang, d.answers->>'sex' as sex, d.shared, d.owner_id, u.name as owner_name, u.avatar_v as owner_avatar_v
      from mn_dossiers d join mn_users u on u.id = d.owner_id where d.code = ${code}`;
    const d = rows[0];
    if (!d || !d.shared) return null;
    return {
      occasion: isOccasion(d.occasion) ? d.occasion : "autre",
      name: d.baby_name ?? "",
      sex: d.sex === "girl" || d.sex === "boy" ? d.sex : "unknown",
      topics: (d.topics ?? []).slice(0, 4),
      lang: isLocale(d.lang) ? d.lang : "fr",
      by: (d.owner_name ?? "").trim().split(/\s+/)[0] ?? "",
      avatarUrl: avatarUrl(d.owner_id, d.owner_avatar_v),
    };
  }

  async view(code: string, viewerId: string | null, admin = false): Promise<DossierView | "private" | null> {
    await this.domain.releaseExpired();
    const rows = await this.sql<DossierRow>`select d.id, d.code, d.baby_name, d.occasion, d.shared, d.mode, d.status, d.topics, d.owner_id, d.access_code,
        d.rest_pot, d.finalized_at, d.credit, d.kind, d.delivery_city, d.delivery_address, d.delivery_phone, u.name as owner_name,
        coalesce(d.owner_role, u.role) as owner_role, u.avatar_v as owner_avatar_v
      from mn_dossiers d join mn_users u on u.id = d.owner_id where d.code = ${code}`;
    const d = rows[0];
    if (!d) return null;
    const isOwner = viewerId === d.owner_id;
    if (!d.shared && !isOwner && !admin) return "private";
    if (isOwner) await this.refillIfEmpty(d);

    // Cadeaux libres (sans produit) : nom, prix, lien et photo viennent de la ligne elle-même. Ils passent en premier.
    // Un modèle de boutique rangé dans un sujet hors liste prend le sujet de la liste dont il est un modèle (pyjama choisi pour la valise).
    const itemRows = await this.sql<ItemRow>`select i.id, i.product_id, i.custom_url, i.qty,
        coalesce(case when p.shop is not null and not (p.category = any(${d.topics}::text[])) then
          (select j.category from mn_idea_models m join mn_products j on j.id = m.idea
            where m.product_id = p.id and j.category = any(${d.topics}::text[]) order by m.rank limit 1) end,
          p.category, ${d.topics[0] ?? "perso"}) as category, coalesce(p.emoji, '🎁') as emoji,
        coalesce(p.name, jsonb_build_object('fr', i.custom_name, 'en', i.custom_name, 'ar', i.custom_name)) as name,
        case when i.product_id is null then jsonb_build_object('fr', coalesce(i.custom_note, ''), 'en', coalesce(i.custom_note, ''), 'ar', coalesce(i.custom_note, '')) else p.why end as why,
        case when i.product_id is null then (case when i.photo_v is null then null else '/api/dossiers/photo/' || i.id || '?v=' || i.photo_v end) else p.image_url end as image_url,
        p.gallery, coalesce(p.price, i.custom_price, 0) as price, p.stock, coalesce(p.active, true) as active,
        c.status as claim_status, c.user_id as claim_user, c.reference, c.batch_ref, c.gift_note, c.amount, (c.receipt is not null) as has_receipt,
        c.expires_at, c.admin_note, cu.name as by_name, cu.role as by_role, cu.avatar_v as by_avatar_v
      from mn_dossier_items i
      left join mn_products p on p.id = i.product_id
      left join mn_claims c on c.item_id = i.id
      left join mn_users cu on cu.id = c.user_id
      where i.dossier_id = ${d.id}
      order by (i.product_id is null) desc, i.created_at desc, p.sort, p.id`;

    const items: ViewItem[] = itemRows.filter((r) => r.active || r.claim_status).map((r) => toItem(r, viewerId));

    const members = new Map<string, DossierView["members"][number]>();
    members.set("owner", { id: d.owner_id, name: d.owner_name, role: d.owner_role, allPaid: true, count: 0, avatar: avatarUrl(d.owner_id, d.owner_avatar_v) });
    for (const r of itemRows) {
      if (!r.claim_status || !r.claim_user) continue;
      const key = r.claim_user === d.owner_id ? "owner" : r.claim_user;
      const m = members.get(key) ?? { id: r.claim_user, name: r.by_name ?? "", role: r.by_role ?? "", allPaid: true, count: 0, avatar: avatarUrl(r.claim_user, r.by_avatar_v) };
      m.count += 1;
      if (r.claim_status !== "paid") m.allPaid = false;
      members.set(key, m);
    }

    // Cagnotte de toute la liste (mode pot), ou seulement du reste quand la créatrice l'a choisi.
    const restPot = d.mode === "items" && d.rest_pot;
    const pot = d.mode === "pot" || restPot ? await this.pot(d.id, d.owner_id, viewerId, restPot ? items.filter((i) => !i.claim) : items, members) : null;
    const finalized = d.finalized_at ? { at: new Date(d.finalized_at).toISOString(), credit: d.credit, creditLeft: await this.creditLeft(d.id, d.credit) } : null;

    return {
      code: d.code,
      mode: d.mode,
      pot,
      babyName: d.baby_name,
      occasion: d.occasion,
      shared: d.shared,
      status: d.status,
      topics: d.topics,
      isOwner,
      owner: { id: d.owner_id, name: d.owner_name, role: d.owner_role },
      items,
      members: [...members.values()],
      progress: d.mode === "pot" && pot ? { paid: pot.paid, total: pot.total } : { paid: items.filter((i) => i.claim?.status === "paid" || i.claim?.status === "offered").length, total: items.length },
      restPot,
      finalized,
      shipping: isOwner && d.kind === "list" ? await this.shippingOf(d.id, d.delivery_city, !finalized) : null,
      delivery: isOwner ? { city: d.delivery_city, address: d.delivery_address, phone: d.delivery_phone } : null,
      accessCode: isOwner ? (d.access_code ?? (await this.ensureAccessCode(d.id))) : null,
    };
  }

  /**
   * Cagnotte : le total de la liste, ce qui est payé, ce qui reste libre, les participations de la personne
   * et la liste des participants (sans montant). Les participants rejoignent aussi les avatars de la liste.
   */
  private async pot(dossierId: string, ownerId: string, viewerId: string | null, items: ViewItem[], members: Map<string, DossierView["members"][number]>): Promise<NonNullable<DossierView["pot"]>> {
    const rows = await this.sql<{ id: string; user_id: string; status: ClaimStatus; amount: number; reference: string; expires_at: string | null; admin_note: string | null;
      has_receipt: boolean; gift_note: string | null; name: string; role: string; avatar_v: string | null }>`
      select c.id, c.user_id, c.status, c.amount, c.reference, c.expires_at, c.admin_note, (c.receipt is not null) as has_receipt, c.gift_note,
        u.name, u.role, u.avatar_v
      from mn_contributions c join mn_users u on u.id = c.user_id where c.dossier_id = ${dossierId} order by c.created_at`;
    const total = items.reduce((sum, i) => sum + i.qty * i.unitPrice, 0);
    const paid = rows.filter((r) => r.status === "paid").reduce((sum, r) => sum + r.amount, 0);
    const taken = rows.reduce((sum, r) => sum + r.amount, 0);
    const givers = new Map<string, NonNullable<DossierView["pot"]>["givers"][number]>();
    for (const r of rows) {
      const g = givers.get(r.user_id) ?? { id: r.user_id, name: r.name, role: r.role, avatar: avatarUrl(r.user_id, r.avatar_v), note: null, paid: false };
      if (r.status === "paid") g.paid = true;
      if (r.gift_note && r.status !== "reserved") g.note = r.gift_note;
      givers.set(r.user_id, g);
      const key = r.user_id === ownerId ? "owner" : r.user_id;
      const m = members.get(key) ?? { id: r.user_id, name: r.name, role: r.role, allPaid: true, count: 0, avatar: avatarUrl(r.user_id, r.avatar_v) };
      m.count += 1;
      if (r.status !== "paid") m.allPaid = false;
      members.set(key, m);
    }
    return {
      total,
      paid,
      open: Math.max(0, total - taken),
      mine: rows.filter((r) => viewerId && r.user_id === viewerId).map((r) => ({
        id: r.id, status: r.status, amount: r.amount, reference: r.reference, adminNote: r.admin_note, hasReceipt: r.has_receipt,
        expiresAt: r.expires_at ? new Date(r.expires_at).toISOString() : null,
      })),
      givers: [...givers.values()],
    };
  }

  /** Crédit de la cagnotte pas encore dépensé : le crédit moins ce qui est payé avec (reçu envoyé ou payé). */
  private async creditLeft(dossierId: string, credit: number): Promise<number> {
    const [{ used }] = await this.sql<{ used: number }>`select coalesce(sum(c.credit), 0)::int as used from mn_claims c
      join mn_dossier_items i on i.id = c.item_id where i.dossier_id = ${dossierId} and c.status in ('review', 'paid')`;
    return Math.max(0, credit - used);
  }

  /**
   * Ce qui part chez la créatrice : les articles payés ou en vérification, plus (avant la finalisation)
   * la cagnotte déjà payée, qui deviendra des articles. Livraison gratuite dès FREE_SHIPPING.
   */
  private async shippingOf(dossierId: string, city: string | null, withPot: boolean): Promise<NonNullable<DossierView["shipping"]>> {
    const [{ value }] = await this.sql<{ value: number }>`select (
        (select coalesce(sum(c.amount), 0) from mn_claims c join mn_dossier_items i on i.id = c.item_id
          where i.dossier_id = ${dossierId} and c.status in ('review', 'paid'))
      + case when ${withPot} then (select coalesce(sum(k.amount), 0) from mn_contributions k where k.dossier_id = ${dossierId} and k.status = 'paid') else 0 end)::int as value`;
    const rates = await this.sql<{ key: string; price: number }>`select city_key as key, price from mn_shipping_rates`;
    return { value, left: Math.max(0, FREE_SHIPPING - value), fee: shippingFee(Math.max(1, value), city, rates) };
  }

  /**
   * « Passer le reste en cagnotte » : seulement la créatrice, sur une liste « un article chacun » pas encore finalisée.
   * On ne revient en arrière que si personne n'a encore participé.
   */
  async setRestPot(code: string, ownerId: string, on: boolean): Promise<boolean> {
    const rows = await this.sql`update mn_dossiers d set rest_pot = ${on}
      where d.code = ${code} and d.owner_id = ${ownerId} and d.kind = 'list' and d.mode = 'items' and d.finalized_at is null and d.status = 'open'
        and (${on} or not exists (select 1 from mn_contributions c where c.dossier_id = d.id)) returning d.id`;
    return rows.length > 0;
  }

  /**
   * « Finaliser ma liste » : la liste se ferme aux proches. La cagnotte payée devient un crédit pour La boutique
   * (pas de remboursement). Les participations pas encore payées sont retirées ; une participation en vérification bloque.
   */
  async finalize(code: string, ownerId: string): Promise<"ok" | "pending" | "done" | "missing" | "delivery"> {
    const d = (await this.sql<{ id: string; finalized: boolean; address: string | null; phone: string | null }>`
      select id, finalized_at is not null as finalized, delivery_address as address, delivery_phone as phone
      from mn_dossiers where code = ${code} and owner_id = ${ownerId} and kind = 'list'`)[0];
    if (!d) return "missing";
    if (d.finalized) return "done";
    if (!d.address || !d.phone) return "delivery";
    if ((await this.sql`select 1 from mn_contributions where dossier_id = ${d.id} and status = 'review'`).length) return "pending";
    await this.sql`delete from mn_contributions where dossier_id = ${d.id} and status = 'reserved'`;
    await this.sql`update mn_dossiers set finalized_at = now(),
        credit = (select coalesce(sum(amount), 0)::int from mn_contributions where dossier_id = ${d.id} and status = 'paid')
      where id = ${d.id} and finalized_at is null`;
    return "ok";
  }

  private async ensureAccessCode(id: string): Promise<string> {
    const value = newAccessCode();
    await this.sql`update mn_dossiers set access_code = ${value} where id = ${id} and access_code is null`;
    return value;
  }

  /** Vérifie le mot de passe du dossier. Après 10 essais ratés, il refuse les essais pendant 15 minutes. */
  async unlock(code: string, password: string): Promise<{ ok: true; cookie: string } | { ok: false; reason: "wrong" | "locked" }> {
    const rows = await this.sql<{ id: string; access_code: string | null; access_fails: number; locked: boolean }>`
      select id, access_code, access_fails, (access_locked_until > now()) as locked from mn_dossiers where code = ${code}`;
    const d = rows[0];
    if (!d?.access_code) return { ok: false, reason: "wrong" };
    if (d.locked) return { ok: false, reason: "locked" };
    if (!sameText(password.replace(/\D/g, ""), d.access_code)) {
      const fails = d.access_fails + 1;
      const lock = fails >= MAX_UNLOCK_FAILS;
      await this.sql`update mn_dossiers set access_fails = ${lock ? 0 : fails},
        access_locked_until = case when ${lock} then now() + interval '15 minutes' else access_locked_until end where id = ${d.id}`;
      return { ok: false, reason: lock ? "locked" : "wrong" };
    }
    await this.sql`update mn_dossiers set access_fails = 0 where id = ${d.id}`;
    return { ok: true, cookie: await this.domain.signAccess(code, d.access_code) };
  }

  /** Nouveau mot de passe : les proches qui n'ont encore rien réservé devront entrer le nouveau. */
  async resetAccess(code: string, ownerId: string): Promise<string | null> {
    const rows = await this.sql<{ access_code: string }>`update mn_dossiers set access_code = ${newAccessCode()}, access_fails = 0, access_locked_until = null
      where code = ${code} and owner_id = ${ownerId} returning access_code`;
    return rows[0]?.access_code ?? null;
  }

  async setShared(code: string, ownerId: string, shared: boolean) {
    await this.sql`update mn_dossiers set shared = ${shared} where code = ${code} and owner_id = ${ownerId}`;
  }

  async setDelivery(code: string, ownerId: string, v: { city: string; address: string; phone: string }) {
    await this.sql`update mn_dossiers set delivery_city = ${v.city || null}, delivery_address = ${v.address || null}, delivery_phone = ${v.phone || null}
      where code = ${code} and owner_id = ${ownerId}`;
  }

  /** Supprime une liste, sauf si un proche a déjà payé ou envoyé un reçu : son argent doit rester traçable. */
  async remove(code: string, ownerId: string): Promise<"ok" | "locked" | "missing"> {
    const rows = await this.sql<{ id: string; locked: boolean }>`select d.id,
        exists (select 1 from mn_dossier_items i join mn_claims c on c.item_id = i.id
                where i.dossier_id = d.id and (c.status in ('review', 'paid') or c.receipt is not null))
        or exists (select 1 from mn_contributions c where c.dossier_id = d.id and (c.status in ('review', 'paid') or c.receipt is not null)) as locked
      from mn_dossiers d where d.code = ${code} and d.owner_id = ${ownerId}`;
    if (!rows[0]) return "missing";
    if (rows[0].locked) return "locked";
    // Les réservations encore en attente disparaissent avec la liste : leur stock revient au catalogue.
    const held = await this.sql<{ product_id: string; qty: number }>`select i.product_id, c.qty from mn_claims c
      join mn_dossier_items i on i.id = c.item_id where i.dossier_id = ${rows[0].id} and c.status = 'reserved'`;
    const gone = await this.sql`delete from mn_dossiers where id = ${rows[0].id} and owner_id = ${ownerId} returning id`;
    if (gone.length) await this.domain.restock(held);
    return "ok";
  }

  /** La maman retire un article qui n'a pas encore été pris. */
  async removeItem(code: string, ownerId: string, itemId: string) {
    await this.sql`delete from mn_dossier_items i using mn_dossiers d
      where i.dossier_id = d.id and d.code = ${code} and d.owner_id = ${ownerId} and i.id = ${itemId}
        and not exists (select 1 from mn_claims c where c.item_id = i.id)
        and not exists (select 1 from mn_contributions c where c.dossier_id = d.id)`;
  }

  /** Cadeau libre ajouté par la créatrice (MVP) : nom, prix indicatif, lien externe et photo facultatifs. */
  async addGift(code: string, ownerId: string, v: { name: string; price?: number; url?: string; note?: string; photo?: string | null }): Promise<boolean> {
    const rows = await this.sql<{ id: string }>`insert into mn_dossier_items (dossier_id, product_id, qty, custom_name, custom_price, custom_url, custom_note, photo_v)
      select d.id, null, 1, ${v.name}, ${v.price ?? null}, ${v.url || null}, ${v.note || null}, ${v.photo ? Date.now().toString(36) : null}
      from mn_dossiers d where d.code = ${code} and d.owner_id = ${ownerId} and d.kind = 'list'
        and (select count(*) from mn_dossier_items x where x.dossier_id = d.id) < 200
      returning id`;
    if (!rows[0]) return false;
    if (v.photo) await this.sql`insert into mn_item_photos (item_id, data) values (${rows[0].id}, ${v.photo})`;
    return true;
  }

  /** Onglet « Parcourir » : sujets, réponses, et l'idée de chaque article (un modèle de boutique se rattache à son idée). */
  async browse(code: string, ownerId: string): Promise<DossierBrowse | null> {
    const d = (await this.sql<{ id: string; topics: CategoryId[]; answers: Record<string, string> | null }>`select id, topics, answers from mn_dossiers
      where code = ${code} and owner_id = ${ownerId} and kind = 'list'`)[0];
    if (!d) return null;
    const links = await this.sql<DossierBrowse["links"][number]>`select i.id as "itemId", i.product_id as "productId",
        coalesce((select m.idea from mn_idea_models m where m.product_id = i.product_id order by m.rank limit 1), i.product_id) as idea,
        exists (select 1 from mn_claims c where c.item_id = i.id) as claimed
      from mn_dossier_items i where i.dossier_id = ${d.id} and i.product_id is not null`;
    // Réponses gardées complétées (completeAnswers) : on ne renvoie que ce que l'aperçu du catalogue accepte.
    const keys = new Set(Object.keys(QuizAnswers.shape));
    const raw = Object.fromEntries(Object.entries(d.answers ?? {}).filter(([k]) => keys.has(k)));
    const parsed = QuizAnswers.safeParse(raw);
    return { topics: d.topics ?? [], answers: parsed.success ? (parsed.data as Record<string, string>) : {}, links };
  }

  /** Une de nos idées (produit du catalogue) ajoutée à la liste par la créatrice. */
  async addProduct(code: string, ownerId: string, productId: string, qty = 1): Promise<boolean> {
    const d = (await this.sql<{ id: string }>`select id from mn_dossiers where code = ${code} and owner_id = ${ownerId} and kind = 'list'`)[0];
    if (!d) return false;
    return (await this.addLines(d.id, [{ productId, qty }])) > 0
      || (await this.sql`select 1 from mn_dossier_items where dossier_id = ${d.id} and product_id = ${productId}`).length > 0;
  }

  /** Photo d'un cadeau libre. */
  async itemPhoto(itemId: string): Promise<string | null> {
    return (await this.sql<{ data: string }>`select data from mn_item_photos where item_id = ${itemId}`)[0]?.data ?? null;
  }

  /**
   * « Je l'offre » (MVP) : le proche prend le cadeau, personne d'autre ne peut le prendre, et il l'achète où il veut.
   * Pas de délai ni de paiement. La créatrice peut aussi se le réserver (« je l'achète moi-même »).
   */
  async offer(code: string, itemId: string, userId: string, note?: string): Promise<"ok" | "taken" | "notfound" | "private"> {
    const d = (await this.sql<{ id: string; owner_id: string; shared: boolean }>`select id, owner_id, shared from mn_dossiers where code = ${code} and kind = 'list'`)[0];
    if (!d) return "notfound";
    if (!d.shared && d.owner_id !== userId) return "private";
    const item = (await this.sql<{ id: string; qty: number; price: number }>`select i.id, i.qty, coalesce(p.price, i.custom_price, 0) as price
      from mn_dossier_items i left join mn_products p on p.id = i.product_id where i.id = ${itemId} and i.dossier_id = ${d.id}`)[0];
    if (!item) return "notfound";
    const rows = await this.sql`insert into mn_claims (item_id, user_id, status, reference, amount, qty, gift_note)
      values (${item.id}, ${userId}, 'offered', ${"OF-" + code.slice(0, 4).toUpperCase() + "-" + newCode().slice(0, 6).toUpperCase()}, ${item.price * item.qty}, ${item.qty}, ${note || null})
      on conflict (item_id) do nothing returning id`;
    return rows.length ? "ok" : "taken";
  }

  /** Annule son « Je l'offre » : le cadeau redevient libre pour la famille. */
  async unoffer(itemId: string, userId: string): Promise<boolean> {
    return (await this.sql`delete from mn_claims where item_id = ${itemId} and user_id = ${userId} and status = 'offered' returning id`).length > 0;
  }

  /** Listes créées par la personne ou où elle a offert un cadeau. */
  async of(userId: string): Promise<DossierSummary[]> {
    // Cagnotte : « paid » et « total » sont en dirhams au lieu d'un nombre d'articles.
    return this.sql<DossierSummary>`select d.code, d.baby_name as "babyName", d.occasion, (d.owner_id = ${userId}) as owner, d.topics,
        d.created_at as "createdAt", d.status, (d.mode = 'pot') as pot,
        exists (select 1 from mn_pins p where p.dossier_id = d.id and p.user_id = ${userId}) as pinned,
        case when d.mode = 'pot'
          then (select coalesce(sum(c.amount), 0)::int from mn_contributions c where c.dossier_id = d.id and c.status = 'paid')
          else (select count(*)::int from mn_dossier_items i join mn_claims c on c.item_id = i.id where i.dossier_id = d.id and c.status in ('paid', 'offered')) end as paid,
        case when d.mode = 'pot'
          then (select coalesce(sum(i.qty * p.price), 0)::int from mn_dossier_items i join mn_products p on p.id = i.product_id where i.dossier_id = d.id and p.active)
          else (select count(*)::int from mn_dossier_items i where i.dossier_id = d.id) end as total
      from mn_dossiers d
      where d.kind = 'list' and (d.owner_id = ${userId}
         or exists (select 1 from mn_dossier_items i join mn_claims c on c.item_id = i.id where i.dossier_id = d.id and c.user_id = ${userId})
         or exists (select 1 from mn_contributions c where c.dossier_id = d.id and c.user_id = ${userId}))
      order by d.created_at desc`;
  }

  /** Épingle ou retire une liste de la barre de gauche, seulement une liste que la personne voit déjà. */
  async setPinned(code: string, userId: string, pin: boolean): Promise<boolean> {
    if (!(await this.of(userId)).some((d) => d.code === code)) return false;
    if (pin) await this.sql`insert into mn_pins (user_id, dossier_id) select ${userId}, id from mn_dossiers where code = ${code} on conflict do nothing`;
    else await this.sql`delete from mn_pins where user_id = ${userId} and dossier_id = (select id from mn_dossiers where code = ${code})`;
    return true;
  }
}

function toItem(r: ItemRow, viewerId: string | null): ViewItem {
  const mine = !!viewerId && r.claim_user === viewerId;
  return {
    id: r.id,
    productId: r.product_id,
    url: r.custom_url,
    category: r.category,
    emoji: r.emoji,
    name: r.name,
    why: r.why,
    imageUrl: r.image_url,
    gallery: r.gallery ?? [],
    qty: r.qty,
    unitPrice: r.price,
    // Sans vente sur le site, la famille achète ailleurs : le stock ne compte pas. Un cadeau libre est toujours disponible.
    available: !SALES || !r.product_id || (r.stock !== null && r.stock >= r.qty),
    claim: r.claim_status
      ? {
          status: r.claim_status,
          byName: r.by_name ?? "",
          byAvatar: r.claim_user ? avatarUrl(r.claim_user, r.by_avatar_v) : null,
          byRole: r.by_role ?? "",
          byId: r.claim_user,
          mine,
          note: r.gift_note,
          // Référence, montant et reçu ne sont visibles que par la personne qui offre.
          ...(mine
            ? {
                reference: r.reference ?? undefined,
                batchRef: r.batch_ref,
                amount: r.amount ?? undefined,
                hasReceipt: !!r.has_receipt,
                expiresAt: r.expires_at ? new Date(r.expires_at).toISOString() : null,
                adminNote: r.admin_note,
              }
            : {}),
        }
      : null,
  };
}
