import type React from "react";
import Link from "@/components/Link";
import { CATEGORIES, ITEMS, occasionOf, type OccasionId } from "@mamanona/shared";
import { HOME } from "@/lib/home";
import { formatMad, type Locale } from "@mamanona/shared";

/** Accueil de l'espace : le titre et les 12 sujets, sans cadre. Utilisé connecté et visiteur. */
function fromPrice(categoryId: string): number {
  const prices = ITEMS.filter((i) => i.category === categoryId && i.price[0] > 0).map((i) => i.price[0]);
  return prices.length ? Math.min(...prices) : 0;
}

/** Les sujets d'une occasion (bébé par défaut) : un clic lance une nouvelle liste avec cette occasion et ce sujet déjà choisis. */
export function Topics({ lang, occasion = "naissance", as: H = "h2", children }: { lang: Locale; occasion?: OccasionId; as?: "h1" | "h2"; children?: React.ReactNode }) {
  const occ = occasionOf(occasion);
  const title = occ.title[lang];
  const subtitle = occ.intro[lang];
  const topics = occ.topics.map((id) => CATEGORIES.find((c) => c.id === id)!);
  return (
    // Centré dans la hauteur, un peu remonté (comme Google) ; sur téléphone, 4 colonnes compactes pour que tous les sujets se voient sans défiler.
    <section className={`flex min-h-[calc(100dvh-3.5rem)] flex-col lg:min-h-[calc(100dvh-4rem)] lg:pb-[20vh] ${topics.length > 6 ? "justify-center pb-14 pt-4 sm:py-3 sm:pt-4" : "justify-center pt-4 pb-[26vh]"}`}>
      <div className="mx-auto max-w-3xl text-center">
        <H className="page-title whitespace-pre-line">{title}</H>
        <p className="page-sub mx-auto max-w-xl text-balance">{subtitle}</p>
        {children}
      </div>
      <ul className={`${topics.length > 6 ? "mt-6 gap-x-0" : "mt-8 gap-x-1"} gap-y-2 sm:mt-10 sm:gap-x-2 sm:gap-y-4 ${topics.length > 6 ? "flex flex-wrap justify-center gap-y-3 [&>li]:w-1/4 sm:grid sm:grid-cols-4 sm:gap-y-4 sm:[&>li]:w-auto lg:grid-cols-6" : `flex flex-wrap justify-center [&>li]:w-1/3 sm:[&>li]:w-40 ${topics.length === 6 ? "sm:mx-auto sm:max-w-[31rem]" : ""}`}`}>
        {topics.map((c, i) => {
          const price = fromPrice(c.id);
          return (
            <li key={c.id} className="anim-rise" style={{ "--i": i } as React.CSSProperties}>
              <Link
                href={`/${lang}/quiz?occasion=${occ.id}&sujet=${c.id}`}
                className="group relative flex h-full flex-col items-center rounded-[var(--radius-card)] px-0.5 py-1 text-center sm:px-1 sm:py-3 transition hover:bg-surface/70"
              >
                {c.id === "anniversaire" && occ.id === "naissance" && (
                  <span className="absolute end-1 top-1 rounded-full bg-ink px-1.5 py-0.5 text-[0.65rem] font-semibold text-canvas">{HOME.newBadge[lang]}</span>
                )}
                <img src={`/illus/${c.id}.webp`} alt="" width={96} height={96} className={`anim-sway ${topics.length > 6 ? "size-[3.25rem]" : "size-16"} sm:size-20 ${c.id === "sommeil" ? "anim-breathe" : ""}`} />
                <span className={`mt-1 font-semibold text-ink sm:mt-2 sm:text-sm sm:leading-snug ${topics.length > 6 ? "text-[0.8125rem] leading-tight" : "text-sm leading-snug"}`}>{c.name[lang]}</span>
                {price > 0 && <span className={`mt-0.5 text-hint sm:text-[0.8125rem] ${topics.length > 6 ? "text-xs" : "text-[0.8125rem]"}`}>{HOME.fromPrice[lang]} {formatMad(price, lang)}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
