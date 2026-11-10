import { Inject, Injectable } from "@nestjs/common";
import type { AdminAffiliate, Affiliate, AffiliateSpace } from "@mamanona/shared";
import { SQL, type Sql } from "../../common/db";

/**
 * Affiliation : un lien « ?ref=code » partagé par un créateur. Les listes créées depuis ce lien gardent le code,
 * et l'affilié touche un pourcentage de ce que les proches ont payé sur ces listes.
 */
@Injectable()
export class AffiliationService {
  constructor(@Inject(SQL) private readonly sql: Sql) {}

  async affiliate(userId: string): Promise<Affiliate | null> {
    const rows = await this.sql<Affiliate>`select code, channel, rate, active, status, created_at as "createdAt" from mn_affiliates where user_id = ${userId}`;
    return rows[0] ?? null;
  }

  /** Demande d'affiliation, à approuver par l'admin. Le code doit être libre (« taken » sinon). Refusée : on peut redemander. */
  async join(userId: string, code: string, channel: string): Promise<"ok" | "taken"> {
    const rows = await this.sql`insert into mn_affiliates (user_id, code, channel, status) values (${userId}, ${code}, ${channel}, 'pending')
      on conflict (user_id) do update set channel = excluded.channel,
        status = case when mn_affiliates.status = 'refused' then 'pending' else mn_affiliates.status end returning 1`.catch(() => [] as unknown[]);
    return rows.length ? "ok" : "taken";
  }

  /** Code valable pour une nouvelle liste : affilié actif, et pas la personne elle-même. */
  async validRef(code: string | null, ownerId: string): Promise<string | null> {
    if (!code) return null;
    const rows = await this.sql`select 1 from mn_affiliates where code = ${code} and active and status = 'approved' and user_id <> ${ownerId}`;
    return rows.length ? code : null;
  }

  async space(userId: string): Promise<AffiliateSpace> {
    const affiliate = await this.affiliate(userId);
    if (!affiliate) return { affiliate, lists: [], paid: 0, earned: 0 };
    const lists = await this.sql<AffiliateSpace["lists"][number]>`
      select d.baby_name as list, d.occasion, d.created_at as "createdAt",
        ((select coalesce(sum(c.amount), 0) from mn_claims c join mn_dossier_items i on i.id = c.item_id where i.dossier_id = d.id and c.status = 'paid')
         + (select coalesce(sum(t.amount), 0) from mn_contributions t where t.dossier_id = d.id and t.status = 'paid'))::int as paid
      from mn_dossiers d where d.ref_code = ${affiliate.code} order by d.created_at desc limit 200`;
    const paid = lists.reduce((s, l) => s + l.paid, 0);
    return { affiliate, lists, paid, earned: Math.round((paid * affiliate.rate) / 100) };
  }

  // ——— Admin ———

  async all(): Promise<AdminAffiliate[]> {
    return this.sql<AdminAffiliate>`
      select a.user_id as "userId", u.name, u.email, a.code, a.channel, a.rate, a.active, a.status, a.created_at as "createdAt",
        (select count(*)::int from mn_dossiers d where d.ref_code = a.code) as lists,
        ((select coalesce(sum(c.amount), 0) from mn_claims c join mn_dossier_items i on i.id = c.item_id join mn_dossiers d on d.id = i.dossier_id
          where d.ref_code = a.code and c.status = 'paid')
         + (select coalesce(sum(t.amount), 0) from mn_contributions t join mn_dossiers d on d.id = t.dossier_id
          where d.ref_code = a.code and t.status = 'paid'))::int as paid,
        (select coalesce(sum(amount), 0)::int from mn_payouts y where y.user_id = a.user_id and y.kind = 'affiliate') as "paidOut"
      from mn_affiliates a join mn_users u on u.id = a.user_id order by (a.status = 'pending') desc, a.created_at desc`;
  }

  async update(userId: string, active: boolean, rate?: number, status?: string) {
    const rows = await this.sql`update mn_affiliates set active = ${active}, rate = coalesce(${rate ?? null}::int, rate),
      status = coalesce(${status ?? null}::text, status) where user_id = ${userId} returning 1`;
    return rows.length > 0;
  }
}
