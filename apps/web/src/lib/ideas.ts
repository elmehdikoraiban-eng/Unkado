import { ITEMS, OCCASIONS, type Locale } from "@mamanona/shared";
import type { IdeaOccasion } from "@/components/GiftIdeas";

/** Textes de la page « Idées de cadeaux » (liste des occasions et page de chaque occasion). */
export const IDEAS_TEXT = {
  title: { fr: "Idées de cadeaux", en: "Gift ideas", ar: "أفكار ديال الهدايا" },
  intro: {
    fr: "Choisis l’occasion pour voir des idées de cadeaux avec leurs prix au Maroc.",
    en: "Pick the occasion to see gift ideas with their prices in Morocco.",
    ar: "ختاري المناسبة باش تشوفي أفكار ديال الهدايا بالأثمنة ديالها فالمغرب.",
  },
  approx: { fr: "Prix indicatifs au Maroc, en dirhams.", en: "Indicative prices in Morocco, in dirhams.", ar: "أثمنة تقريبية فالمغرب، بالدرهم." },
  start: { fr: "Créer ma liste", en: "Create my list", ar: "ديري الليستة ديالك" },
} as const;


/** Idées de chaque occasion, en données simples pour la page (prix moyen, illustration, essentiel ou non). */
export function ideasData(lang: Locale): IdeaOccasion[] {
  return OCCASIONS.map((o) => ({
    id: o.id,
    name: o.name[lang],
    icon: o.icon,
    items: ITEMS.filter((i) => (o.topics as readonly string[]).includes(i.category) && i.price[1] > 0).map((i) => ({
      id: i.id, name: i.name[lang], emoji: i.emoji, image: i.image ?? null, price: i.price[1], cat: i.category, must: i.priority === "must",
    })),
  }));
}
