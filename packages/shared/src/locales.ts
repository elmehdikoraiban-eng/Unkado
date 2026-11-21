export const LOCALES = ["fr", "ar", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "fr";

export function isLocale(value: string | undefined | null): value is Locale {
  return !!value && (LOCALES as readonly string[]).includes(value);
}

/** Texte disponible dans les trois langues du site. L'arabe est en arabe classique (demande d'El Mehdi, 2026-11-21), pas en darija. */
export type Text = Record<Locale, string>;

export function dir(locale: Locale): "rtl" | "ltr" {
  return locale === "ar" ? "rtl" : "ltr";
}

export function formatMad(amount: number, locale: Locale): string {
  const n = new Intl.NumberFormat(locale === "ar" ? "fr-MA" : locale === "en" ? "en-US" : "fr-FR", {
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
  return locale === "ar" ? `${n} درهم` : `${n} MAD`;
}
