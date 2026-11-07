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
      <header className="sticky top-0 z-30 bg-canvas">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-6 sm:px-8 sm:py-9">
          <Link href={`/${locale}`} aria-label={`${t.siteName} — ${t.home}`}>
            <Logo className="text-[1.7rem] sm:text-[2.1rem]" />
          </Link>
          <div className="flex items-center gap-3 sm:gap-10">
            <nav aria-label={t.home} className="hidden items-center gap-9 text-lg text-ink sm:flex lg:text-xl">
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
