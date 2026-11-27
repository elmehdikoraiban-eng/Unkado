import type { Sql } from "./db";
import { deliver, type Mail } from "./mailer";

/**
 * Offres des vendeurs (marketplace) : une fiche produit commune, plusieurs vendeurs, chacun avec son prix et son stock.
 * Ici : choisir la meilleure offre, prendre / rendre du stock, et prévenir le vendeur par e-mail quand son stock est bas.
 */

/** Une boutique de la même ville que la livraison passe devant si elle n'est pas plus de 5 % plus chère que la moins chère. */
export const SAME_CITY_MARGIN = 1.05;

export type BestOffer = { supplierId: string; shop: string; city: string; price: number; stock: number };

const sameCity = (a: string, b: string | null | undefined) => !!b && a.trim().toLowerCase() === b.trim().toLowerCase();

/** Classe les offres en stock d'un produit : la moins chère, sauf si une boutique de la ville de livraison est presque au même prix. */
export function rankOffers<T extends { price: number; stock: number; city: string }>(offers: T[], city?: string | null): T[] {
  const live = offers.filter((o) => o.stock > 0);
  if (!live.length) return [];
  const min = Math.min(...live.map((o) => o.price));
  const near = (o: T) => sameCity(o.city, city) && o.price <= min * SAME_CITY_MARGIN;
  return [...live].sort((a, b) => Number(near(b)) - Number(near(a)) || a.price - b.price || b.stock - a.stock);
}

/** Offres en stock d'un produit chez les boutiques validées, la meilleure en premier. */
export async function offersFor(sql: Sql, productId: string, city?: string | null): Promise<BestOffer[]> {
  const rows = await sql<BestOffer>`select o.supplier_id as "supplierId", s.shop, s.city, o.price, o.stock from mn_offers o
    join mn_suppliers s on s.user_id = o.supplier_id and s.status = 'active'
    where o.product_id = ${productId} and o.stock > 0`;
  return rankOffers(rows, city);
}

/**
 * Prend « qty » exemplaires chez la meilleure offre qui en a assez (une à la fois, pour ne pas vendre deux fois le dernier).
 * Renvoie le vendeur et son prix, ou null si aucun vendeur n'a le produit en stock.
 */
export async function takeOffer(sql: Sql, productId: string, qty: number, city?: string | null, only?: string): Promise<BestOffer | null> {
  for (const o of await offersFor(sql, productId, city)) {
    if (only && o.supplierId !== only) continue;
    const rows = await sql<{ stock: number }>`update mn_offers set stock = stock - ${qty}, updated_at = now()
      where supplier_id = ${o.supplierId} and product_id = ${productId} and stock >= ${qty} returning stock`;
    if (rows.length) {
      await lowStockAlerts(sql, [o.supplierId]);
      return { ...o, stock: rows[0].stock };
    }
  }
  return null;
}

/** Le produit a-t-il au moins une offre de vendeur (même à 0) ? Alors son stock se lit chez les vendeurs, pas sur la fiche. */
export async function hasOffers(sql: Sql, productId: string): Promise<boolean> {
  return (await sql`select 1 from mn_offers o join mn_suppliers s on s.user_id = o.supplier_id and s.status = 'active' where o.product_id = ${productId} limit 1`).length > 0;
}

const SITE = (process.env.PUBLIC_SITE_URL || "https://unkado.com").replace(/\/$/, "");
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** E-mail aux vendeurs, même style que « Mot de passe oublié » : logo, titre, texte, bouton pilule bleu. En français. */
export function sellerMail(to: string, subject: string, title: string, lines: string[], cta: string, link: string): Mail {
  const font = "-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif";
  const body = lines.map((l) => `<p style="margin:0 0 12px 0;font-size:16px;line-height:1.6;color:#4b5160">${esc(l)}</p>`).join("");
  const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:#ffffff;font-family:${font};color:#1f2430">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px">
<tr><td style="padding:0 20px 8px 20px"><a href="${SITE}" style="display:inline-block"><img src="${SITE}/email/logo.png" width="110" height="22" alt="unkado" style="display:block;border:0"></a></td></tr>
<tr><td style="padding:32px 20px 8px 20px">
<h1 style="margin:0 0 16px 0;font-size:26px;line-height:1.25;font-weight:600;color:#0d0d0d">${esc(title)}</h1>
${body}
<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:12px"><tr><td style="border-radius:999px;background:#2f7bf5">
<a href="${esc(link)}" style="display:inline-block;padding:15px 28px;font-size:16px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:999px">${esc(cta)}&nbsp;&nbsp;&rarr;</a></td></tr></table>
</td></tr>
<tr><td style="padding:24px 20px 0 20px;font-size:12px;line-height:1.6;color:#8a8f9c">Besoin d'aide ? <a href="${SITE}/fr/contact" style="color:#2f7bf5;text-decoration:none">Nous contacter</a></td></tr>
</table></td></tr></table></body></html>`;
  return { to, subject, html, text: [title, "", ...lines, "", `${cta} : ${link}`, "", "unkado.com"].join("\n") };
}

/** Envoie l'e-mail et le note dans Admin → E-mails. */
export async function mailAndLog(sql: Sql, kind: string, userId: string | null, mail: Mail): Promise<boolean> {
  const error = await deliver(mail);
  await sql`insert into mn_mail_log (kind, to_email, user_id, status, error) values (${kind}, ${mail.to}, ${userId}, ${error ? "failed" : "sent"}, ${error})`;
  return !error;
}

/**
 * Alerte « stock bas » : pour chaque vendeur, un seul e-mail qui liste ses offres tombées à son seuil (ou moins).
 * Une offre n'est signalée qu'une fois ; l'alerte se réarme quand le stock remonte au-dessus du seuil.
 */
export async function lowStockAlerts(sql: Sql, supplierIds: string[]): Promise<number> {
  if (!supplierIds.length) return 0;
  await sql`update mn_offers o set alerted_at = null from mn_suppliers s
    where s.user_id = o.supplier_id and o.supplier_id = any(${supplierIds}::uuid[]) and o.alerted_at is not null and o.stock > s.low_stock`;
  const rows = await sql<{ supplier_id: string; email: string | null; shop: string; product: string; stock: number }>`
    update mn_offers o set alerted_at = now() from mn_suppliers s, mn_users u, mn_products p
    where s.user_id = o.supplier_id and u.id = s.user_id and p.id = o.product_id and o.supplier_id = any(${supplierIds}::uuid[])
      and s.status = 'active' and s.low_stock > 0 and o.stock <= s.low_stock and o.alerted_at is null
    returning o.supplier_id, u.email, s.shop, p.name->>'fr' as product, o.stock`;
  const bySeller = new Map<string, typeof rows>();
  for (const r of rows) bySeller.set(r.supplier_id, [...(bySeller.get(r.supplier_id) ?? []), r]);
  let sent = 0;
  for (const [id, list] of bySeller) {
    const to = list[0].email;
    if (!to) continue;
    const lines = list.slice(0, 20).map((r) => `• ${r.product} : ${r.stock === 0 ? "épuisé" : `plus que ${r.stock}`}`);
    if (list.length > 20) lines.push(`… et ${list.length - 20} autres.`);
    const n = list.length;
    const mail = sellerMail(to, n > 1 ? `${n} produits bientôt épuisés` : `Stock bas : ${list[0].product}`, "Ton stock est bas",
      [`Bonjour ${list[0].shop},`, n > 1 ? "ces produits sont presque épuisés :" : "ce produit est presque épuisé :", ...lines, "Mets ton stock à jour pour continuer à recevoir des commandes."],
      "Mettre à jour mon stock", `${SITE}/fr/fournisseur#mes-offres`);
    if (await mailAndLog(sql, "stock", id, mail)) sent++;
  }
  return sent;
}

/**
 * Nouvelle commande : chaque cadeau payé attribué à un vendeur (meilleure offre, ou son ancien produit) lui est annoncé
 * une seule fois par e-mail. Un e-mail par vendeur, qui liste ses nouvelles commandes. Noté dans Admin → E-mails → Vendeurs.
 */
export async function newOrderMails(sql: Sql): Promise<number> {
  const rows = await sql<{ seller: string; email: string | null; shop: string; product: string; qty: number; city: string | null }>`
    update mn_claims c set seller_notified_at = now()
    from mn_dossier_items i, mn_products p, mn_dossiers d, mn_suppliers s, mn_users u
    where i.id = c.item_id and p.id = i.product_id and d.id = i.dossier_id and s.user_id = coalesce(c.seller_id, p.supplier_id) and u.id = s.user_id
      and c.status = 'paid' and c.seller_notified_at is null
    returning s.user_id as seller, u.email, s.shop, p.name->>'fr' as product, c.qty, d.delivery_city as city`;
  const bySeller = new Map<string, typeof rows>();
  for (const r of rows) bySeller.set(r.seller, [...(bySeller.get(r.seller) ?? []), r]);
  let sent = 0;
  for (const [id, list] of bySeller) {
    const to = list[0].email;
    if (!to) continue;
    const n = list.length;
    const lines = list.slice(0, 20).map((r) => `• ${r.product}${r.qty > 1 ? ` × ${r.qty}` : ""}${r.city ? ` (livraison : ${r.city})` : ""}`);
    if (n > 20) lines.push(`… et ${n - 20} autres.`);
    const mail = sellerMail(to, n > 1 ? `${n} nouvelles commandes` : `Nouvelle commande : ${list[0].product}`, n > 1 ? "Nouvelles commandes à préparer" : "Nouvelle commande à préparer",
      [`Bonjour ${list[0].shop},`, n > 1 ? "ces cadeaux viennent d'être payés :" : "ce cadeau vient d'être payé :", ...lines, "Prépare-les, puis marque-les « Préparé » et « Envoyé » dans ton espace."],
      "Voir mes commandes", `${SITE}/fr/fournisseur#commandes`);
    if (await mailAndLog(sql, "order", id, mail)) sent++;
  }
  return sent;
}
