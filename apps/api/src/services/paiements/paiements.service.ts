import { randomInt } from "node:crypto";
import { Inject, Injectable } from "@nestjs/common";
import { SQL, type Sql } from "../../common/db";
import { Domain, reservationHours } from "../../common/domain";

/** Cadeaux réservés et virements. Écrit dans mn_claims, et dans le stock des produits réservés. */

export type ClaimResult = { ok: true } | { ok: false; reason: "taken" | "unavailable" | "notfound" | "private" };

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
    await this.domain.releaseExpired();
    const d = (await this.sql<{ id: string; owner_id: string; shared: boolean }>`select id, owner_id, shared from mn_dossiers where code = ${code}`)[0];
    if (!d) return { ok: false, reason: "notfound" };
    if (!d.shared && d.owner_id !== userId) return { ok: false, reason: "private" };
    const item = (await this.sql<{ id: string; qty: number; product_id: string; price: number }>`
      select i.id, i.qty, p.id as product_id, p.price from mn_dossier_items i join mn_products p on p.id = i.product_id
      where i.id = ${itemId} and i.dossier_id = ${d.id} and p.active`)[0];
    if (!item) return { ok: false, reason: "notfound" };
    if ((await this.sql`select 1 from mn_claims where item_id = ${item.id}`).length) return { ok: false, reason: "taken" };
    const stock = await this.sql`update mn_products set stock = stock - ${item.qty}
      where id = ${item.product_id} and stock is not null and stock >= ${item.qty} returning stock`;
    if (!stock.length) return { ok: false, reason: "unavailable" };
    const hours = reservationHours(await this.domain.settings());
    try {
      await this.sql`insert into mn_claims (item_id, user_id, status, reference, amount, qty, expires_at)
        values (${item.id}, ${userId}, 'reserved', ${newReference(code)}, ${item.price * item.qty}, ${item.qty}, now() + ${hours}::int * interval '1 hour')`;
      return { ok: true };
    } catch {
      // Quelqu'un a réservé le même article au même moment : on rend le stock.
      await this.domain.restock([{ product_id: item.product_id, qty: item.qty }]);
      return { ok: false, reason: "taken" };
    }
  }

  /** La personne envoie la capture de son virement : l'article attend la confirmation de l'admin. */
  async attachReceipt(itemId: string, userId: string, receipt: string): Promise<boolean> {
    const rows = await this.sql`update mn_claims set receipt = ${receipt}, status = 'review', expires_at = null, admin_note = null
      where item_id = ${itemId} and user_id = ${userId} and status in ('reserved', 'review') returning id`;
    return rows.length > 0;
  }

  /**
   * Annule sa propre réservation tant que le reçu n'est pas envoyé. Après le reçu, l'argent est
   * peut-être déjà parti : seule l'admin peut libérer l'article, pour garder la trace du virement.
   */
  async cancel(itemId: string, userId: string): Promise<boolean> {
    const rows = await this.sql<{ product_id: string; qty: number }>`delete from mn_claims c using mn_dossier_items i
      where c.item_id = i.id and c.item_id = ${itemId} and c.user_id = ${userId} and c.status = 'reserved' and c.receipt is null
      returning i.product_id, c.qty`;
    await this.domain.restock(rows);
    return rows.length > 0;
  }

  // ——— Admin : vérification des virements ———

  async confirm(claimId: string) {
    await this.sql`update mn_claims set status = 'paid', paid_at = now(), expires_at = null where id = ${claimId}`;
  }

  /** Virement introuvable : la réservation repart en attente, avec un nouveau délai et un mot pour la personne. */
  async reject(claimId: string, note: string) {
    const hours = reservationHours(await this.domain.settings());
    await this.sql`update mn_claims set status = 'reserved', receipt = null, admin_note = ${note || null},
      expires_at = now() + ${hours}::int * interval '1 hour' where id = ${claimId} and status <> 'paid'`;
  }

  async release(claimId: string) {
    const rows = await this.sql<{ product_id: string; qty: number }>`delete from mn_claims c using mn_dossier_items i
      where c.item_id = i.id and c.id = ${claimId} returning i.product_id, c.qty`;
    await this.domain.restock(rows);
  }
}
