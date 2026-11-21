import type { CategoryId } from "./catalog";
import type { OccasionId } from "./occasions";

/** Espaces partenaires : boutiques (fournisseurs) et affiliés (créateurs, influenceurs, organisateurs). */

export const SUPPLIER_STATUSES = ["pending", "active", "refused"] as const;
export type SupplierStatus = (typeof SUPPLIER_STATUSES)[number];
export const REF_CODE_RE = /^[a-z0-9-]{3,20}$/;
export const REF_COOKIE = "mn_ref";

export const AFFILIATE_STATUSES = ["pending", "approved", "refused"] as const;
export type AffiliateStatus = (typeof AFFILIATE_STATUSES)[number];
export type Supplier = { shop: string; city: string; phone: string; about: string; status: SupplierStatus; commission: number; createdAt: string };
export type SupplierProduct = { id: string; category: CategoryId; name: string; price: number; stock: number | null; active: boolean; image: string | null };
export type SupplierOrder = { id: string; product: string; image: string | null; qty: number; amount: number; list: string; occasion: OccasionId; city: string | null; status: string; paidAt: string };
export type SupplierSpace = {
  supplier: Supplier | null;
  products: SupplierProduct[];
  orders: SupplierOrder[];
  /** Ventes payées, et ce qui revient à la boutique après la commission. */
  sales: number;
  payout: number;
};

export type Affiliate = { code: string; channel: string; rate: number; active: boolean; status: AffiliateStatus; createdAt: string };
export type AffiliateList = { list: string; occasion: OccasionId; createdAt: string; paid: number };
export type AffiliateSpace = { affiliate: Affiliate | null; lists: AffiliateList[]; paid: number; earned: number };

export type AdminSupplier = Supplier & { userId: string; name: string; email: string | null; products: number; sales: number; /** Déjà versé à la boutique, en dirhams. */ paidOut: number };
export type AdminAffiliate = Affiliate & { userId: string; name: string; email: string | null; lists: number; paid: number; /** Déjà versé à l'affilié, en dirhams. */ paidOut: number };

/** Un versement noté par l'admin (boutique ou affilié). */
export type AdminPayout = { id: string; userId: string; kind: "supplier" | "affiliate"; name: string; amount: number; note: string; createdAt: string };
