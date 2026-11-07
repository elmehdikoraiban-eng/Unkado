"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { LOCALES, type Locale } from "@/lib/i18n/locales";

const LABEL: Record<Locale, string> = { fr: "FR", ar: "عربي", en: "EN" };

export function LanguageSwitch({ current }: { current: Locale }) {
  const pathname = usePathname() ?? `/${current}`;
  const search = useSearchParams()?.toString();
  const rest = pathname.replace(/^\/(fr|ar|en)(?=\/|$)/, "");
  return (
    <nav aria-label="Langue / Language / اللغة" className="flex items-center gap-1 text-sm sm:text-base">
      {LOCALES.map((l) => (
        <Link
          key={l}
          href={`/${l}${rest}${search ? `?${search}` : ""}`}
          hrefLang={l}
          lang={l}
          aria-current={l === current ? "true" : undefined}
          className={`rounded-full px-2.5 py-1 font-semibold ${l === current ? "bg-brand-soft text-brand" : "text-muted hover:text-ink"}`}
        >
          {LABEL[l]}
        </Link>
      ))}
    </nav>
  );
}
