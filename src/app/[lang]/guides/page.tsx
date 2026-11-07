import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GUIDES } from "@/lib/guides";
import { isLocale } from "@/lib/i18n/locales";
import { fill, messages } from "@/lib/i18n/messages";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = messages(lang);
  return { title: t.guidesTitle, description: t.guidesIntro, alternates: { canonical: `/${lang}/guides` } };
}

export default async function GuidesIndex({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = messages(lang);
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-medium tracking-tight sm:text-4xl">{t.guidesTitle}</h1>
      <p className="mt-3 text-ink-soft">{t.guidesIntro}</p>
      {lang !== "fr" && <p className="mt-3 rounded-[var(--radius-control)] bg-sun-soft px-4 py-3 text-sm text-sun">{t.guidesOnlyFr}</p>}
      <ul className="mt-8 grid gap-4">
        {GUIDES.map((g) => (
          <li key={g.slug}>
            <Link href={`/fr/guides/${g.slug}`} hrefLang="fr" className="block rounded-[var(--radius-card)] border border-line bg-surface p-5 hover:border-brand">
              <p className="text-3xl" aria-hidden="true">{g.emoji}</p>
              <h2 className="mt-2 text-lg font-bold" lang="fr" dir="ltr">{g.title}</h2>
              <p className="mt-1 text-sm text-ink-soft" lang="fr" dir="ltr">{g.description}</p>
              <p className="mt-3 text-sm font-bold text-brand">{t.readGuide} · {fill(t.readingTime, { n: g.minutes })}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
