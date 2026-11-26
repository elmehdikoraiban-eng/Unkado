import { Inject, Injectable } from "@nestjs/common";
import { cityKey, type AdminPayout, type AdminClaim, type AdminDashboard, type AdminDossier, type AdminMember, type AdminUser, type AdminUserDetail, type AdminLead, type AdminLeadDetail, type Dist, type DossierStatus, type ShippingRate, type AdminFunnel, type AdminDropoff, type TrackEvent, type TrackSource } from "@mamanona/shared";
import { SQL, type Sql } from "../../common/db";
import { Domain } from "../../common/domain";
import { hashToken, isOwnerEmail, newToken, OWNER_EMAILS } from "../../common/session";
import { hashPassword } from "../auth/auth.service";

/**
 * Admin : lit toutes les tables pour le tableau de bord. N'écrit que dans mn_admins,
 * plus le statut de livraison d'un dossier et la suppression d'un compte (actions réservées à l'admin).
 */

const USER_STATS = `u.id, u.name, u.role, u.email, u.phone, u.created_at, u.source, (u.blocked_at is not null) as blocked,
  (select count(*)::int from mn_dossiers d where d.owner_id = u.id) as dossiers,
  (select count(*)::int from mn_claims c where c.user_id = u.id) as claims,
  ((select coalesce(sum(amount), 0) from mn_claims c where c.user_id = u.id and c.status = 'paid')
    + (select coalesce(sum(amount), 0) from mn_contributions k where k.user_id = u.id and k.status = 'paid'))::int as paid_amount,
  coalesce(
    (select o.name from mn_dossiers d join mn_users o on o.id = d.owner_id where o.id <> u.id and d.code = lower(substring(coalesce(u.source->>'l',
      (select e.path from mn_track_events e where e.user_id = u.id and e.kind = 'view' order by e.created_at, e.id limit 1)) from '^/(?:fr|ar|en)/d/([a-zA-Z0-9]+)'))),
    (select o.name from mn_claims c join mn_dossier_items i on i.id = c.item_id join mn_dossiers d on d.id = i.dossier_id join mn_users o on o.id = d.owner_id
      where c.user_id = u.id and o.id <> u.id order by c.created_at limit 1)) as "viaOwner"`;

@Injectable()
export class AdminService {
  constructor(
    @Inject(SQL) private readonly sql: Sql,
    @Inject(Domain) private readonly domain: Domain,
  ) {}

  /** Virements à vérifier, réservations en cours et paiements récents (7 jours ; 90 jours pour l'historique de l'onglet Virements). */
  async claims(paidDays = 7): Promise<AdminClaim[]> {
    const since = new Date(Date.now() - paidDays * 86_400_000);
    await this.domain.releaseExpired();
    // Les participations à la cagnotte arrivent dans la même liste, avec « Cagnotte » à la place du produit.
    return this.sql<AdminClaim>`select * from (
      -- Liste finalisée : la part payée avec le crédit de la cagnotte n'est pas à virer, la livraison de la liste l'est.
      select 'item' as kind, c.id, c.status, c.reference, c.batch_ref, c.gift_note, (c.amount - c.credit + c.shipping) as amount, c.qty,
        case when c.receipt is null then null else '/api/admin/receipts/' || c.id end as receipt, c.admin_note, c.created_at, c.expires_at,
        u.name as payer, u.role as payer_role, u.phone as payer_phone, p.name as product, d.code, d.baby_name, d.kind as dossier_kind,
        case when d.kind = 'self' then d.shipping_fee else 0 end as shipping,
        s.shop as seller_shop, nullif(s.city, '') as seller_city, nullif(s.phone, '') as seller_phone, c.ship_status
      from mn_claims c join mn_users u on u.id = c.user_id join mn_dossier_items i on i.id = c.item_id
      join mn_products p on p.id = i.product_id join mn_dossiers d on d.id = i.dossier_id
      left join mn_suppliers s on s.user_id = coalesce(c.seller_id, p.supplier_id)
      where c.status <> 'offered' and (c.status <> 'paid' or c.paid_at > ${since})
      union all
      select 'pot' as kind, c.id, c.status, c.reference, null as batch_ref, c.gift_note, c.amount, 1 as qty,
        case when c.receipt is null then null else '/api/admin/receipts/' || c.id end as receipt, c.admin_note, c.created_at, c.expires_at,
        u.name as payer, u.role as payer_role, u.phone as payer_phone,
        '{"fr":"Participation à la cagnotte","en":"Group gift contribution","ar":"مساهمة جماعية"}'::jsonb as product, d.code, d.baby_name, d.kind as dossier_kind, 0 as shipping,
        null as seller_shop, null as seller_city, null as seller_phone, null as ship_status
      from mn_contributions c join mn_users u on u.id = c.user_id join mn_dossiers d on d.id = c.dossier_id
      where c.status <> 'paid' or c.paid_at > ${since}
    ) x order by (status = 'review') desc, batch_ref nulls last, created_at desc limit 500`;
  }

  /** Capture d'un virement (cadeau ou participation), lue seulement depuis l'admin. */
  async receipt(id: string): Promise<string | null> {
    const rows = await this.sql<{ receipt: string | null }>`select receipt from mn_claims where id = ${id}
      union all select receipt from mn_contributions where id = ${id} limit 1`;
    return rows[0]?.receipt ?? null;
  }

  dossiers(): Promise<AdminDossier[]> {
    return this.sql<AdminDossier>`select d.code, d.baby_name, d.occasion, d.shared, d.mode, d.kind, d.status, d.created_at, u.name as owner,
        coalesce(d.owner_role, u.role) as owner_role, u.phone as owner_phone, d.delivery_city, d.delivery_address, d.delivery_phone,
        count(c.id) filter (where c.status = 'paid')::int as paid,
        count(c.id) filter (where c.status = 'review')::int as review,
        count(c.id) filter (where c.status = 'reserved')::int as reserved,
        count(i.id)::int as total,
        (coalesce(sum(c.amount) filter (where c.status = 'paid'), 0)
          + (select coalesce(sum(k.amount), 0) from mn_contributions k where k.dossier_id = d.id and k.status = 'paid'))::int as paid_amount,
        (select coalesce(sum(k.amount), 0) from mn_contributions k where k.dossier_id = d.id and k.status = 'review')::int as pot_review,
        (select coalesce(sum(i2.qty * p2.price), 0) from mn_dossier_items i2 join mn_products p2 on p2.id = i2.product_id where i2.dossier_id = d.id)::int as pot_total,
        -- Articles payés : ce qu'il faut préparer pour la livraison.
        (select coalesce(jsonb_agg(jsonb_build_object('name', p3.name->>'fr', 'qty', c3.qty, 'seller', s3.shop, 'ship', c3.ship_status) order by c3.paid_at), '[]'::jsonb)
           from mn_claims c3 join mn_dossier_items i3 on i3.id = c3.item_id join mn_products p3 on p3.id = i3.product_id
           left join mn_suppliers s3 on s3.user_id = coalesce(c3.seller_id, p3.supplier_id)
           where i3.dossier_id = d.id and c3.status = 'paid') as paid_items
      from mn_dossiers d join mn_users u on u.id = d.owner_id
      left join mn_dossier_items i on i.dossier_id = d.id left join mn_claims c on c.item_id = i.id
      -- Achat pour soi : seulement une fois le reçu envoyé (avant, c'est un panier, rien à préparer).
      where d.kind = 'list' or exists (select 1 from mn_dossier_items i4 join mn_claims c4 on c4.item_id = i4.id where i4.dossier_id = d.id and c4.status in ('review', 'paid'))
      group by d.id, u.id order by d.created_at desc limit 300`;
  }

  /** Versements notés (boutiques et affiliés), du plus récent au plus ancien. */
  payouts(): Promise<AdminPayout[]> {
    return this.sql<AdminPayout>`select y.id, y.user_id as "userId", y.kind, y.amount, y.note, y.created_at as "createdAt",
        coalesce(s.shop, u.name) as name
      from mn_payouts y join mn_users u on u.id = y.user_id
      left join mn_suppliers s on s.user_id = y.user_id and y.kind = 'supplier'
      order by y.created_at desc limit 200`;
  }

  /** Note un versement fait à une boutique ou à un affilié. Refusé si le compte n'est pas un partenaire de ce type. */
  async addPayout(userId: string, kind: "supplier" | "affiliate", amount: number, note: string, actorId: string): Promise<boolean> {
    const rows = kind === "supplier"
      ? await this.sql`select 1 from mn_suppliers where user_id = ${userId}`
      : await this.sql`select 1 from mn_affiliates where user_id = ${userId}`;
    if (!rows.length) return false;
    await this.sql`insert into mn_payouts (user_id, kind, amount, note, created_by) values (${userId}, ${kind}, ${amount}, ${note}, ${actorId})`;
    return true;
  }

  async deletePayout(id: string) {
    await this.sql`delete from mn_payouts where id = ${id}`;
  }

  /** Prix de livraison par ville (Admin → Livraison par ville). */
  shippingRates(): Promise<ShippingRate[]> {
    return this.sql<ShippingRate>`select city_key as key, city, price from mn_shipping_rates order by city`;
  }

  /** Remplace tous les prix : une ville sans prix suit « autres villes » ; other = null retire le prix des autres villes. */
  async saveShippingRates(rates: { city: string; price: number | null }[], other: number | null) {
    const rows = new Map<string, { city_key: string; city: string; price: number }>();
    for (const r of rates) {
      const key = cityKey(r.city);
      if (key && r.price !== null) rows.set(key, { city_key: key, city: r.city.trim(), price: r.price });
    }
    if (other !== null) rows.set("*", { city_key: "*", city: "Autres villes", price: other });
    const list = [...rows.values()];
    const keys = list.map((r) => r.city_key);
    await this.sql`delete from mn_shipping_rates where not (city_key = any(${keys}::text[]))`;
    if (list.length) await this.sql`insert into mn_shipping_rates (city_key, city, price)
      select * from unnest(${keys}::text[], ${list.map((r) => r.city)}::text[], ${list.map((r) => r.price)}::int[])
      on conflict (city_key) do update set city = excluded.city, price = excluded.price`;
  }

  async setDossierStatus(code: string, status: DossierStatus) {
    await this.sql`update mn_dossiers set status = ${status} where code = ${code}`;
  }

  /**
   * Pastilles de la barre admin : dossiers payés à préparer, produits sans stock validé,
   * et nouveaux comptes créés depuis `since` (dernière visite de l'onglet Utilisateurs), sans les comptes de l'équipe.
   */
  async counts(since?: string): Promise<{ toPrepare: number; toValidate: number; newUsers: number }> {
    const ex = await this.staffIds();
    const from = since && !Number.isNaN(Date.parse(since)) ? new Date(since).toISOString() : new Date(Date.now() - 86_400_000).toISOString();
    const [r] = await this.sql<{ toPrepare: number; toValidate: number; newUsers: number }>`select
      (select count(*)::int from mn_users u where u.created_at > ${from}::timestamptz and not (u.id = any(${ex}::uuid[]))) as "newUsers",
      (select count(*)::int from mn_dossiers d where d.status = 'open' and (
         exists(select 1 from mn_claims c join mn_dossier_items i on i.id = c.item_id where i.dossier_id = d.id and c.status = 'paid')
         or exists(select 1 from mn_contributions k where k.dossier_id = d.id and k.status = 'paid'))) as "toPrepare",
      (select count(*)::int from mn_products where active and stock is null) as "toValidate"`;
    return r;
  }

  /** Comptes de l'équipe (propriétaire et admins) : leurs listes, réservations et visites ne comptent pas dans le tableau de bord. */
  async staffIds(): Promise<string[]> {
    const rows = await this.sql<{ id: string }>`select id from mn_users where lower(email) = any(${OWNER_EMAILS}::text[])
      union select user_id from mn_admins`;
    return rows.map((r) => r.id);
  }

  /**
   * Tous les chiffres du tableau de bord entre `from` (inclus) et `to` (exclu), dates ISO.
   * Les comptes de l'équipe (staffIds) sont retirés : leurs comptes, listes, cadeaux et visites ne faussent pas les chiffres.
   * « À faire » reste complet : ce sont des actions à mener, quel que soit le compte.
   */
  async dashboard(from: string, to: string): Promise<AdminDashboard> {
    const sql = this.sql;
    const ex = await this.staffIds();
    type Kpis = Omit<AdminDashboard, "series" | "roles" | "occasions" | "topics" | "sex" | "babies" | "stage" | "langs" | "topProducts" | "latestUsers" | "latestDossiers" | "funnel">;
    const dist = async (q: Promise<Dist>) => (await q).filter((r) => r.key);
    const [[k], start, roles, occasions, topics, sex, babies, stage, langs, topProducts, latestUsers, latestDossiers] = await Promise.all([
      sql<Kpis>`with u as (select * from mn_users where not (id = any(${ex}::uuid[]))),
        d as (select * from mn_dossiers where not (owner_id = any(${ex}::uuid[]))),
        -- Cadeaux et participations : ni ceux de l'équipe, ni ceux faits sur les listes de l'équipe.
        c as (select c.* from mn_claims c join mn_dossier_items i on i.id = c.item_id join d on d.id = i.dossier_id where not (c.user_id = any(${ex}::uuid[]))),
        k as (select k.* from mn_contributions k join d on d.id = k.dossier_id where not (k.user_id = any(${ex}::uuid[])))
      select
        (select count(*)::int from u) as users,
        (select count(*)::int from u where created_at >= ${from} and created_at < ${to}) as "newUsers",
        (select count(*)::int from d where kind = 'list') as dossiers,
        (select count(*)::int from d where kind = 'list' and created_at >= ${from} and created_at < ${to}) as "newDossiers",
        -- Mêmes listes que « newDossiers » (pas les achats pour soi), pour que les taux restent sous 100 %.
        (select count(*)::int from d where kind = 'list' and created_at >= ${from} and created_at < ${to} and shared) as "sharedDossiers",
        (select count(*)::int from u where u.created_at >= ${from} and u.created_at < ${to}
           and exists(select 1 from d where d.owner_id = u.id and d.kind = 'list')) as "newUsersWithList",
        (select count(*)::int from mn_dossier_items i join d on d.id = i.dossier_id where i.created_at >= ${from} and i.created_at < ${to}) as items,
        (select count(*)::int from c where created_at >= ${from} and created_at < ${to} and status = 'reserved') as reserved,
        ((select count(*) from mn_claims where status = 'review') + (select count(*) from mn_contributions where status = 'review'))::int as review,
        -- Cadeaux payés et argent encaissé : les participations aux cagnottes comptent aussi.
        ((select count(*) from c where status = 'paid' and paid_at >= ${from} and paid_at < ${to})
          + (select count(*) from k where status = 'paid' and paid_at >= ${from} and paid_at < ${to}))::int as paid,
        ((select coalesce(sum(amount), 0) from c where status = 'paid' and paid_at >= ${from} and paid_at < ${to})
          + (select coalesce(sum(amount), 0) from k where status = 'paid' and paid_at >= ${from} and paid_at < ${to}))::int as "paidAmount",
        ((select coalesce(sum(amount), 0) from c where status = 'paid')
          + (select coalesce(sum(amount), 0) from k where status = 'paid'))::int as "paidAmountAll",
        (select count(*)::int from d where d.kind = 'list' and d.created_at >= ${from} and d.created_at < ${to} and (
           exists(select 1 from c join mn_dossier_items i on i.id = c.item_id where i.dossier_id = d.id)
           or exists(select 1 from k where k.dossier_id = d.id))) as "dossiersWithGift",
        -- « À faire » : ce qui attend une action de l'admin, quelle que soit la période.
        (select count(*)::int from mn_dossiers d where d.status = 'open' and (
           exists(select 1 from mn_claims c join mn_dossier_items i on i.id = c.item_id where i.dossier_id = d.id and c.status = 'paid')
           or exists(select 1 from mn_contributions k where k.dossier_id = d.id and k.status = 'paid'))) as "toPrepare",
        ((select count(*) from mn_suppliers where status = 'pending') + (select count(*) from mn_affiliates where status = 'pending')
          + (select count(*) from mn_products where review = 'pending'))::int as "pendingPartners",
        (select count(*)::int from mn_messages where not done) as "unreadMessages",
        (select count(*)::int from mn_products where active and stock is null) as "toValidate"`,
      // Courbe : au plus 365 jours, à partir de la première donnée si la période est « depuis le début ».
      sql<{ d: string; e: string }>`select to_char(greatest(${from}::timestamptz,
          coalesce(least((select min(created_at) from mn_users), (select min(created_at) from mn_dossiers)), now()),
          least(${to}::timestamptz, now()) - interval '365 days')::date, 'YYYY-MM-DD') as d,
        to_char((least(${to}::timestamptz, now() + interval '1 day') - interval '1 second')::date, 'YYYY-MM-DD') as e`,
      dist(sql<Dist[number]>`select coalesce(owner_role, u.role) as key, count(*)::int as count from mn_dossiers d join mn_users u on u.id = d.owner_id
        where d.kind = 'list' and d.created_at >= ${from} and d.created_at < ${to} and not (d.owner_id = any(${ex}::uuid[])) group by 1 order by 2 desc`),
      dist(sql<Dist[number]>`select occasion as key, count(*)::int as count from mn_dossiers where kind = 'list' and created_at >= ${from} and created_at < ${to} and not (owner_id = any(${ex}::uuid[])) group by 1 order by 2 desc`),
      dist(sql<Dist[number]>`select t as key, count(*)::int as count from mn_dossiers, unnest(topics) t where created_at >= ${from} and created_at < ${to} and not (owner_id = any(${ex}::uuid[])) group by 1 order by 2 desc`),
      dist(sql<Dist[number]>`select answers->>'sex' as key, count(*)::int as count from mn_dossiers where created_at >= ${from} and created_at < ${to} and not (owner_id = any(${ex}::uuid[])) and occasion = 'naissance' and answers ? 'sex' group by 1 order by 2 desc`),
      dist(sql<Dist[number]>`select answers->>'babies' as key, count(*)::int as count from mn_dossiers where created_at >= ${from} and created_at < ${to} and not (owner_id = any(${ex}::uuid[])) and occasion = 'naissance' group by 1 order by 2 desc`),
      dist(sql<Dist[number]>`select answers->>'stage' as key, count(*)::int as count from mn_dossiers where created_at >= ${from} and created_at < ${to} and not (owner_id = any(${ex}::uuid[])) and occasion = 'naissance' group by 1 order by 2 desc`),
      dist(sql<Dist[number]>`select lang as key, count(*)::int as count from mn_dossiers where kind = 'list' and created_at >= ${from} and created_at < ${to} and not (owner_id = any(${ex}::uuid[])) group by 1 order by 2 desc`),
      sql<AdminDashboard["topProducts"][number]>`select p.id, p.name, count(*)::int as count from mn_claims c join mn_dossier_items i on i.id = c.item_id
        join mn_dossiers d on d.id = i.dossier_id join mn_products p on p.id = i.product_id
        where c.created_at >= ${from} and c.created_at < ${to} and not (c.user_id = any(${ex}::uuid[])) and not (d.owner_id = any(${ex}::uuid[]))
        group by p.id order by 3 desc limit 10`,
      sql<AdminDashboard["latestUsers"][number]>`select id, name, role, email, created_at from mn_users where not (id = any(${ex}::uuid[])) order by created_at desc limit 6`,
      sql<AdminDashboard["latestDossiers"][number]>`select d.code, d.baby_name, u.name as owner,
        (select count(*)::int from mn_dossier_items i where i.dossier_id = d.id) as items, d.created_at
        from mn_dossiers d join mn_users u on u.id = d.owner_id where d.kind = 'list' and not (d.owner_id = any(${ex}::uuid[])) order by d.created_at desc limit 6`,
    ]);
    const series = await sql<AdminDashboard["series"][number]>`with u as (select * from mn_users where not (id = any(${ex}::uuid[]))),
        d as (select * from mn_dossiers where not (owner_id = any(${ex}::uuid[]))),
        c as (select c.* from mn_claims c join mn_dossier_items i on i.id = c.item_id join d on d.id = i.dossier_id where not (c.user_id = any(${ex}::uuid[]))),
        k as (select k.* from mn_contributions k join d on d.id = k.dossier_id where not (k.user_id = any(${ex}::uuid[])))
      select to_char(day, 'YYYY-MM-DD') as day,
        (select count(*)::int from u where created_at::date = day) as signups,
        (select count(*)::int from d where kind = 'list' and created_at::date = day) as dossiers,
        (select count(*)::int from c where created_at::date = day) as claims,
        ((select count(*) from c where status = 'paid' and paid_at::date = day)
          + (select count(*) from k where status = 'paid' and paid_at::date = day))::int as paid
      from generate_series(${start[0].d}::date, ${start[0].e}::date, interval '1 day') as day order by day`;
    const funnel = await this.funnel(from, to, ex);
    return { ...k, funnel, series, roles, occasions, topics, sex, babies, stage, langs, topProducts, latestUsers, latestDossiers };
  }

  users(): Promise<AdminUser[]> {
    return this.sql.query<AdminUser>(`select ${USER_STATS} from mn_users u order by u.created_at desc limit 500`);
  }

  /** Inscriptions commencées : e-mail donné à la première étape, aucun compte avec cet e-mail depuis. */
  leads(): Promise<AdminLead[]> {
    return this.sql<AdminLead>`select l.*, (select o.name from mn_dossiers d join mn_users o on o.id = d.owner_id
          where d.code = lower(substring(coalesce(l.source->>'l', l."firstPath") from '^/(?:fr|ar|en)/d/([a-zA-Z0-9]+)'))) as "viaOwner"
      from (select v.id, v.lead_email as email, v.lead_at as at, coalesce(v.source, '{}'::jsonb) as source,
        (select e.path from mn_track_events e where e.visitor_id = v.id and e.kind = 'view' order by e.created_at, e.id limit 1) as "firstPath"
      from mn_visitors v
      where v.lead_email is not null and not exists (select 1 from mn_users u where lower(u.email) = v.lead_email)
      order by v.lead_at desc limit 200) l order by l.at desc`;
  }

  /** Fiche d'une inscription commencée (visiteur sans compte) : source, liste d'arrivée, tout ce qu'il a fait. */
  async lead(id: string): Promise<AdminLeadDetail | null> {
    const [v] = await this.sql<{ id: string; email: string; at: string; source: TrackSource | null; firstSeen: string }>`
      select id, lead_email as email, lead_at as at, coalesce(source, '{}'::jsonb) as source, created_at as "firstSeen"
      from mn_visitors where id = ${id} and lead_email is not null`;
    if (!v) return null;
    const events = await this.sql<TrackEvent>`select kind, path, label, href, source, created_at from mn_track_events
      where visitor_id = ${id} order by created_at desc, id desc limit 500`;
    const first = [...events].reverse().find((e) => e.kind === "view")?.path;
    return { ...v, events, via: await this.via(v.source?.l ?? first, "") };
  }

  async user(id: string): Promise<AdminUserDetail | null> {
    const [u] = await this.sql.query<AdminUser>(`select ${USER_STATS} from mn_users u where u.id = $1`, [id]);
    if (!u) return null;
    const [lists, gifts, events, [seen], [first]] = await Promise.all([
      this.sql<AdminUserDetail["lists"][number]>`select d.code, d.baby_name, d.shared, d.status, d.created_at,
          (select count(*)::int from mn_dossier_items i where i.dossier_id = d.id) as items,
          (select count(*)::int from mn_dossier_items i join mn_claims c on c.item_id = i.id where i.dossier_id = d.id and c.status = 'paid') as paid
        from mn_dossiers d where d.owner_id = ${id} order by d.created_at desc`,
      this.sql<AdminUserDetail["gifts"][number]>`select c.reference, c.status, c.amount, p.name as product, d.code, d.baby_name, c.created_at
        from mn_claims c join mn_dossier_items i on i.id = c.item_id join mn_products p on p.id = i.product_id join mn_dossiers d on d.id = i.dossier_id
        where c.user_id = ${id} order by c.created_at desc`,
      this.sql<TrackEvent>`select kind, path, label, href, source, created_at from mn_track_events where user_id = ${id} order by created_at desc, id desc limit 500`,
      this.sql<{ first: string | null }>`select min(created_at) as first from mn_visitors where user_id = ${id}`,
      this.sql<{ path: string }>`select path from mn_track_events where user_id = ${id} and kind = 'view' order by created_at asc, id asc limit 1`,
    ]);
    return { ...u, lists, gifts, events, firstSeen: seen?.first ?? null, via: await this.via(u.source?.l ?? first?.path, id) };
  }

  /** « Venu par la liste de X » : la première page vue est la liste partagée d'une autre personne. */
  private async via(path: string | undefined, userId: string): Promise<AdminUserDetail["via"]> {
    const code = path?.match(/^\/(?:fr|ar|en)\/d\/([a-z0-9]+)/i)?.[1];
    if (!code) return null;
    const [d] = await this.sql<{ code: string; list: string; owner: string; owner_id: string }>`select d.code, d.baby_name as list, o.name as owner, o.id as owner_id
      from mn_dossiers d join mn_users o on o.id = d.owner_id where d.code = ${code.toLowerCase()}`;
    return d && d.owner_id !== userId ? { code: d.code, list: d.list, owner: d.owner } : null;
  }

  /**
   * Supprime un compte, ses listes et ses réservations. Sans « force », refusé s'il y a de l'argent en jeu
   * (cadeau payé ou reçu envoyé, par lui ou sur ses listes). L'admin (boutons Supprimer) envoie toujours « force ».
   */
  async deleteUser(id: string, actorId: string, force = false): Promise<"ok" | "missing" | "money" | "self"> {
    if (id === actorId) return "self";
    // Cadeaux et participations à la cagnotte, faits par la personne ou reçus sur ses listes.
    const [r] = await this.sql<{ email: string | null; money: boolean }>`select email,
        exists(select 1 from mn_claims c where (c.status in ('paid', 'review') or c.receipt is not null) and (c.user_id = ${id}
          or c.item_id in (select i.id from mn_dossier_items i join mn_dossiers d on d.id = i.dossier_id where d.owner_id = ${id})))
        or exists(select 1 from mn_contributions k where (k.status in ('paid', 'review') or k.receipt is not null) and (k.user_id = ${id}
          or k.dossier_id in (select d.id from mn_dossiers d where d.owner_id = ${id}))) as money
      from mn_users where id = ${id}`;
    if (!r) return "missing";
    if (isOwnerEmail(r.email)) return "self";
    // « force » : l'admin a confirmé, le compte part même avec ses listes, réservations et paiements.
    if (r.money && !force) return "money";
    // Réservations en attente qui disparaissent avec le compte (les siennes et celles faites sur ses listes) : le stock revient.
    const held = await this.sql<{ product_id: string; qty: number }>`select i.product_id, c.qty from mn_claims c
      join mn_dossier_items i on i.id = c.item_id join mn_dossiers d on d.id = i.dossier_id
      where c.status = 'reserved' and (c.user_id = ${id} or d.owner_id = ${id})`;
    const gone = await this.sql`delete from mn_users where id = ${id} returning id`;
    if (gone.length) await this.domain.restock(held);
    return "ok";
  }

  /**
   * Remet un compte à zéro sans le supprimer (demandé par El Mehdi pour repartir de zéro sur son compte de test) :
   * ses listes (et achats pour soi), les cadeaux qu'il a réservés ou payés, ses participations aux cagnottes,
   * et l'historique de ses visites. Le compte, son mot de passe et ses rôles restent. Réservations en attente : le stock revient.
   */
  async deleteUserLists(id: string): Promise<number | "missing"> {
    const [u] = await this.sql<{ id: string }>`select id from mn_users where id = ${id}`;
    if (!u) return "missing";
    const held = await this.sql<{ product_id: string; qty: number }>`select i.product_id, c.qty from mn_claims c
      join mn_dossier_items i on i.id = c.item_id join mn_dossiers d on d.id = i.dossier_id
      where c.status = 'reserved' and (d.owner_id = ${id} or c.user_id = ${id})`;
    const gone = await this.sql`delete from mn_dossiers where owner_id = ${id} returning id`;
    const claims = await this.sql`delete from mn_claims where user_id = ${id} returning id`;
    await this.sql`delete from mn_contributions where user_id = ${id}`;
    await this.sql`delete from mn_visitors where user_id = ${id}`;
    await this.sql`delete from mn_track_events where user_id = ${id}`;
    if (gone.length || claims.length) await this.domain.restock(held);
    return gone.length;
  }

  /**
   * Étapes du parcours sur la période, chacune comptée sur les listes (ou comptes) de la période :
   * visiteurs → comptes → listes créées → listes partagées → listes ouvertes par des proches → listes avec une réservation → payées.
   * Une liste est « partagée » si sa créatrice l'a ouverte dans la grille de partage, ou l'a rendue visible en famille.
   * Les proches = navigateurs qui ouvrent la page d'une liste sans être son créateur.
   */
  async funnel(from: string, to: string, ex: string[] = []): Promise<AdminFunnel> {
    const [f] = await this.sql<AdminFunnel>`with lists as (
        select d.id, d.code, d.owner_id, d.shared from mn_dossiers d where d.kind = 'list' and d.created_at >= ${from} and d.created_at < ${to}
          and not (d.owner_id = any(${ex}::uuid[]))
      ), list_views as (
        select substring(e.path from '^/[a-z]{2}/d/([A-Za-z0-9_-]+)') as code, e.visitor_id, coalesce(e.user_id, v.user_id) as user_id
        from mn_track_events e join mn_visitors v on v.id = e.visitor_id
        where e.kind = 'view' and e.created_at >= ${from} and e.created_at < ${to} and e.path ~ '^/[a-z]{2}/d/'
      ), guest_views as (
        select lv.code, lv.visitor_id from list_views lv join mn_dossiers d on d.code = lv.code
        where lv.user_id is distinct from d.owner_id and not (coalesce(lv.user_id = any(${ex}::uuid[]), false))
      ), shares as (
        select distinct substring(e.href from '/d/([A-Za-z0-9_-]+)') as code from mn_track_events e
        where e.kind = 'share' and e.created_at >= ${from} and e.created_at < ${to} and e.href ~ '/d/'
      )
      select
        (select min(created_at) from mn_visitors) as "trackingSince",
        -- Visiteurs : sans les navigateurs reliés à un compte de l'équipe.
        (select count(distinct e.visitor_id)::int from mn_track_events e join mn_visitors v on v.id = e.visitor_id
          where e.created_at >= ${from} and e.created_at < ${to} and not (coalesce(coalesce(e.user_id, v.user_id) = any(${ex}::uuid[]), false))) as visitors,
        (select count(*)::int from mn_users where created_at >= ${from} and created_at < ${to} and not (id = any(${ex}::uuid[]))) as signups,
        (select count(distinct owner_id)::int from lists) as "listCreators",
        (select count(*)::int from lists) as lists,
        (select count(*)::int from lists l where l.shared or l.code in (select code from shares)) as "sharedLists",
        (select count(*)::int from lists l where l.code in (select code from guest_views)) as "visitedLists",
        (select count(distinct visitor_id)::int from guest_views) as guests,
        (select count(*)::int from lists l where exists(select 1 from mn_claims c join mn_dossier_items i on i.id = c.item_id where i.dossier_id = l.id and not (c.user_id = any(${ex}::uuid[])))
           or exists(select 1 from mn_contributions k where k.dossier_id = l.id and not (k.user_id = any(${ex}::uuid[])))) as "reservedLists",
        ((select count(*) from mn_claims c join mn_dossier_items i on i.id = c.item_id join lists l on l.id = i.dossier_id where not (c.user_id = any(${ex}::uuid[])))
           + (select count(*) from mn_contributions k join lists l on l.id = k.dossier_id where not (k.user_id = any(${ex}::uuid[]))))::int as reservations,
        (select count(*)::int from lists l where exists(select 1 from mn_claims c join mn_dossier_items i on i.id = c.item_id where i.dossier_id = l.id and c.status = 'paid' and not (c.user_id = any(${ex}::uuid[])))
           or exists(select 1 from mn_contributions k where k.dossier_id = l.id and k.status = 'paid' and not (k.user_id = any(${ex}::uuid[])))) as "paidLists",
        ((select count(*) from mn_claims c join mn_dossier_items i on i.id = c.item_id join lists l on l.id = i.dossier_id where c.status = 'paid' and not (c.user_id = any(${ex}::uuid[])))
           + (select count(*) from mn_contributions k join lists l on l.id = k.dossier_id where k.status = 'paid' and not (k.user_id = any(${ex}::uuid[]))))::int as paid,
        (select count(*)::int from mn_users where created_at >= greatest(${from}::timestamptz, (select min(created_at) from mn_visitors)) and created_at < ${to}
           and not (id = any(${ex}::uuid[]))) as "signupsTracked"`;
    return { ...f, dropoff: await this.dropoff(from, to, ex) };
  }

  /**
   * Où les nouveaux visiteurs s'arrêtent : partis sans cliquer, questionnaire ouvert, chaque écran du questionnaire, compte créé.
   * Un visiteur dont la première page de la période est une liste (/d/…) est un proche : compté à part.
   * L'équipe (comptes exclus) n'est jamais comptée.
   */
  async dropoff(from: string, to: string, ex: string[] = []): Promise<AdminDropoff> {
    const rows = await this.sql<{ visitor_id: string; first_path: string; clicked: boolean; quiz: boolean; source: TrackSource | null; signed: boolean }>`
      with per as (select e.visitor_id,
        (array_agg(e.path order by e.created_at, e.id))[1] as first_path,
        bool_or(e.kind = 'click') as clicked,
        bool_or(e.kind = 'step' or (e.kind = 'view' and e.path ~ '^/[a-z]{2}/quiz')) as quiz,
        bool_or(coalesce(coalesce(e.user_id, v.user_id) = any(${ex}::uuid[]), false)) as staff
      from mn_track_events e join mn_visitors v on v.id = e.visitor_id
      where e.created_at >= ${from} and e.created_at < ${to}
      group by e.visitor_id)
      select p.visitor_id, p.first_path, p.clicked, p.quiz, v.source,
        exists(select 1 from mn_users u where u.id = v.user_id and u.created_at >= ${from} and u.created_at < ${to} and u.created_at >= v.created_at - interval '1 minute') as signed
      from per p join mn_visitors v on v.id = p.visitor_id
      where not p.staff`;
    const guests = rows.filter((r) => /^\/[a-z]{2}\/d\//.test(r.first_path));
    const fresh = rows.filter((r) => !/^\/[a-z]{2}\/d\//.test(r.first_path));
    const ids = fresh.map((r) => r.visitor_id);
    const steps = ids.length
      ? await this.sql<{ label: string; count: number }>`select e.label, count(distinct e.visitor_id)::int as count from mn_track_events e
          where e.kind = 'step' and e.created_at >= ${from} and e.created_at < ${to} and e.visitor_id = any(${ids}::uuid[]) and e.label is not null
          group by e.label`
      : [];
    const bySource = new Map<string, AdminDropoff["sources"][number]>();
    const byLanding = new Map<string, AdminDropoff["landings"][number]>();
    for (const r of fresh) {
      const key = JSON.stringify(r.source ?? null);
      const s = bySource.get(key) ?? { source: r.source ?? null, visitors: 0, clicked: 0, quiz: 0, signups: 0 };
      s.visitors++; if (r.clicked) s.clicked++; if (r.quiz) s.quiz++; if (r.signed) s.signups++;
      bySource.set(key, s);
      const l = byLanding.get(r.first_path) ?? { path: r.first_path, visitors: 0, clicked: 0 };
      l.visitors++; if (r.clicked) l.clicked++;
      byLanding.set(r.first_path, l);
    }
    return {
      guestsOnly: guests.length,
      visitors: fresh.length,
      clicked: fresh.filter((r) => r.clicked).length,
      quiz: fresh.filter((r) => r.quiz).length,
      steps,
      signups: fresh.filter((r) => r.signed).length,
      sources: [...bySource.values()].sort((a, b) => b.visitors - a.visitors),
      landings: [...byLanding.values()].sort((a, b) => b.visitors - a.visitors).slice(0, 8),
    };
  }

  /** Bloque (sessions fermées, connexion refusée) ou débloque un compte. Jamais le sien ni celui du propriétaire. */
  async setBlocked(id: string, blocked: boolean, actorId: string): Promise<"ok" | "missing" | "self"> {
    if (id === actorId) return "self";
    const [u] = await this.sql<{ email: string | null }>`select email from mn_users where id = ${id}`;
    if (!u) return "missing";
    if (isOwnerEmail(u.email)) return "self";
    await this.sql`update mn_users set blocked_at = case when ${blocked} then coalesce(blocked_at, now()) end where id = ${id}`;
    if (blocked) await this.sql`delete from mn_sessions where user_id = ${id}`;
    return "ok";
  }

  /** Nouveau mot de passe donné par l'admin : les anciennes sessions sont fermées, le compte se reconnecte avec celui-ci. */
  async setPassword(id: string, password: string, actorId: string): Promise<"ok" | "missing" | "self"> {
    const [u] = await this.sql<{ email: string | null }>`select email from mn_users where id = ${id}`;
    if (!u) return "missing";
    if (isOwnerEmail(u.email) && id !== actorId) return "self";
    await this.sql`update mn_users set password_hash = ${hashPassword(password)}, pin_fails = 0, locked_until = null where id = ${id}`;
    await this.sql`delete from mn_login_fails where user_id = ${id}`;
    // Sessions fermées (y compris l'ancien jeton gardé sur le compte), sauf si l'admin change le sien.
    if (id !== actorId) {
      await this.sql`delete from mn_sessions where user_id = ${id}`;
      await this.sql`update mn_users set token_hash = ${hashToken(newToken())} where id = ${id}`;
    }
    return "ok";
  }

  // ——— Rôles : qui a accès à l'admin ———

  members(): Promise<AdminMember[]> {
    return this.sql<AdminMember>`select u.id, u.name, u.email, a.added_at from mn_admins a join mn_users u on u.id = a.user_id order by a.added_at`;
  }

  /** Donne l'accès à un compte existant (avec mot de passe), trouvé par son e-mail. */
  async grant(email: string): Promise<"ok" | "unknown" | "already"> {
    if (isOwnerEmail(email)) return "already";
    const rows = await this.sql<{ id: string }>`select id from mn_users where lower(email) = ${email.trim().toLowerCase()} and password_hash is not null`;
    if (!rows[0]) return "unknown";
    const added = await this.sql`insert into mn_admins (user_id) values (${rows[0].id}) on conflict do nothing returning user_id`;
    return added.length ? "ok" : "already";
  }

  async revoke(userId: string) {
    await this.sql`delete from mn_admins where user_id = ${userId}`;
  }
}
