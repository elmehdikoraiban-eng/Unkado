import type { APIRoute } from "astro";
import { CATEGORIES, occasionOf, type AdminClaim, type AdminDossier, type AdminUser, type Product } from "@mamanona/shared";

/**
 * Exports de l'admin en fichier CSV, lisible par Excel (séparateur « ; » et accents gardés).
 * Adresse : /fr/admin-export?type=virements | dossiers | utilisateurs | produits. Réservé aux admins.
 */
type Cell = string | number | null | undefined;

/** Une cellule : guillemets doublés, et pas de formule Excel cachée dans un nom (= + - @ en début de texte). */
const cell = (v: Cell) => {
  if (typeof v === "number") return String(v);
  const s = String(v ?? "");
  if (/^="[\d +]+"$/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
};
const csv = (head: string[], rows: Cell[][]) => `﻿${[head, ...rows].map((r) => r.map(cell).join(";")).join("\r\n")}\r\n`;
/** Téléphone : écrit comme du texte (="06…"), sinon Excel enlève le 0 du début. */
const phone = (v: string | null) => (v && /^[\d +]+$/.test(v) ? `="${v}"` : v);
const date = (d: string | null) => (d ? new Intl.DateTimeFormat("fr-FR", { dateStyle: "short", timeStyle: "short", timeZone: "Africa/Casablanca" }).format(new Date(d)) : "");

const CLAIM = { reserved: "Réservé, sans reçu", review: "Reçu à vérifier", paid: "Payé", offered: "Je l’offre (acheté ailleurs)" } as const;
const STATUS = { open: "Ouvert", preparing: "En préparation", shipped: "Envoyé", delivered: "Livré" } as const;

export const GET: APIRoute = async ({ params, url, locals }) => {
  if (params.lang !== "fr") return new Response(null, { status: 404 });
  const api = locals.api;
  const me = await api.me();
  if (!me.signedIn || !me.admin) return new Response(null, { status: 404 });

  const type = url.searchParams.get("type") ?? "";
  let body: string;
  if (type === "virements") {
    const rows = await api.get<AdminClaim[]>("admin/claims?jours=90");
    body = csv(
      ["Référence", "Virement groupé", "Statut", "Montant (MAD)", "Article", "Quantité", "Liste", "Code de la liste", "Payé par", "Téléphone", "Réservé le", "Mot du cadeau"],
      rows.map((c) => [c.reference, c.batch_ref, CLAIM[c.status], c.amount, c.product.fr, c.qty, c.baby_name, c.code, c.payer, phone(c.payer_phone), date(c.created_at), c.gift_note]),
    );
  } else if (type === "dossiers") {
    const rows = await api.get<AdminDossier[]>("admin/dossiers");
    body = csv(
      ["Liste", "Code", "Occasion", "Type", "Statut", "Créée par", "Téléphone", "Créée le", "Articles", "Payés", "À vérifier", "Réservés", "Encaissé (MAD)", "Ville", "Adresse", "Téléphone de livraison", "Articles payés"],
      rows.map((d) => [d.baby_name, d.code, occasionOf(d.occasion).name.fr, d.mode === "pot" ? "Cagnotte" : "Articles", STATUS[d.status], d.owner, phone(d.owner_phone), date(d.created_at), d.total, d.paid, d.review, d.reserved, d.paid_amount,
        d.delivery_city, d.delivery_address, phone(d.delivery_phone), d.paid_items.map((x) => `${x.name}${x.qty > 1 ? ` × ${x.qty}` : ""}`).join(" | ")]),
    );
  } else if (type === "utilisateurs") {
    const rows = await api.get<AdminUser[]>("admin/users");
    body = csv(
      ["Nom", "E-mail", "Téléphone", "Rôle", "Inscrit le", "Listes", "Cadeaux réservés", "Payé (MAD)"],
      rows.map((u) => [u.name, u.email, phone(u.phone), u.role, date(u.created_at), u.dossiers, u.claims, u.paid_amount]),
    );
  } else if (type === "produits") {
    const rows = await api.get<Product[]>("catalogue/products");
    body = csv(
      ["Produit", "Sujet", "Prix (MAD)", "Stock", "En vente"],
      rows.map((p) => [p.name.fr, CATEGORIES.find((c) => c.id === p.category)?.name.fr ?? p.category, p.price, p.stock ?? "à valider", p.active ? "oui" : "non"]),
    );
  } else return new Response(null, { status: 404 });

  const day = new Date().toISOString().slice(0, 10);
  return new Response(body, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="${type}-${day}.csv"`,
      "cache-control": "private, no-store",
    },
  });
};
