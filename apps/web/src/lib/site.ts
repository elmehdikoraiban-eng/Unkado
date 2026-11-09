import type { Locale } from "@mamanona/shared";
import { BRAND } from "@mamanona/shared";

/** Adresse publique du site (liens canoniques, sitemap, liens de partage). */
export const SITE_URL = (import.meta.env.PUBLIC_SITE_URL || "https://mamanona.vercel.app").replace(/\/$/, "");

export function path(locale: Locale, p = ""): string {
  return `/${locale}${p}`;
}

/**
 * Comptes sur les réseaux sociaux (icônes du pied de page).
 * Liens provisoires : remplacer chaque adresse par le vrai compte. Supprimer une ligne cache l'icône.
 */
export const SOCIAL_LINKS = [
  { name: "instagram", label: "Instagram", href: "https://www.instagram.com/mamanona" },
  { name: "facebook", label: "Facebook", href: "https://www.facebook.com/mamanona" },
  { name: "linkedin", label: "LinkedIn", href: "https://www.linkedin.com/company/mamanona" },
  { name: "tiktok", label: "TikTok", href: "https://www.tiktok.com/@mamanona" },
  { name: "substack", label: "Substack", href: "https://mamanona.substack.com" },
  // Google : ajoute Mamanona aux « sources préférées » de la personne (Google Actualités / À la une).
  { name: "google", label: `Google : ajouter ${BRAND} à mes sources préférées`, href: `https://www.google.com/preferences/source?q=${new URL(SITE_URL).host}` },
] as const;
