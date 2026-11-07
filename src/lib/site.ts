import type { Locale } from "@/lib/i18n/locales";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://mamanona.com").replace(/\/$/, "");

export function path(locale: Locale, p = ""): string {
  return `/${locale}${p}`;
}
