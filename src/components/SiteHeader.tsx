import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/Logo";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import type { Locale } from "@/lib/i18n/locales";
import { messages } from "@/lib/i18n/messages";

export function SiteHeader({ locale }: { locale: Locale }) {
  const t = messages(locale);
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-canvas/90 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
        <Link href={`/${locale}`} aria-label={`${t.siteName} — ${t.home}`}>
          <Logo />
        </Link>
        <div className="flex items-center gap-2 sm:gap-4">
          <nav className="hidden items-center gap-4 text-sm font-semibold text-ink-soft sm:flex">
            <Link href={`/${locale}/guides`} className="hover:text-brand">{t.navGuides}</Link>
            <Link href={`/${locale}/ma-liste`} className="hover:text-brand">{t.navList}</Link>
          </nav>
          <Suspense fallback={null}>
            <LanguageSwitch current={locale} />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
