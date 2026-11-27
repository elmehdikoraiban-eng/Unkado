import type { CategoryId } from "./catalog";
import type { OccasionId } from "./occasions";

/** Espaces partenaires : boutiques (fournisseurs) et affiliés (créateurs, influenceurs, organisateurs). */

export const SUPPLIER_STATUSES = ["pending", "active", "refused"] as const;
export type SupplierStatus = (typeof SUPPLIER_STATUSES)[number];
export const REF_CODE_RE = /^[a-z0-9-]{3,20}$/;
export const REF_COOKIE = "mn_ref";

export const AFFILIATE_STATUSES = ["pending", "approved", "refused"] as const;
export type AffiliateStatus = (typeof AFFILIATE_STATUSES)[number];
export type Supplier = { shop: string; city: string; phone: string; about: string; status: SupplierStatus; commission: number; createdAt: string;
  /** Alerte par e-mail quand une offre descend à ce stock ou moins (0 = jamais). */
  lowStock: number };
export type SupplierProduct = { id: string; category: CategoryId; name: string; price: number; stock: number | null; active: boolean; image: string | null };
/** Où en est un cadeau payé chez le vendeur : null = à préparer. */
export type ShipStatus = "prepared" | "shipped";
export type SupplierOrder = { id: string; product: string; image: string | null; qty: number; amount: number; list: string; occasion: OccasionId; city: string | null; status: string; paidAt: string; ship: ShipStatus | null };
/**
 * Marketplace : une offre = un produit du catalogue commun + le prix et le stock du vendeur.
 * « best » : le meilleur prix des AUTRES vendeurs en stock (null s'il est seul) ; « winning » : c'est son offre qui est choisie.
 */
export type SellerOffer = { productId: string; name: string; image: string | null; category: CategoryId; price: number; stock: number; sellers: number; best: number | null; winning: boolean };
/** Produit demandé par le vendeur (introuvable dans le catalogue), en attente de l'admin ou refusé. */
export type SellerRequest = { id: string; name: string; image: string | null; category: CategoryId; price: number; stock: number; review: "pending" | "refused"; note: string | null; createdAt: string };
/** Un produit du catalogue vu par un vendeur : combien de vendeurs, le meilleur prix, et sa propre offre s'il le vend déjà. */
export type CatalogueHit = { id: string; name: string; brand: string | null; image: string | null; category: CategoryId; sellers: number; best: number | null; mine: { price: number; stock: number } | null };
/** Résultat d'un import Excel : lignes mises à jour, et lignes pas reconnues (numéro de ligne + raison). */
export type OfferImportResult = { updated: number; unknown: { line: number; label: string; reason: "notfound" | "price" }[] };
/** Admin : produit demandé par un vendeur, avec les produits du catalogue qui lui ressemblent (doublon possible). */
export type AdminProductRequest = { id: string; name: string; category: CategoryId; price: number; stock: number; image: string | null; shop: string; seller: string; email: string | null; createdAt: string;
  similar: { id: string; name: string; image: string | null; price: number }[] };

export type SupplierSpace = {
  supplier: Supplier | null;
  /** Ancien modèle (un produit par boutique) : gardé pour les produits déjà créés. */
  products: SupplierProduct[];
  offers: SellerOffer[];
  requests: SellerRequest[];
  orders: SupplierOrder[];
  /** Ventes payées, et ce qui revient à la boutique après la commission. */
  sales: number;
  payout: number;
};

export type Affiliate = { code: string; channel: string; rate: number; active: boolean; status: AffiliateStatus; createdAt: string };
export type AffiliateList = { list: string; occasion: OccasionId; createdAt: string; paid: number };
export type AffiliateSpace = { affiliate: Affiliate | null; lists: AffiliateList[]; paid: number; earned: number };

export type AdminSupplier = Supplier & { userId: string; name: string; email: string | null; products: number; sales: number; /** Déjà versé à la boutique, en dirhams. */ paidOut: number;
  /** Ses cadeaux payés (les plus récents d'abord, 50 au plus) et où ils en sont. */
  orders: { id: string; product: string; qty: number; amount: number; list: string; code: string; city: string | null; ship: ShipStatus | null; paidAt: string }[] };
export type AdminAffiliate = Affiliate & { userId: string; name: string; email: string | null; lists: number; paid: number; /** Déjà versé à l'affilié, en dirhams. */ paidOut: number };

/** Un versement noté par l'admin (boutique ou affilié). */
export type AdminPayout = { id: string; userId: string; kind: "supplier" | "affiliate"; name: string; amount: number; note: string; createdAt: string };
