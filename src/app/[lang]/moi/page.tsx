import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AuthPanel } from "@/components/AccountForms";
import { AppShell } from "@/components/AppShell";
import { Icon } from "@/components/Icon";
import { isLocale } from "@/lib/i18n/locales";
import { fill } from "@/lib/i18n/messages";
import { v2 } from "@/lib/i18n/v2";
import { CATEGORIES, ITEMS } from "@/lib/catalog";
import { HOME } from "@/lib/home";
import { formatMad } from "@/lib/i18n/locales";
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
  const greeting = (
    <h1 className="flex items-center gap-2 text-lg font-semibold text-ink">
      <span aria-hidden="true" className="text-blush">♥</span>{fill(hello, { name: first })}
    </h1>
  );
  return (
    <AppShell locale={lang} user={{ id: user.id, name: user.name, role: user.role, avatarUrl: user.avatarUrl }} active="home" topLeft={greeting}>
    <div className="mx-auto max-w-4xl px-4 pb-16 pt-4 lg:px-8 lg:pt-2">
      {/* Sur mobile, pas de barre du haut : la salutation reste en haut du contenu. */}
      <div className="lg:hidden">{greeting}</div>

      {vue !== "listes" && <Topics lang={lang} />}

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

function fromPrice(categoryId: string): number {
  const prices = ITEMS.filter((i) => i.category === categoryId && i.price[0] > 0).map((i) => i.price[0]);
  return prices.length ? Math.min(...prices) : 0;
}

/** Les sujets, comme sur l'accueil du site : un clic lance une nouvelle liste avec ce sujet déjà choisi. */
function Topics({ lang }: { lang: "fr" | "ar" | "en" }) {
  const title = { fr: "Qu’est-ce qu’on prépare\npour bébé ?", en: "What are we getting\nready for baby?", ar: "شنو غادي نوجدو\nللبيبي؟" }[lang];
  const subtitle = {
    fr: "Choisis un sujet : on te propose les bons produits, et la famille offre le reste.",
    en: "Pick a topic: we suggest the right products, and the family gifts the rest.",
    ar: "ختاري موضوع: كنقترحو عليك الحوايج المزيانين، والعائلة تهدي الباقي.",
  }[lang];
  return (
    <section className="mt-8 lg:mt-10">
      <div className="mx-auto max-w-3xl text-center">
        <h2 className="display whitespace-pre-line text-3xl sm:text-5xl">{title}</h2>
        <p className="mx-auto mt-3 max-w-xl text-balance text-ink-soft sm:text-lg">{subtitle}</p>
      </div>
      <ul className="mt-10 grid grid-cols-3 gap-x-2 gap-y-4 sm:grid-cols-4 lg:grid-cols-6">
        {CATEGORIES.map((c) => {
          const price = fromPrice(c.id);
          return (
            <li key={c.id}>
              <Link
                href={`/${lang}/quiz?sujet=${c.id}`}
                className="group relative flex h-full flex-col items-center rounded-[var(--radius-card)] px-1 py-3 text-center transition hover:bg-surface/70"
              >
                {c.id === "anniversaire" && (
                  <span className="absolute end-1 top-1 rounded-full bg-ink px-1.5 py-0.5 text-[0.65rem] font-semibold text-canvas">{HOME.newBadge[lang]}</span>
                )}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/illus/${c.id}.webp`} alt="" width={96} height={96} className="size-16 transition-transform duration-300 group-hover:scale-110 sm:size-20" />
                <span className="mt-2 text-sm font-semibold leading-snug text-ink">{c.name[lang]}</span>
                {price > 0 && <span className="mt-0.5 text-xs text-muted">{HOME.fromPrice[lang]} {formatMad(price, lang)}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
