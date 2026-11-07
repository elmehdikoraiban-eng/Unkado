import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CATEGORIES, ITEMS } from "@/lib/catalog";
import { GUIDES } from "@/lib/guides";
import { HOME } from "@/lib/home";
import { formatMad, isLocale } from "@/lib/i18n/locales";

/** Fonds doux qui remplacent les photos produits : un ton par carte, en rotation. */
const TONES = ["bg-[#efe6dd]", "bg-[#e7ebdc]", "bg-[#f4e6e1]", "bg-[#ece5f0]", "bg-[#f3ece0]", "bg-[#e3ebe7]"];

function fromPrice(categoryId: string): number {
  const prices = ITEMS.filter((i) => i.category === categoryId && i.price[0] > 0).map((i) => i.price[0]);
  return prices.length ? Math.min(...prices) : 0;
}

export default async function Home({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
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

      {/* Comment ça marche. */}
      <section className="mx-auto max-w-5xl px-4 py-16 text-center">
        <h2 className="display text-4xl sm:text-5xl">{h.howTitle[lang]}</h2>
        <p className="mx-auto mt-4 max-w-lg text-ink-soft">{h.howText[lang]}</p>
        <ol className="mx-auto mt-10 grid max-w-md gap-6 sm:max-w-none sm:grid-cols-3 sm:gap-10">
          {h.steps.map((s) => (
            <li key={s.n} className="flex items-center gap-5 text-start sm:flex-col sm:gap-0 sm:text-center">
              <div className="relative size-28 shrink-0 overflow-hidden rounded-full sm:size-44">
                <Image src={s.img} alt={s.alt[lang]} fill sizes="176px" className="object-cover" />
              </div>
              <div>
                <p className="display text-3xl text-blush sm:mt-4 sm:text-4xl">{s.n}</p>
                <h3 className="mt-1 text-lg font-semibold sm:mt-2 sm:text-xl">{s.title[lang]}</h3>
                <p className="mt-1 max-w-[16rem] text-ink-soft sm:mx-auto">{s.text[lang]}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Catégories : petite illustration sans cadre, nom et prix juste à côté. */}
      <section className="mx-auto max-w-5xl px-4 py-16">
        <h2 className="display text-center text-4xl sm:text-5xl">{h.catTitle[lang]}</h2>
        <ul className="mx-auto mt-12 grid max-w-4xl grid-cols-2 gap-x-4 gap-y-6 sm:gap-x-8 lg:grid-cols-3">
          {CATEGORIES.map((c) => {
            const price = fromPrice(c.id);
            return (
              <li key={c.id}>
                <Link href={`/${lang}/quiz`} className="group flex items-center gap-2 sm:gap-4">
                  <Image src={`/illus/${c.id}.webp`} alt="" width={96} height={96} className="size-16 shrink-0 [mask-image:radial-gradient(closest-side,black_78%,transparent)] transition-transform sm:size-24 duration-300 group-hover:scale-110" />
                  <div>
                    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.95rem] leading-snug text-ink sm:text-lg">
                      {c.name[lang]}
                      {c.id === "sbou3" && <span className="rounded-full bg-ink px-2 py-0.5 text-xs text-canvas">{h.newBadge[lang]}</span>}
                    </p>
                    {price > 0 && <p className="mt-0.5 text-sm text-muted">{h.fromPrice[lang]} {formatMad(price, lang)}</p>}
                  </div>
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
