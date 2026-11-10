import { z } from "zod";
import { CATEGORIES, type CategoryId } from "./catalog";
import type { OccasionId } from "./occasions";

/** Espaces partenaires : boutiques (fournisseurs) et affiliés (créateurs, influenceurs, organisateurs). */

export const SUPPLIER_STATUSES = ["pending", "active", "refused"] as const;
export type SupplierStatus = (typeof SUPPLIER_STATUSES)[number];
export const REF_CODE_RE = /^[a-z0-9-]{3,20}$/;
export const REF_COOKIE = "mn_ref";

export const SupplierApplyInput = z.object({
  shop: z.string().trim().min(2).max(60),
  city: z.string().trim().max(40).default(""),
  phone: z.string().trim().max(24).default(""),
  about: z.string().trim().max(300).default(""),
});

export const SupplierProductInput = z.object({
  category: z.enum(CATEGORIES.map((c) => c.id) as [string, ...string[]]),
  name: z.string().trim().min(2).max(120),
  price: z.coerce.number().int().min(1).max(100000),
  stock: z.coerce.number().int().min(0).max(100000),
});

export const SupplierStatusInput = z.object({ status: z.enum(SUPPLIER_STATUSES), commission: z.coerce.number().int().min(0).max(50).optional() });

export const AffiliateJoinInput = z.object({
  code: z.string().trim().toLowerCase().regex(REF_CODE_RE),
  channel: z.string().trim().max(80).default(""),
});
export const AFFILIATE_STATUSES = ["pending", "approved", "refused"] as const;
export type AffiliateStatus = (typeof AFFILIATE_STATUSES)[number];
export const AffiliateUpdateInput = z.object({ active: z.boolean(), status: z.enum(AFFILIATE_STATUSES).optional(), rate: z.coerce.number().int().min(0).max(30).optional() });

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
