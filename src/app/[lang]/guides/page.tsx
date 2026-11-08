import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { currentUser } from "@/lib/server/session";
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
  const u = await currentUser().catch(() => null);
  const user = u && { id: u.id, name: u.name, role: u.role, avatarUrl: u.avatarUrl };
  return (
    <AppShell locale={lang} user={user} active="guide" title={t.navGuides}>
    <div className="mx-auto max-w-3xl px-4 pb-16 pt-6 lg:pt-2">
      <h1 className="text-3xl font-medium tracking-tight sm:text-4xl">{t.guidesTitle}</h1>
      <p className="mt-3 text-ink-soft">{t.guidesIntro}</p>
      {lang !== "fr" && <p className="mt-3 rounded-[var(--radius-control)] bg-sun-soft px-4 py-3 text-sm text-sun">{t.guidesOnlyFr}</p>}
      <ul className="mt-8 grid gap-4">
        {GUIDES.map((g) => (
          <li key={g.slug}>
            <Link href={`/fr/guides/${g.slug}`} hrefLang="fr" className="flex gap-4 rounded-[var(--radius-card)] border border-line bg-surface p-4 hover:border-brand">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/guides/${g.slug}.webp`} alt="" width={96} height={96} className="size-20 shrink-0 rounded-xl object-cover sm:size-24" />
              <span className="min-w-0">
              <h2 className=" text-lg font-bold" lang="fr" dir="ltr">{g.title}</h2>
              <p className="mt-1 text-sm text-ink-soft" lang="fr" dir="ltr">{g.description}</p>
              <p className="mt-3 text-sm font-bold text-brand">{t.readGuide} · {fill(t.readingTime, { n: g.minutes })}</p>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
    </AppShell>
  );
}
