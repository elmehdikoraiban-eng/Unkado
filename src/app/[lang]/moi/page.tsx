import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AuthPanel } from "@/components/AccountForms";
import { AppShell } from "@/components/AppShell";
import { Icon } from "@/components/Icon";
import { isLocale } from "@/lib/i18n/locales";
import { fill, messages } from "@/lib/i18n/messages";
import { GUIDES } from "@/lib/guides";
import { v2 } from "@/lib/i18n/v2";
import { CATEGORIES } from "@/lib/catalog";
import { dossiersOf } from "@/lib/server/dossiers";
import { currentUser } from "@/lib/server/session";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return { title: v2(lang).meTitlePage, robots: { index: false, follow: false } };
}

export default async function MePage({ params, searchParams }: { params: Promise<{ lang: string }>; searchParams: Promise<{ onglet?: string; vue?: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = v2(lang);
  const { onglet: tab, vue } = await searchParams;
  const user = await currentUser().catch(() => null);

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-12">
        <h1 className="display text-center text-3xl">{t.meTitlePage}</h1>
        <p className="mt-3 text-center text-ink-soft">{t.authNeed}</p>
        <div className="mt-8 rounded-[var(--radius-card)] bg-surface p-5">
          <AuthPanel locale={lang} start={tab === "connexion" ? "login" : "signup"} next={`/${lang}/moi`} />
        </div>
      </div>
    );
  }

  const all = await dossiersOf(user.id).catch(() => []);
  const done = (d: (typeof all)[number]) => d.status !== "open" || (d.total > 0 && d.paid === d.total);
  // Les listes en cours d'abord, celles qui sont terminées ensuite.
  const list = [...all.filter((d) => !done(d)), ...all.filter(done)];
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Africa/Casablanca" }).format(new Date()));
  const hello = hour >= 18 || hour < 5 ? t.helloEvening : t.helloDay;
  const first = user.name.split(/\s+/)[0];
  const cap = (n: string) => n.charAt(0).toLocaleUpperCase(lang) + n.slice(1);
  return (
    <AppShell locale={lang} user={{ id: user.id, name: user.name, role: user.role, avatarUrl: user.avatarUrl }} active="home">
    <div className="mx-auto max-w-4xl px-4 pb-16 pt-6 sm:pt-12 lg:px-8 lg:pt-6">
      <h1 className="display flex items-center justify-center gap-3 text-center text-4xl sm:text-5xl">
        <span aria-hidden="true" className="text-blush">♥</span>{fill(hello, { name: first })}
      </h1>
      <Link href={`/${lang}/quiz`} className="mx-auto mt-8 flex max-w-xl items-center gap-4 rounded-[var(--radius-card)] border-2 border-dashed border-line-strong bg-surface p-5 transition hover:border-brand">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-brand text-2xl text-white">+</span>
        <span>
          <span className="block text-lg font-semibold">{t.dashCreate}</span>
          <span className="block text-sm text-muted">{t.dashCreateHint}</span>
        </span>
      </Link>

      {vue !== "listes" && <Articles lang={lang} />}

      {vue === "listes" && list.length > 0 && (
        <section className="mt-12">
          <h2 className="section-title">{t.sideTitle}</h2>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((d) => {
              const cats = CATEGORIES.filter((c) => d.topics.includes(c.id));
              const pct = d.total ? Math.round((d.paid / d.total) * 100) : 0;
              return (
                <li key={d.code}>
                  <Link href={`/${lang}/d/${d.code}`} className={`flex h-full flex-col ${done(d) ? "opacity-80" : ""} rounded-[var(--radius-card)] border border-line bg-surface p-4 transition hover:-translate-y-0.5 hover:shadow-md`}>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex -space-x-3 rtl:space-x-reverse">
                        {cats.slice(0, 3).map((c) => (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img key={c.id} src={`/illus/${c.id}.webp`} alt="" width={56} height={56} className="size-14 rounded-2xl bg-sand p-1" />
                        ))}
                      </div>
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${d.owner ? "bg-star-soft text-star-ink" : "bg-sand text-ink-soft"}`}>{d.owner ? `★ ${t.dashMine}` : t.meGuest}</span>
                    </div>
                    <p className="mt-4 text-lg font-semibold">{cap(d.babyName)}</p>
                    {done(d) && (
                      <p className="mt-1 inline-flex w-fit rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand">
                        <Icon name={d.status === "preparing" ? "box" : d.status === "shipped" ? "truck" : d.status === "delivered" ? "check" : "gift"} className="me-1 size-3.5" />{d.status === "preparing" ? t.dashPreparing : d.status === "shipped" ? t.dashShipped : d.status === "delivered" ? t.dashDelivered : t.dashComplete}
                      </p>
                    )}
                    <p className="truncate text-sm text-muted">{cats.map((c) => c.name[lang]).join(", ")}</p>
                    <div className="mt-auto pt-4">
                      <div className="flex items-baseline justify-between text-sm">
                        <span className="font-semibold">{fill(t.progress, { paid: d.paid, total: d.total })}</span>
                      </div>
                      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-sand"><div className="h-full rounded-full bg-pistache" style={{ width: `${pct}%` }} /></div>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
    </AppShell>
  );
}

/** Illustration des guides, dans le même style que les avatars. */
const GUIDE_ILLUS: Record<string, string> = { "liste-de-naissance-maroc": "etape-2", "valise-maternite": "valise", sbou3: "sbou3" };

/** Les articles des guides, à la place des listes (elles sont déjà dans la barre de gauche). */
function Articles({ lang }: { lang: "fr" | "ar" | "en" }) {
  const m = messages(lang);
  const title = { fr: "À lire", en: "Worth reading", ar: "قراي" }[lang];
  return (
    <section className="mt-12">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="section-title">{title}</h2>
        <Link href={`/${lang}/guides`} className="text-sm font-semibold text-brand hover:underline">{m.navGuides} →</Link>
      </div>
      <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {GUIDES.map((g) => (
          <li key={g.slug}>
            <Link href={`/fr/guides/${g.slug}`} hrefLang="fr" className="flex h-full flex-col overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface transition hover:-translate-y-0.5 hover:shadow-md">
              <span className="flex h-36 items-center justify-center bg-sand/60">
                {GUIDE_ILLUS[g.slug] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`/illus/${GUIDE_ILLUS[g.slug]}.webp`} alt="" width={112} height={112} className="size-28 object-contain" />
                ) : <span aria-hidden="true" className="text-5xl">{g.emoji}</span>}
              </span>
              <span className="flex flex-1 flex-col p-4">
                <span className="font-semibold leading-snug" lang="fr" dir="ltr">{g.title}</span>
                <span className="mt-1 line-clamp-2 text-sm text-ink-soft" lang="fr" dir="ltr">{g.description}</span>
                <span className="mt-auto pt-3 text-xs font-semibold text-muted">{fill(m.readingTime, { n: g.minutes })}{lang !== "fr" ? " · FR" : ""}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
