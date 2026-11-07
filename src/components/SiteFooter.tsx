import Link from "next/link";
import { Logo } from "@/components/Logo";
import type { Locale } from "@/lib/i18n/locales";
import { messages } from "@/lib/i18n/messages";

export function SiteFooter({ locale }: { locale: Locale }) {
  const t = messages(locale);
  return (
    <footer className="mt-16 border-t border-line bg-sand">
      <div className="mx-auto grid max-w-5xl gap-6 px-4 py-10 text-sm text-muted sm:grid-cols-[2fr_1fr]">
        <div className="space-y-3">
          <Logo />
          <p className="max-w-md">{t.footerAbout}</p>
          <p className="max-w-md text-xs">{t.disclaimer}</p>
        </div>
        <nav className="flex flex-col gap-2 font-semibold text-ink-soft">
          <Link href={`/${locale}/quiz`} className="hover:text-brand">{t.navQuiz}</Link>
          <Link href={`/${locale}/guides`} className="hover:text-brand">{t.navGuides}</Link>
          <Link href={`/${locale}/confidentialite`} className="hover:text-brand">{t.privacy}</Link>
        </nav>
      </div>
      <p className="pb-6 text-center text-xs text-muted">© {new Date().getFullYear()} Mamanona</p>
    </footer>
  );
}
