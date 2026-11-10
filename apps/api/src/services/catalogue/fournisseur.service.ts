import { randomBytes } from "node:crypto";
import { Inject, Injectable } from "@nestjs/common";
import type { AdminSupplier, CategoryId, Supplier, SupplierSpace, SupplierStatus } from "@mamanona/shared";
import { SQL, type Sql } from "../../common/db";

/** Espace fournisseur : la boutique, ses produits (validés par l'admin) et les cadeaux payés à préparer. */
@Injectable()
export class FournisseurService {
  constructor(@Inject(SQL) private readonly sql: Sql) {}

  async supplier(userId: string): Promise<Supplier | null> {
    const rows = await this.sql<Supplier>`select shop, city, phone, about, status, commission, created_at as "createdAt" from mn_suppliers where user_id = ${userId}`;
    return rows[0] ?? null;
  }

  /** Demande d'ouverture (ou mise à jour des coordonnées). Une boutique refusée repasse en attente. */
  async apply(userId: string, v: { shop: string; city: string; phone: string; about: string }) {
    await this.sql`insert into mn_suppliers (user_id, shop, city, phone, about) values (${userId}, ${v.shop}, ${v.city}, ${v.phone}, ${v.about})
      on conflict (user_id) do update set shop = excluded.shop, city = excluded.city, phone = excluded.phone, about = excluded.about,
        status = case when mn_suppliers.status = 'refused' then 'pending' else mn_suppliers.status end`;
  }

  async space(userId: string): Promise<SupplierSpace> {
    const supplier = await this.supplier(userId);
    if (!supplier) return { supplier, products: [], orders: [], sales: 0, payout: 0 };
    const products = await this.sql<SupplierSpace["products"][number]>`
      select id, category, name->>'fr' as name, price, stock, active, image_url as image
      from mn_products where supplier_id = ${userId} order by updated_at desc`;
    const orders = await this.sql<SupplierSpace["orders"][number]>`
      select c.id, p.name->>'fr' as product, p.image_url as image, c.qty, c.amount, d.baby_name as list, d.occasion,
             d.delivery_city as city, d.status, c.paid_at as "paidAt"
      from mn_claims c
      join mn_dossier_items i on i.id = c.item_id
      join mn_products p on p.id = i.product_id
      join mn_dossiers d on d.id = i.dossier_id
      where p.supplier_id = ${userId} and c.status = 'paid'
      order by c.paid_at desc limit 200`;
    const sales = orders.reduce((s, o) => s + o.amount, 0);
    return { supplier, products, orders, sales, payout: Math.round((sales * (100 - supplier.commission)) / 100) };
  }

  /** Nouveau produit d'une boutique validée : il attend la validation de l'admin (inactif, stock gardé). */
  async addProduct(userId: string, v: { category: string; name: string; price: number; stock: number }): Promise<string | null> {
    const s = await this.supplier(userId);
    if (s?.status !== "active") return null;
    const id = `f-${randomBytes(5).toString("hex")}`;
    const name = JSON.stringify({ fr: v.name, en: v.name, ar: v.name });
    await this.sql`insert into mn_products (id, category, emoji, name, price, stock, active, supplier_id, sort)
      values (${id}, ${v.category}, '🎁', ${name}::jsonb, ${v.price}, ${v.stock}, false, ${userId}, 2000)`;
    return id;
  }

  /** La boutique ne touche qu'à ses propres produits, et seulement tant qu'elle est validée (pas en attente ni refusée). */
  async owns(userId: string, productId: string): Promise<boolean> {
    return (await this.sql`select 1 from mn_products p join mn_suppliers s on s.user_id = p.supplier_id
      where p.id = ${productId} and p.supplier_id = ${userId} and s.status = 'active'`).length > 0;
  }

  async setStock(userId: string, productId: string, stock: number) {
    await this.sql`update mn_products set stock = ${stock}, updated_at = now() where id = ${productId} and supplier_id = ${userId}`;
  }

  /** Produits validés des boutiques, à proposer en plus dans le quiz pour ces sujets. */
  async forTopics(topics: CategoryId[]) {
    return this.sql<{ id: string; category: CategoryId; emoji: string; name: { fr: string; en: string; ar: string }; price: number; image_url: string | null }>`
      select p.id, p.category, p.emoji, p.name, p.price, p.image_url from mn_products p
      where p.supplier_id is not null and p.active and p.category = any(${topics})
        and exists (select 1 from mn_suppliers s where s.user_id = p.supplier_id and s.status = 'active')
      order by p.sort, p.updated_at desc limit 40`;
  }

  // ——— Admin ———

  async all(): Promise<AdminSupplier[]> {
    return this.sql<AdminSupplier>`
      select s.user_id as "userId", u.name, u.email, s.shop, s.city, s.phone, s.about, s.status, s.commission, s.created_at as "createdAt",
        (select count(*)::int from mn_products p where p.supplier_id = s.user_id) as products,
        (select coalesce(sum(c.amount), 0)::int from mn_claims c join mn_dossier_items i on i.id = c.item_id join mn_products p on p.id = i.product_id
          where p.supplier_id = s.user_id and c.status = 'paid') as sales,
        (select coalesce(sum(amount), 0)::int from mn_payouts y where y.user_id = s.user_id and y.kind = 'supplier') as "paidOut"
      from mn_suppliers s join mn_users u on u.id = s.user_id order by (s.status = 'pending') desc, s.created_at desc`;
  }

  async setStatus(userId: string, status: SupplierStatus, commission?: number) {
    const rows = await this.sql`update mn_suppliers set status = ${status}, commission = coalesce(${commission ?? null}::int, commission) where user_id = ${userId} returning 1`;
    return rows.length > 0;
  }
}
