import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import "../globals.css";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { dir, isLocale, LOCALES } from "@/lib/i18n/locales";
import { messages } from "@/lib/i18n/messages";
import { SITE_URL } from "@/lib/site";

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export const viewport: Viewport = {
  themeColor: "#7a706c",
  colorScheme: "light",
};

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = messages(lang);
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: t.metaTitle, template: `%s · Mamanona` },
    description: t.metaDescription,
    alternates: {
      canonical: `/${lang}`,
      languages: { fr: "/fr", ar: "/ar", en: "/en", "x-default": "/fr" },
    },
    openGraph: { type: "website", siteName: "Mamanona", title: t.metaTitle, description: t.metaDescription, locale: lang === "ar" ? "ar_MA" : lang === "en" ? "en_US" : "fr_MA" },
    icons: { icon: "/icon.svg" },
  };
}

export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = messages(lang);
  return (
    <html lang={lang === "ar" ? "ar-MA" : lang} dir={dir(lang)}>
      <body className="min-h-dvh antialiased">
        <a href="#contenu" className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-50 focus:rounded-[var(--radius-control)] focus:bg-brand focus:px-4 focus:py-2 focus:text-white">
          {t.skip}
        </a>
        {/* Dans l'espace connecté, la barre de gauche remplace l'en-tête et le pied de page. */}
        <div className="[body:has([data-app-shell],[data-admin])_&]:hidden"><SiteHeader locale={lang} /></div>
        <main id="contenu">{children}</main>
        <div className="[body:has([data-app-shell],[data-admin])_&]:hidden"><SiteFooter locale={lang} /></div>
      </body>
    </html>
  );
}
