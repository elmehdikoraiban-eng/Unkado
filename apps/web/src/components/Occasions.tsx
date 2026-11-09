import type React from "react";
import Link from "@/components/Link";
import type { Locale } from "@mamanona/shared";
import { OCCASIONS } from "@/lib/occasions";

/** Aperçu « plateforme générale » : l'accueil propose d'abord l'occasion, bébé n'est plus qu'une des cartes. */
export function Occasions({ lang, as: H = "h2" }: { lang: Locale; as?: "h1" | "h2" }) {
  const title = { fr: "Qu’est-ce qu’on fête ?", en: "What are we celebrating?", ar: "شنو كنحتافلو؟" }[lang];
  const subtitle = {
    fr: "Crée ta liste de cadeaux, partage-la en story ou sur WhatsApp : tes proches t’offrent ce que tu veux vraiment.",
    en: "Make your gift list, share it in a story or on WhatsApp: your loved ones give you what you really want.",
    ar: "دير الليستة ديال الهدايا، بارطاجيها فالستوري ولا فالواتساب: الحباب يهديو ليك اللي بغيتي بصح.",
  }[lang];
  const steps = [
    { n: 1, color: "bg-blush-soft text-blush", label: { fr: "Choisis tes cadeaux", en: "Pick your gifts", ar: "ختار الهدايا" }[lang] },
    { n: 2, color: "bg-lilac-soft text-lilac", label: { fr: "Partage en story", en: "Share in a story", ar: "بارطاجي فالستوري" }[lang] },
    { n: 3, color: "bg-brand-soft text-brand", label: { fr: "Tes proches offrent", en: "Loved ones give", ar: "الحباب كيهديو" }[lang] },
  ];
  return (
    <section className="flex min-h-[calc(100dvh-3.5rem)] flex-col justify-center py-6 lg:min-h-[calc(100dvh-4rem)]">
      <div className="mx-auto max-w-3xl text-center">
        <H className="display text-3xl sm:text-5xl">{title}</H>
        <p className="mx-auto mt-3 max-w-xl text-balance text-ink-soft sm:text-lg">{subtitle}</p>
      </div>
      <ul className="mt-8 grid grid-cols-4 gap-x-1 gap-y-3 sm:mt-10 sm:gap-x-3 sm:gap-y-5">
        {OCCASIONS.map((o, i) => (
          <li key={o.id} className="anim-rise" style={{ "--i": i } as React.CSSProperties}>
            <Link
              href={o.id === "naissance" ? `/${lang}/bebe` : `/${lang}/quiz?occasion=${o.id}`}
              className="group relative flex h-full flex-col items-center rounded-[var(--radius-card)] px-1 py-3 text-center transition hover:bg-surface/70"
            >
              {o.id === "naissance" && (
                <span className="absolute end-1 top-1 rounded-full bg-ink px-1.5 py-0.5 text-[0.65rem] font-semibold text-canvas">{{ fr: "Dispo", en: "Live", ar: "متوفر" }[lang]}</span>
              )}
              <img src={o.icon} alt="" width={96} height={96} className="anim-sway size-16 sm:size-24" />
              <span className="mt-2 text-sm font-semibold leading-snug text-ink sm:text-base">{o.name[lang]}</span>
              <span className="mt-0.5 hidden text-xs text-muted sm:block">{o.hint[lang]}</span>
            </Link>
          </li>
        ))}
      </ul>
      <ol className="mx-auto mt-8 flex flex-wrap justify-center gap-2 sm:mt-10 sm:gap-3">
        {steps.map((s) => (
          <li key={s.n} className="flex items-center gap-2 rounded-full border border-line bg-surface py-1.5 pe-3.5 ps-1.5 text-sm font-semibold text-ink-soft">
            <span className={`flex size-6 items-center justify-center rounded-full text-xs font-bold ${s.color}`}>{s.n}</span>
            {s.label}
          </li>
        ))}
      </ol>
    </section>
  );
}
