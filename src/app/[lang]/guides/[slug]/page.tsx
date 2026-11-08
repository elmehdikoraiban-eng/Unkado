import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { currentUser } from "@/lib/server/session";
import { Rich } from "@/components/Rich";
import { getGuide, GUIDES } from "@/lib/guides";
import { fill, messages } from "@/lib/i18n/messages";
import { SITE_URL } from "@/lib/site";

type Props = { params: Promise<{ lang: string; slug: string }> };

// Les guides n'existent qu'en français pour l'instant.
export function generateStaticParams() {
  return GUIDES.map((g) => ({ lang: "fr", slug: g.slug }));
}
export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const g = getGuide(slug);
  if (!g) return {};
  return {
    title: g.title,
    description: g.description,
    alternates: { canonical: `/fr/guides/${g.slug}` },
    openGraph: { type: "article", title: g.title, description: g.description, modifiedTime: g.updated },
  };
}

export default async function GuidePage({ params }: Props) {
  const { lang, slug } = await params;
  const g = getGuide(slug);
  if (lang !== "fr" || !g) notFound();
  const t = messages("fr");
  const date = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long" }).format(new Date(g.updated));
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: g.title,
    description: g.description,
    dateModified: g.updated,
    inLanguage: "fr-MA",
    mainEntityOfPage: `${SITE_URL}/fr/guides/${g.slug}`,
    publisher: { "@type": "Organization", name: "Mamanona", url: SITE_URL },
  };
  const u = await currentUser().catch(() => null);
  const user = u && { id: u.id, name: u.name, role: u.role, avatarUrl: u.avatarUrl };
  // Même mise en page que le reste du site : barre de gauche (le guide ouvert y est en surbrillance), titre « Guides » en haut.
  return (
    <AppShell locale="fr" user={user} active="guide" title={t.navGuides}>
    <article className="mx-auto max-w-2xl px-4 pb-16 pt-6 lg:pt-2">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <nav className="text-sm text-muted lg:hidden"><Link href="/fr/guides" className="hover:text-brand">{t.navGuides}</Link></nav>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/guides/${g.slug}.webp`} alt="" width={672} height={280} className="mt-4 aspect-[12/5] w-full rounded-[var(--radius-card)] object-cover" />
      <h1 className="mt-6 text-3xl font-medium tracking-tight leading-tight sm:text-4xl">{g.title}</h1>
      <p className="mt-3 text-sm text-muted">{fill(t.updated, { date })} · {fill(t.readingTime, { n: g.minutes })}</p>
      <div className="prose-guide mt-6">
        {g.body.map((b, i) =>
          "h2" in b ? <h2 key={i}>{b.h2}</h2>
          : "h3" in b ? <h3 key={i}>{b.h3}</h3>
          : "p" in b ? <p key={i}><Rich text={b.p} /></p>
          : <ul key={i}>{b.ul.map((li, j) => <li key={j}><Rich text={li} /></li>)}</ul>,
        )}
      </div>
      <div className="mt-10 rounded-[var(--radius-card)] bg-blush-soft p-6">
        <p className="font-bold">{t.heroTitle}</p>
        <Link href="/fr/quiz" className="mt-4 inline-block rounded-[var(--radius-control)] bg-pistache px-6 py-3 font-bold text-on-pistache hover:brightness-95">{t.guideCta}</Link>
      </div>
      <p className="mt-6 text-xs text-muted">{t.disclaimer}</p>
    </article>
    </AppShell>
  );
}
