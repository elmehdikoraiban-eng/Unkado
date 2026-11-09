import type React from "react";
import Link from "@/components/Link";
import { OCCASIONS, type Locale } from "@mamanona/shared";

const TEXT = {
  title: { fr: "Qu’est-ce qu’on fête ?", en: "What are we celebrating?", ar: "شنو كنحتافلو؟" },
  subtitle: {
    fr: "Crée ta liste de cadeaux, partage-la en story ou sur WhatsApp : tes proches t’offrent ce que tu veux vraiment.",
    en: "Make your gift list, share it in a story or on WhatsApp: your loved ones give you what you really want.",
    ar: "ديري الليستة ديال الهدايا، بارطاجيها فالستوري ولا فالواتساب: الحباب يهديو ليك اللي بغيتي بصح.",
  },
  steps: [
    { color: "bg-blush-soft text-blush", label: { fr: "Choisis tes cadeaux", en: "Pick your gifts", ar: "ختاري الهدايا" } },
    { color: "bg-lilac-soft text-lilac", label: { fr: "Partage ta liste", en: "Share your list", ar: "بارطاجي الليستة" } },
    { color: "bg-brand-soft text-brand", label: { fr: "Tes proches offrent", en: "Loved ones give", ar: "الحباب كيهديو" } },
  ],
} as const;

/** Accueil : on choisit d'abord l'occasion. Chaque carte ouvre la page de l'occasion, avec ses sujets. */
export function Occasions({ lang, as: H = "h2" }: { lang: Locale; as?: "h1" | "h2" }) {
  return (
    // Centré dans la hauteur de l'écran (moins la barre du haut), comme les sujets.
    <section className="flex min-h-[calc(100dvh-3.5rem)] flex-col justify-center py-6 lg:min-h-[calc(100dvh-4rem)]">
      <div className="mx-auto max-w-3xl text-center">
        <H className="display text-3xl sm:text-5xl">{TEXT.title[lang]}</H>
        <p className="mx-auto mt-3 max-w-xl text-balance text-ink-soft sm:text-lg">{TEXT.subtitle[lang]}</p>
      </div>
      <ul className="mt-8 grid grid-cols-4 gap-x-1 gap-y-3 sm:mt-10 sm:gap-x-3 sm:gap-y-5">
        {OCCASIONS.map((o, i) => (
          <li key={o.id} className="anim-rise" style={{ "--i": i } as React.CSSProperties}>
            <Link
              href={`/${lang}/${o.slug}`}
              className="group relative flex h-full flex-col items-center rounded-[var(--radius-card)] px-1 py-3 text-center transition hover:bg-surface/70"
            >
              <img src={o.icon} alt="" width={96} height={96} className="anim-sway size-16 sm:size-24" />
              <span className="mt-2 text-sm font-semibold leading-snug text-ink sm:text-base">{o.name[lang]}</span>
              <span className="mt-0.5 hidden text-xs text-muted sm:block">{o.hint[lang]}</span>
            </Link>
          </li>
        ))}
      </ul>
      <ol className="mx-auto mt-8 flex flex-wrap justify-center gap-2 sm:mt-10 sm:gap-3">
        {TEXT.steps.map((s, i) => (
          <li key={i} className="flex items-center gap-2 rounded-full border border-line bg-surface py-1.5 pe-3.5 ps-1.5 text-sm font-semibold text-ink-soft">
            <span className={`flex size-6 items-center justify-center rounded-full text-xs font-bold ${s.color}`}>{i + 1}</span>
            {s.label[lang]}
          </li>
        ))}
      </ol>
    </section>
  );
}
