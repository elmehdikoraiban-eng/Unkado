import type React from "react";
import Link from "@/components/Link";
import { BABY_CATEGORIES, ITEMS } from "@mamanona/shared";
import { HOME } from "@/lib/home";
import { formatMad, type Locale } from "@mamanona/shared";

/** Accueil de l'espace : le titre et les 12 sujets, sans cadre. Utilisé connecté et visiteur. */
function fromPrice(categoryId: string): number {
  const prices = ITEMS.filter((i) => i.category === categoryId && i.price[0] > 0).map((i) => i.price[0]);
  return prices.length ? Math.min(...prices) : 0;
}

/** Les sujets, comme sur l'accueil du site : un clic lance une nouvelle liste avec ce sujet déjà choisi. */
export function Topics({ lang, as: H = "h2" }: { lang: Locale; as?: "h1" | "h2" }) {
  const title = { fr: "Qu’est-ce qu’on prépare\npour bébé ?", en: "What are we getting\nready for baby?", ar: "شنو غادي نوجدو\nللبيبي؟" }[lang];
  const subtitle = {
    fr: "Choisis un sujet : on te propose les bons produits, et ta famille te les offre.",
    en: "Pick a topic: we suggest the right products, and your family gives them to you.",
    ar: "ختاري موضوع: كنقترحو عليك الحوايج المزيانين، والعائلة كتهديهم ليك.",
  }[lang];
  return (
    // Centré dans la hauteur de l'écran (moins la barre du haut), tailles fixes.
    <section className="flex min-h-[calc(100dvh-3.5rem)] flex-col justify-center py-6 lg:min-h-[calc(100dvh-4rem)]">
      <div className="mx-auto max-w-3xl text-center">
        <H className="display whitespace-pre-line text-3xl sm:text-5xl">{title}</H>
        <p className="mx-auto mt-3 max-w-xl text-balance text-ink-soft sm:text-lg">{subtitle}</p>
      </div>
      <ul className="mt-8 grid grid-cols-4 gap-x-1 gap-y-2 sm:mt-10 sm:gap-x-2 sm:gap-y-4 lg:grid-cols-6">
        {BABY_CATEGORIES.map((c, i) => {
          const price = fromPrice(c.id);
          return (
            <li key={c.id} className="anim-rise" style={{ "--i": i } as React.CSSProperties}>
              <Link
                href={`/${lang}/quiz?sujet=${c.id}`}
                className="group relative flex h-full flex-col items-center rounded-[var(--radius-card)] px-1 py-3 text-center transition hover:bg-surface/70"
              >
                {c.id === "anniversaire" && (
                  <span className="absolute end-1 top-1 rounded-full bg-ink px-1.5 py-0.5 text-[0.65rem] font-semibold text-canvas">{HOME.newBadge[lang]}</span>
                )}
                <img src={`/illus/${c.id}.webp`} alt="" width={96} height={96} className={`anim-sway size-16 sm:size-20 ${c.id === "sommeil" ? "anim-breathe" : ""}`} />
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
