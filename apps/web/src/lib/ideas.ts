import { CATEGORIES, ITEMS, OCCASIONS, type Locale } from "@mamanona/shared";

/** Données simples d'une idée de cadeau (prix moyen, illustration, essentielle ou non). */
export type IdeaItem = { id: string; name: string; emoji: string; image: string | null; price: number; cat: string; must: boolean };
/** Un thème de l'article : titre, phrase d'introduction et ses idées (essentielles d'abord, puis par prix). */
export type IdeaSection = { id: string; emoji: string; name: string; intro: string; items: IdeaItem[] };
/** Un article « Idées de cadeaux » par occasion. */
export type IdeaArticle = { id: string; name: string; icon: string; intro: string; sections: IdeaSection[]; count: number; min: number; max: number; minutes: number };

/** Textes des pages « Idées de cadeaux » (liste des articles et article de chaque occasion). */
export const IDEAS_TEXT = {
  title: { fr: "Idées de cadeaux", en: "Gift ideas", ar: "أفكار ديال الهدايا" },
  intro: {
    fr: "Nos idées de cadeaux pour chaque occasion, classées par thème, avec leurs prix au Maroc.",
    en: "Our gift ideas for every occasion, sorted by theme, with their prices in Morocco.",
    ar: "الأفكار ديالنا ديال الهدايا لكل مناسبة، مرتبين بالموضوع، بالأثمنة ديالهم فالمغرب.",
  },
  articleTitle: { fr: "{n} idées de cadeaux : {name}", en: "{n} gift ideas: {name}", ar: "{n} فكرة ديال الهدايا: {name}" },
  meta: { fr: "{n} idées · de {min} à {max}", en: "{n} ideas · {min} to {max}", ar: "{n} فكرة · من {min} حتى {max}" },
  read: { fr: "Lire l’article", en: "Read the article", ar: "قري المقال" },
  summary: { fr: "Au sommaire", en: "In this article", ar: "فهاد المقال" },
  must: { fr: "Essentiel", en: "Essential", ar: "ضروري" },
  add: { fr: "Ajouter à ma liste", en: "Add to my list", ar: "زيديها لليستة" },
  ctaTitle: { fr: "Tu as trouvé des idées ?", en: "Found some ideas?", ar: "لقيتي شي أفكار؟" },
  ctaText: {
    fr: "Crée ta liste en quelques questions, partage-la sur WhatsApp, et tes proches t’offrent ce qui te fait plaisir.",
    en: "Create your list in a few questions, share it on WhatsApp, and your loved ones give you what you want.",
    ar: "ديري الليستة ديالك فشي أسئلة، بارطاجيها فالواتساب، والحباب يهديوك اللي بغيتي.",
  },
  start: { fr: "Créer ma liste", en: "Create my list", ar: "ديري الليستة ديالك" },
  others: { fr: "Autres occasions", en: "Other occasions", ar: "مناسبات أخرى" },
  approx: { fr: "Prix indicatifs au Maroc, en dirhams.", en: "Indicative prices in Morocco, in dirhams.", ar: "أثمنة تقريبية فالمغرب، بالدرهم." },
} as const;

/** Un article par occasion : les idées rangées par thème, comme un billet de blog. */
export function ideaArticles(lang: Locale): IdeaArticle[] {
  return OCCASIONS.map((o) => {
    const sections = (o.topics as readonly string[]).flatMap((topic) => {
      const cat = CATEGORIES.find((c) => c.id === topic);
      const items = ITEMS.filter((i) => i.category === topic && i.price[1] > 0)
        .map((i) => ({ id: i.id, name: i.name[lang], emoji: i.emoji, image: i.image ?? null, price: i.price[1], cat: i.category, must: i.priority === "must" }))
        .sort((a, b) => Number(b.must) - Number(a.must) || a.price - b.price);
      return cat && items.length ? [{ id: cat.id, emoji: cat.emoji, name: cat.name[lang], intro: cat.intro[lang], items }] : [];
    });
    const prices = sections.flatMap((s) => s.items.map((i) => i.price));
    const count = prices.length;
    return { id: o.id, name: o.name[lang], icon: o.icon, intro: o.intro[lang], sections, count, min: Math.min(...prices), max: Math.max(...prices), minutes: Math.max(2, Math.round(count / 8)) };
  });
}
