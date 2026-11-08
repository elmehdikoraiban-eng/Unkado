import type { Locale } from "@mamanona/shared";

/** Adresse publique du site (liens canoniques, sitemap, liens de partage). */
export const SITE_URL = (import.meta.env.PUBLIC_SITE_URL || "https://mamanona.netlify.app").replace(/\/$/, "");

export function path(locale: Locale, p = ""): string {
  return `/${locale}${p}`;
}
