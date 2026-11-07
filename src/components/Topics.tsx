import Link from "next/link";
import { CATEGORIES, ITEMS } from "@/lib/catalog";
import { HOME } from "@/lib/home";
import { formatMad, type Locale } from "@/lib/i18n/locales";

/** Accueil de l'espace : le titre et les 12 sujets, sans cadre. Utilisé connecté et visiteur. */
function fromPrice(categoryId: string): number {
  const prices = ITEMS.filter((i) => i.category === categoryId && i.price[0] > 0).map((i) => i.price[0]);
  return prices.length ? Math.min(...prices) : 0;
}

/** Les sujets, comme sur l'accueil du site : un clic lance une nouvelle liste avec ce sujet déjà choisi. */
export function Topics({ lang, as: H = "h2" }: { lang: Locale; as?: "h1" | "h2" }) {
  const title = { fr: "Qu’est-ce qu’on prépare\npour bébé ?", en: "What are we getting\nready for baby?", ar: "شنو غادي نوجدو\nللبيبي؟" }[lang];
  const subtitle = {
    fr: "Choisis un sujet : on te propose les bons produits, et la famille offre le reste.",
    en: "Pick a topic: we suggest the right products, and the family gifts the rest.",
    ar: "ختاري موضوع: كنقترحو عليك الحوايج المزيانين، والعائلة تهدي الباقي.",
  }[lang];
  return (
    // Tient dans l'écran sans défiler : hauteur de l'écran moins la barre du haut, contenu centré, tailles qui suivent la hauteur.
    <section className="flex h-[calc(100dvh-3.5rem)] flex-col justify-center overflow-hidden py-[2vh] lg:h-[calc(100dvh-4rem)]">
      <div className="mx-auto max-w-3xl text-center">
        <H className="display whitespace-pre-line text-[clamp(1.5rem,min(5.4vh,8vw),3rem)]">{title}</H>
        <p className="mx-auto mt-[1.2vh] max-w-xl text-balance text-[clamp(0.85rem,2.1vh,1.125rem)] text-ink-soft">{subtitle}</p>
      </div>
      <ul className="mt-[clamp(0.75rem,4vh,2.5rem)] grid grid-cols-3 gap-x-2 gap-y-[0.5vh] sm:grid-cols-4 lg:grid-cols-6 [@media(max-height:720px)]:grid-cols-4 [@media(max-height:720px)_and_(min-width:1024px)]:grid-cols-6">
        {CATEGORIES.map((c) => {
          const price = fromPrice(c.id);
          return (
            <li key={c.id}>
              <Link
                href={`/${lang}/quiz?sujet=${c.id}`}
                className="group relative flex h-full flex-col items-center rounded-[var(--radius-card)] px-1 py-[1vh] text-center transition hover:bg-surface/70"
              >
                {c.id === "anniversaire" && (
                  <span className="absolute end-1 top-1 rounded-full bg-ink px-1.5 py-0.5 text-[0.65rem] font-semibold text-canvas">{HOME.newBadge[lang]}</span>
                )}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/illus/${c.id}.webp`} alt="" width={96} height={96} className="size-[clamp(2.5rem,min(8vh,18vw),5rem)] transition-transform duration-300 group-hover:scale-110" />
                <span className="mt-[0.8vh] text-[clamp(0.72rem,1.75vh,0.875rem)] font-semibold leading-snug text-ink">{c.name[lang]}</span>
                {price > 0 && <span className="mt-0.5 text-[clamp(0.65rem,1.5vh,0.75rem)] text-muted">{HOME.fromPrice[lang]} {formatMad(price, lang)}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
