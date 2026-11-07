import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CATEGORIES, ITEMS } from "@/lib/catalog";
import { GUIDES } from "@/lib/guides";
import { HOME } from "@/lib/home";
import { formatMad, isLocale } from "@/lib/i18n/locales";
import { messages } from "@/lib/i18n/messages";

/** Fonds doux qui remplacent les photos produits : un ton par carte, en rotation. */
const TONES = ["bg-[#efe6dd]", "bg-[#e7ebdc]", "bg-[#f4e6e1]", "bg-[#ece5f0]", "bg-[#f3ece0]", "bg-[#e3ebe7]"];

function fromPrice(categoryId: string): number {
  const prices = ITEMS.filter((i) => i.category === categoryId && i.price[0] > 0).map((i) => i.price[0]);
  return prices.length ? Math.min(...prices) : 0;
}

export default async function Home({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = messages(lang);
  const h = HOME;
  const guidesHref = (slug: string) => `/fr/guides/${slug}`;

  return (
    <>
      {/* Hero : la question qui parle à la maman, un seul bouton, et la main de bébé qui vient le chercher. */}
      <section className="relative overflow-hidden bg-canvas">
        <div className="relative z-10 mx-auto max-w-4xl px-4 pt-14 text-center sm:pt-24">
          <h1 className="display mx-auto whitespace-pre-line text-[2.5rem] text-ink sm:text-6xl lg:text-7xl">{h.heroTitle[lang]}</h1>
          <p className="mx-auto mt-5 whitespace-pre-line text-lg text-ink-soft sm:text-xl">{h.heroText[lang]}</p>
          <Link href={`/${lang}/quiz`} className="btn-pill btn-sage mt-7 !text-white">{h.heroCta[lang]}</Link>
        </div>
        {/* Le bout du doigt (46 % de la largeur de la photo) tombe pile au centre de l'écran, sous le bouton. */}
        <div className="relative ms-[-9.5vw] -mt-[calc(4vw+16px)] aspect-[1792/708] w-[130vw] [mask-composite:intersect] [mask-image:linear-gradient(to_right,transparent,black_28%,black_55%,transparent_92%),linear-gradient(to_bottom,transparent,black_7%,black_65%,transparent_95%)] rtl:[mask-image:linear-gradient(to_left,transparent,black_28%,black_55%,transparent_92%),linear-gradient(to_bottom,transparent,black_7%,black_65%,transparent_95%)] sm:ms-[17.9vw] sm:-mt-[calc(2.15vw+20px)] sm:w-[70vw]">
          <Image
            src="/hero-bebe.webp"
            alt={h.heroAlt[lang]}
            fill
            priority
            unoptimized
            sizes="130vw"
            className="object-cover rtl:-scale-x-100"
          />
        </div>
        <div aria-hidden="true" className="h-12 bg-gradient-to-b from-transparent to-canvas" />
      </section>

      {/* Bande de photos qui défile doucement, sans fin (pause au survol). */}
      <section aria-label={t.featuresTitle} className="overflow-hidden pb-16" dir="ltr">
        <ul className="marquee flex w-max gap-3">
          {[...h.benefits, ...h.benefits].map((b, i) => {
            const copy = i >= h.benefits.length;
            return (
              <li key={i} aria-hidden={copy || undefined} className="relative aspect-[4/5] w-[68vw] max-w-[340px] shrink-0 overflow-hidden rounded-[var(--radius-card)] sm:w-[300px]">
                <Image src={b.img} alt={copy ? "" : b.alt[lang]} fill sizes="(min-width: 640px) 300px, 68vw" quality={85} className="object-cover" />
                <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/45 to-transparent" />
                <p dir={lang === "ar" ? "rtl" : "ltr"} className="display absolute inset-x-5 bottom-5 text-2xl text-white sm:text-3xl">{b.title[lang]}</p>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Gardé / Retiré : l'utile contre l'encombrant. */}
      <section className="mx-auto max-w-4xl px-4 py-16 text-center">
        <h2 className="display text-4xl sm:text-5xl">{h.sortTitle[lang]}</h2>
        <p className="mx-auto mt-4 max-w-lg text-ink-soft">{h.sortText[lang]}</p>
        <div className="mx-auto mt-10 grid max-w-3xl overflow-hidden rounded-[var(--radius-card)] border border-line bg-gradient-to-b from-surface to-sand text-start shadow-[0_30px_60px_-30px_rgba(74,60,54,0.35)] sm:grid-cols-2">
          <div className="p-6 sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">{h.keptLabel[lang]}</p>
            <ul className="mt-4 divide-y divide-line">
              {h.kept.map((k) => (
                <li key={k.fr} className="py-3 text-lg text-ink">{k[lang]}</li>
              ))}
            </ul>
          </div>
          <div className="border-t border-line p-6 sm:border-s sm:border-t-0 sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">{h.removedLabel[lang]}</p>
            <ul className="mt-4 divide-y divide-line">
              {h.removed.map((r) => (
                <li key={r.fr} className="py-3 text-lg text-muted line-through decoration-1">{r[lang]}</li>
              ))}
            </ul>
          </div>
        </div>
        <Link href={guidesHref("liste-de-naissance-maroc")} className="btn-pill btn-sage mt-10">{h.sortCta[lang]}</Link>
      </section>

      {/* Comment ça marche. */}
      <section className="mx-auto max-w-5xl px-4 py-16 text-center">
        <h2 className="display text-4xl sm:text-5xl">{h.howTitle[lang]}</h2>
        <p className="mx-auto mt-4 max-w-lg text-ink-soft">{h.howText[lang]}</p>
        <ol className="mt-12 grid gap-10 sm:grid-cols-3">
          {h.steps.map((s) => (
            <li key={s.n}>
              <p className="display text-5xl text-blush">{s.n}</p>
              <h3 className="mt-3 text-xl font-semibold">{s.title[lang]}</h3>
              <p className="mx-auto mt-2 max-w-[16rem] text-ink-soft">{s.text[lang]}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Catégories, présentées comme une grille de boutique. */}
      <section className="mx-auto max-w-5xl px-4 py-16">
        <h2 className="display text-center text-4xl sm:text-5xl">{h.catTitle[lang]}</h2>
        <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4">
          {CATEGORIES.map((c, i) => {
            const price = fromPrice(c.id);
            return (
              <li key={c.id}>
                <Link href={`/${lang}/quiz`} className="group block">
                  <div className={`relative flex aspect-square items-center justify-center overflow-hidden rounded-[6px] ${TONES[i % TONES.length]}`}>
                    {c.id === "sbou3" && <span className="absolute start-0 top-0 bg-ink px-2.5 py-1 text-xs text-canvas">{h.newBadge[lang]}</span>}
                    <span aria-hidden="true" className="text-6xl transition-transform duration-300 group-hover:scale-110">{c.emoji}</span>
                  </div>
                  <p className="mt-3 text-ink-soft">{c.name[lang]}</p>
                  {price > 0 && <p className="mt-1 text-sm text-muted">{h.fromPrice[lang]} {formatMad(price, lang)}</p>}
                </Link>
              </li>
            );
          })}
        </ul>
        <div className="mt-10 text-center">
          <Link href={`/${lang}/quiz`} className="btn-pill btn-ghost">{h.seeAll[lang]}</Link>
        </div>
      </section>

      {/* Guides : le blog SEO. */}
      <section className="mx-auto max-w-5xl px-4 py-16">
        <h2 className="display text-center text-4xl sm:text-5xl">{h.editTitle[lang]}</h2>
        <ul className="mt-10 grid gap-8 sm:grid-cols-3">
          {GUIDES.map((g, i) => (
            <li key={g.slug}>
              <Link href={guidesHref(g.slug)} hrefLang="fr" className="group block">
                <div className={`flex aspect-[4/3] items-center justify-center rounded-[var(--radius-card)] ${TONES[(i + 2) % TONES.length]}`}>
                  <span aria-hidden="true" className="text-6xl transition-transform duration-300 group-hover:scale-110">{g.emoji}</span>
                </div>
                <div className="px-2">
                  <h3 className="mt-5 line-clamp-3 text-xl leading-snug text-ink group-hover:text-brand" lang="fr" dir="ltr">{g.title}</h3>
                  <p className="mt-2 line-clamp-3 text-sm text-muted" lang="fr" dir="ltr">{g.description}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* FAQ en accordéon. */}
      <section className="mx-auto max-w-2xl px-4 py-16">
        <h2 className="text-2xl font-medium">{h.faqTitle[lang]}</h2>
        <div className="mt-6 border-t border-blush">
          {h.faq.map((f) => (
            <details key={f.q.fr} className="group border-b border-blush">
              <summary className="flex items-center justify-between gap-4 py-5 text-ink">
                <span>{f.q[lang]}</span>
                <span aria-hidden="true" className="faq-plus text-xl text-muted transition-transform">+</span>
              </summary>
              <p className="pb-5 text-ink-soft">{f.a[lang]}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Bande finale sauge. */}
      <section className="mt-8 bg-pistache px-4 py-20 text-center text-[#2f3523]">
        <h2 className="display mx-auto max-w-3xl text-4xl sm:text-5xl">{h.bandTitle[lang]}</h2>
        <p className="mt-4">{h.bandText[lang]}</p>
        <Link href={`/${lang}/quiz`} className="btn-pill mt-8 rounded-[4px] bg-canvas px-8 text-ink hover:bg-surface">{h.bandCta[lang]}</Link>
      </section>
    </>
  );
}
