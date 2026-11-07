import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/Logo";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import type { Locale } from "@/lib/i18n/locales";
import { messages } from "@/lib/i18n/messages";

export function SiteHeader({ locale }: { locale: Locale }) {
  const t = messages(locale);
  return (
    <>
      <header className="sticky top-0 z-30 bg-canvas">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-6 sm:px-8 sm:py-9">
          <Link href={`/${locale}`} aria-label={`${t.siteName} — ${t.home}`}>
            <Logo className="text-[1.7rem] sm:text-[2.1rem]" />
          </Link>
          <div className="flex items-center gap-3 sm:gap-10">
            <nav aria-label={t.home} className="hidden items-center gap-7 text-[0.95rem] text-ink sm:flex">
              <Link href={`/${locale}/quiz`} className="hover:text-brand">{t.navQuiz}</Link>
              <Link href={`/${locale}/guides`} className="hover:text-brand">{t.navGuides}</Link>
              <Link href={`/${locale}/moi`} className="hover:text-brand">{t.navList}</Link>
            </nav>
            <Link href={`/${locale}/moi`} className="whitespace-nowrap text-[0.8rem] font-semibold text-ink sm:hidden">{t.navList}</Link>
            <Suspense fallback={null}>
              <LanguageSwitch current={locale} />
            </Suspense>
          </div>
        </div>
      </header>
    </>
  );
}
