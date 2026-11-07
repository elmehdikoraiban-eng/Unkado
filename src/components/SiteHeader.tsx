import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/Logo";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { HOME } from "@/lib/home";
import type { Locale } from "@/lib/i18n/locales";
import { messages } from "@/lib/i18n/messages";

export function SiteHeader({ locale }: { locale: Locale }) {
  const t = messages(locale);
  return (
    <>
      <p className="bg-taupe px-4 py-2 text-center text-xs tracking-[0.08em] text-[#f6f2ee] sm:text-sm">{HOME.announce[locale]}</p>
      <header className="sticky top-0 z-30 bg-canvas/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-4">
          <Link href={`/${locale}`} aria-label={`${t.siteName} — ${t.home}`}>
            <Logo />
          </Link>
          <div className="flex items-center gap-3 sm:gap-6">
            <nav aria-label={t.home} className="hidden items-center gap-6 text-[0.95rem] text-ink sm:flex">
              <Link href={`/${locale}/quiz`} className="hover:text-brand">{t.navQuiz}</Link>
              <Link href={`/${locale}/guides`} className="hover:text-brand">{t.navGuides}</Link>
              <Link href={`/${locale}/ma-liste`} className="hover:text-brand">{t.navList}</Link>
            </nav>
            <Suspense fallback={null}>
              <LanguageSwitch current={locale} />
            </Suspense>
          </div>
        </div>
      </header>
    </>
  );
}
