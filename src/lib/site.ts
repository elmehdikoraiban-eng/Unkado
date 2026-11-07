import type { Locale } from "@/lib/i18n/locales";

/**
 * Adresse publique du site (liens canoniques, sitemap). NEXT_PUBLIC_SITE_URL l'emporte ;
 * à défaut, l'adresse de production que Vercel fournit toute seule (mamanona.vercel.app).
 */
const vercelProduction = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || (vercelProduction ? `https://${vercelProduction}` : "http://localhost:3000")
).replace(/\/$/, "");

export function path(locale: Locale, p = ""): string {
  return `/${locale}${p}`;
}
