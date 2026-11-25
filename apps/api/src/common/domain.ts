import { createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { Inject, Injectable } from "@nestjs/common";
import type { Request } from "express";
import { SETTING_KEYS, type SettingKey, type Settings } from "@mamanona/shared";
import { SQL, type Sql } from "./db";
import { readCookie } from "./http";

/**
 * Règles lues par plusieurs services : réglages du site, expiration des réservations
 * et mot de passe des dossiers partagés.
 */

export const DEFAULT_SETTINGS: Settings = {
  bank_holder: "",
  bank_name: "",
  bank_rib: "",
  reservation_hours: "48",
  delivery_city: "Casablanca",
  delivery_note: "",
  pay_phone: "",
  pay_city: "",
  pay_wallet: "",
  pay_cash_holder: "",
  pay_intl_holder: "",
  pay_intl_phone: "",
  pay_intl_city: "",
  pay_inwi: "",
  pay_orange: "",
  pay_wallet_holder: "",
  /** Occasions cachées par l'admin, séparées par des virgules (ex. « aid,diplome »). */
  occasions_hidden: "",
};

export function reservationHours(s: Settings): number {
  const n = Number.parseInt(s.reservation_hours, 10);
  return Number.isFinite(n) && n >= 1 && n <= 720 ? n : 48;
}

const CODE_ALPHABET = "abcdefghijkmnpqrstuvwxyz23456789";

/** Code d'un dossier dans son lien (8 caractères faciles à lire). */
export function newCode(): string {
  let out = "";
  for (let i = 0; i < 8; i++) out += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  return out;
}

/** Mot de passe d'un dossier partagé (6 chiffres). */
export const newAccessCode = () => String(randomInt(0, 1_000_000)).padStart(6, "0");

export const accessCookie = (code: string) => `mn_k_${code}`;

const sign = (key: string, code: string, accessCode: string) => createHmac("sha256", key).update(`${code}:${accessCode}`).digest("base64url");

const sameText = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export type AccessState = "open" | "locked" | "missing";

@Injectable()
export class Domain {
  private secret: string | null = null;

  constructor(@Inject(SQL) private readonly sql: Sql) {}

  async settings(): Promise<Settings> {
    const rows = await this.sql<{ key: string; value: string }>`select key, value from mn_settings`;
    const out = { ...DEFAULT_SETTINGS };
    for (const r of rows) if ((SETTING_KEYS as readonly string[]).includes(r.key)) out[r.key as SettingKey] = r.value;
    return out;
  }

  /** Libère les réservations dont le délai est passé sans reçu, et rend leur stock. */
  async releaseExpired() {
    const freed = await this.sql<{ product_id: string; qty: number; seller_id: string | null }>`delete from mn_claims c using mn_dossier_items i
      where c.item_id = i.id and c.status = 'reserved' and c.expires_at < now()
      returning i.product_id, c.qty, c.seller_id`;
    await this.restock(freed);
    await this.sql`delete from mn_contributions where status = 'reserved' and expires_at < now()`;
    // Achats pour soi : un article dont la réservation a expiré sort de la commande.
    if (freed.length) await this.sql`delete from mn_dossier_items i using mn_dossiers d
      where i.dossier_id = d.id and d.kind = 'self' and d.status = 'open' and not exists (select 1 from mn_claims c where c.item_id = i.id)`;
  }

  /** Rend le stock : chez le vendeur choisi pour le cadeau (marketplace), sinon sur la fiche du produit. */
  async restock(rows: Array<{ product_id: string; qty: number; seller_id?: string | null }>) {
    for (const r of rows) {
      if (r.seller_id) await this.sql`update mn_offers set stock = stock + ${r.qty}, updated_at = now() where supplier_id = ${r.seller_id} and product_id = ${r.product_id}`;
      else await this.sql`update mn_products set stock = stock + ${r.qty} where id = ${r.product_id} and stock is not null`;
    }
  }

  /** Clé de signature des cookies de dossier, créée une seule fois et gardée dans la base. */
  async accessSecret(): Promise<string> {
    if (this.secret) return this.secret;
    await this.sql`insert into mn_settings (key, value) values ('_access_secret', ${randomBytes(32).toString("hex")}) on conflict (key) do nothing`;
    const rows = await this.sql<{ value: string }>`select value from mn_settings where key = '_access_secret'`;
    return (this.secret = rows[0].value);
  }

  async signAccess(code: string, accessCode: string) {
    return sign(await this.accessSecret(), code, accessCode);
  }

  /**
   * « open » : on peut voir le dossier. « locked » : il faut le mot de passe.
   * Ouvert pour la créatrice, pour un dossier non partagé (la page dit déjà « privé »),
   * pour qui a déjà réservé un cadeau, et pour qui a le cookie signé du bon mot de passe.
   */
  /** `admin` : un compte admin ouvre toutes les listes sans le code d'accès. */
  async accessState(req: Request, code: string, viewerId: string | null, admin = false): Promise<AccessState> {
    const rows = await this.sql<{ id: string; owner_id: string; shared: boolean; access_code: string | null }>`
      select id, owner_id, shared, access_code from mn_dossiers where code = ${code}`;
    const d = rows[0];
    if (!d) return "missing";
    if (admin || viewerId === d.owner_id || !d.shared || !d.access_code) return "open";
    if (viewerId) {
      const mine = await this.sql`select 1 from mn_claims c join mn_dossier_items i on i.id = c.item_id
        where i.dossier_id = ${d.id} and c.user_id = ${viewerId}
        union all select 1 from mn_contributions c where c.dossier_id = ${d.id} and c.user_id = ${viewerId} limit 1`;
      if (mine.length) return "open";
    }
    const got = readCookie(req, accessCookie(code)) ?? "";
    return sameText(got, await this.signAccess(code, d.access_code)) ? "open" : "locked";
  }
}

export { sameText };
