import { BABY_TOPICS, type CategoryId } from "./catalog";
import type { Text } from "./locales";

/**
 * Occasions de la plateforme : chaque liste est créée pour une occasion, qui décide des sujets proposés,
 * des questions posées et des textes (titre, invitation, partage).
 * « naissance » garde tout le parcours bébé d'origine.
 */
export const OCCASION_IDS = ["naissance", "mariage", "fiancailles", "anniversaire", "maison", "aid", "diplome", "autre"] as const;
export type OccasionId = (typeof OCCASION_IDS)[number];

export type Occasion = {
  id: OccasionId;
  /** Illustration de la carte, dans /public. */
  icon: string;
  name: Text;
  /** Petite ligne sous le nom, sur l'accueil et dans le quiz. */
  hint: Text;
  /** Sujets proposés pour cette occasion, dans l'ordre d'affichage. */
  topics: CategoryId[];
  /** Question du nom de la liste et exemple dans le champ. */
  nameTitle: Text;
  namePlaceholder: Text;
  /** Adresse de la page de l'occasion (la même dans les trois langues). */
  slug: string;
  /** Titre (h1) et phrase d'accroche de la page de l'occasion, aussi utilisés pour le référencement. */
  title: Text;
  intro: Text;
  /** Titre de l'onglet et de Google pour la page de l'occasion. */
  seo: Text;
  /** Bouton de la page d'accueil quand c'est la seule occasion ouverte dans l'admin : il lance le questionnaire. */
  cta: Text;
};

const GIFT_TOPICS: CategoryId[] = ["cuisine", "table", "linge", "salon", "electromenager", "bricolage", "voyage", "perso", "etudes", "aid"];

export const OCCASIONS: Occasion[] = [
  {
    id: "naissance", icon: "/illus/eveil.webp", slug: "liste-de-naissance",
    // « Anniversaire » a sa propre occasion : on ne le montre plus aussi dans la naissance (doublon).
    topics: BABY_TOPICS.filter((t) => t !== "anniversaire"),
    cta: { fr: "Créer ma liste de naissance", en: "Start my baby registry", ar: "صاوبي ليستة الزيادة" },
    seo: { fr: "Liste de naissance au Maroc", en: "Baby registry in Morocco", ar: "ليستة الزيادة فالمغرب" },
    title: { fr: "Ta liste de naissance", en: "Your baby registry", ar: "ليستة الزيادة ديالك" },
    intro: { fr: "Choisis un sujet, ta famille offre le reste.", en: "Pick a topic, your family gifts the rest.", ar: "ختاري موضوع، والعائلة تهدي الباقي." },
    name: { fr: "Naissance", en: "New baby", ar: "الزيادة" },
    hint: { fr: "Liste de naissance, Sbou3", en: "Baby registry, Sbou3", ar: "ليستة الزيادة، السبوع" },
    nameTitle: { fr: "Comment s’appelle bébé ?", en: "What is the baby’s name?", ar: "شنو سمية البيبي؟" },
    namePlaceholder: { fr: "Ex. : Yasmine", en: "E.g. Yasmine", ar: "مثلا: ياسمين" },
  },
  {
    id: "mariage", icon: "/occasions/mariage.webp", slug: "liste-de-mariage", topics: ["cuisine", "table", "linge", "salon", "voyage"],
    cta: { fr: "Créer ma liste de mariage", en: "Start my wedding registry", ar: "صاوبي ليستة العرس" },
    seo: { fr: "Liste de mariage au Maroc", en: "Wedding registry in Morocco", ar: "ليستة العرس فالمغرب" },
    title: { fr: "Ta liste de mariage", en: "Your wedding registry", ar: "الليستة ديال العرس" },
    intro: { fr: "Cuisine, linge, salon, voyage de noces : choisis tes cadeaux, partage la liste, tes invités offrent.", en: "Kitchen, linen, living room, honeymoon: pick your gifts, share the list, your guests give.", ar: "الكوزينة، الفراش، الصالون، السفر: ختاري الهدايا، بارطاجي الليستة، والضياف كيهديو." },
    name: { fr: "Mariage", en: "Wedding", ar: "العرس" },
    hint: { fr: "Cuisine, maison, voyage", en: "Kitchen, home, honeymoon", ar: "الكوزينة، الدار، السفر" },
    nameTitle: { fr: "Comment s’appellent les mariés ?", en: "What are the couple’s names?", ar: "شنو سميات العرسان؟" },
    namePlaceholder: { fr: "Ex. : Salma & Youssef", en: "E.g. Salma & Youssef", ar: "مثلا: سلمى ويوسف" },
  },
  {
    id: "fiancailles", icon: "/occasions/fiancailles.webp", slug: "liste-de-fiancailles", topics: ["perso", "table", "salon"],
    cta: { fr: "Créer ma liste de fiançailles", en: "Start my engagement list", ar: "صاوبي ليستة الخطوبة" },
    seo: { fr: "Liste de fiançailles", en: "Engagement gift list", ar: "ليستة الخطوبة" },
    title: { fr: "Ta liste de fiançailles", en: "Your engagement list", ar: "الليستة ديال الخطوبة" },
    intro: { fr: "Bijoux, parfums, belle vaisselle : choisis ce qui te fait plaisir, tes proches s’occupent du reste.", en: "Jewellery, perfume, fine tableware: pick what you love, your loved ones do the rest.", ar: "الذهب، العطور، الماعون الزوين: ختاري اللي عجبك، والحباب يتكلفو بالباقي." },
    name: { fr: "Fiançailles", en: "Engagement", ar: "الخطوبة" },
    hint: { fr: "Bijoux, parfums, maison", en: "Jewellery, perfume, home", ar: "الذهب، العطور، الدار" },
    nameTitle: { fr: "Comment s’appellent les fiancés ?", en: "What are the couple’s names?", ar: "شنو سميات الخطّاب؟" },
    namePlaceholder: { fr: "Ex. : Imane & Karim", en: "E.g. Imane & Karim", ar: "مثلا: إيمان وكريم" },
  },
  {
    id: "anniversaire", icon: "/illus/anniversaire.webp", slug: "liste-anniversaire", topics: ["anniversaire", "perso"],
    cta: { fr: "Créer ma liste d’anniversaire", en: "Start my birthday list", ar: "صاوبي ليستة عيد الميلاد" },
    seo: { fr: "Liste d’anniversaire", en: "Birthday gift list", ar: "ليستة عيد الميلاد" },
    title: { fr: "Ta liste d’anniversaire", en: "Your birthday list", ar: "الليستة ديال عيد الميلاد" },
    intro: { fr: "Pour un enfant ou pour un adulte : une liste claire, et plus de cadeaux en double.", en: "For a child or an adult: a clear list, and no more duplicate gifts.", ar: "لصغير ولا لكبير: ليستة واضحة، وبلا هدايا معاودين." },
    name: { fr: "Anniversaire", en: "Birthday", ar: "عيد الميلاد" },
    hint: { fr: "Enfant ou adulte", en: "Child or adult", ar: "صغير ولا كبير" },
    nameTitle: { fr: "Qui fête son anniversaire ?", en: "Whose birthday is it?", ar: "شكون اللي عندو عيد الميلاد؟" },
    namePlaceholder: { fr: "Ex. : Nadia", en: "E.g. Nadia", ar: "مثلا: نادية" },
  },
  {
    id: "maison", icon: "/occasions/maison.webp", slug: "liste-cremaillere", topics: ["cuisine", "table", "linge", "salon", "electromenager", "bricolage"],
    cta: { fr: "Créer ma liste de crémaillère", en: "Start my housewarming list", ar: "صاوبي ليستة الدار الجديدة" },
    seo: { fr: "Liste de crémaillère", en: "Housewarming gift list", ar: "ليستة الدار الجديدة" },
    title: { fr: "Ta liste de crémaillère", en: "Your housewarming list", ar: "الليستة ديال الدار الجديدة" },
    intro: { fr: "Nouvelle maison ? Cuisine, linge, déco : tes proches t’aident à t’installer.", en: "New home? Kitchen, linen, decor: your loved ones help you settle in.", ar: "دار جديدة؟ الكوزينة، الفراش، الديكور: الحباب كيعاونوك تستقري." },
    name: { fr: "Crémaillère", en: "Housewarming", ar: "الدار الجديدة" },
    hint: { fr: "Nouvelle maison", en: "New home", ar: "دار جديدة" },
    nameTitle: { fr: "Comment appeler cette liste ?", en: "What should this list be called?", ar: "شنو نسميو هاد الليستة؟" },
    namePlaceholder: { fr: "Ex. : Notre maison à Rabat", en: "E.g. Our home in Rabat", ar: "مثلا: الدار ديالنا فالرباط" },
  },
  {
    id: "aid", icon: "/occasions/aid.webp", slug: "liste-aid", topics: ["aid", "perso", "table"],
    cta: { fr: "Créer ma liste pour l’Aïd", en: "Start my Eid list", ar: "صاوبي ليستة العيد" },
    seo: { fr: "Cadeaux de l’Aïd et du Ramadan", en: "Eid and Ramadan gifts", ar: "هدايا العيد ورمضان" },
    title: { fr: "Ta liste pour l’Aïd et le Ramadan", en: "Your Eid and Ramadan list", ar: "الليستة ديال العيد ورمضان" },
    intro: { fr: "Tenues, gâteaux, jouets pour les enfants : une liste pour gâter toute la famille.", en: "Outfits, pastries, toys for the kids: one list to spoil the whole family.", ar: "الحوايج، الحلوى، اللعب للدراري: ليستة وحدة باش تفرحي العائلة كاملة." },
    name: { fr: "Aïd et Ramadan", en: "Eid and Ramadan", ar: "العيد ورمضان" },
    hint: { fr: "Cadeaux de fête", en: "Festive gifts", ar: "هدايا العيد" },
    nameTitle: { fr: "Pour qui est cette liste ?", en: "Who is this list for?", ar: "لمن هاد الليستة؟" },
    namePlaceholder: { fr: "Ex. : La famille Alami", en: "E.g. The Alami family", ar: "مثلا: عائلة العلمي" },
  },
  {
    id: "diplome", icon: "/occasions/diplome.webp", slug: "liste-diplome", topics: ["etudes", "perso", "voyage"],
    cta: { fr: "Créer ma liste de diplôme", en: "Start my graduation list", ar: "صاوبي ليستة الديبلوم" },
    seo: { fr: "Cadeaux de diplôme", en: "Graduation gifts", ar: "هدايا الديبلوم" },
    title: { fr: "Ta liste de diplôme", en: "Your graduation list", ar: "الليستة ديال الديبلوم" },
    intro: { fr: "Bac, licence ou master : un ordinateur, un voyage, un beau stylo. Tes proches fêtent ta réussite.", en: "Diploma or degree: a laptop, a trip, a fine pen. Your loved ones celebrate your success.", ar: "الباك، الإجازة ولا الماستر: بيسي، سفر، ستيلو زوين. الحباب كيحتافلو بنجاحك." },
    name: { fr: "Diplôme", en: "Graduation", ar: "الديبلوم" },
    hint: { fr: "Bac, licence, master", en: "Diploma, degree", ar: "الباك، الإجازة، الماستر" },
    nameTitle: { fr: "Qui a eu son diplôme ?", en: "Who graduated?", ar: "شكون اللي داها؟" },
    namePlaceholder: { fr: "Ex. : Rim", en: "E.g. Rim", ar: "مثلا: ريم" },
  },
  {
    id: "autre", icon: "/occasions/autre.webp", slug: "liste-de-cadeaux", topics: GIFT_TOPICS,
    cta: { fr: "Créer ma liste de cadeaux", en: "Start my gift list", ar: "صاوبي ليستة الهدايا" },
    seo: { fr: "Liste de cadeaux en ligne", en: "Online gift list", ar: "ليستة الهدايا أونلاين" },
    title: { fr: "Ta liste de cadeaux", en: "Your gift list", ar: "الليستة ديال الهدايا" },
    intro: { fr: "Une occasion à toi ? Choisis tes thèmes, garde les idées qui te plaisent et partage la liste.", en: "Your own occasion? Pick your themes, keep the ideas you like and share the list.", ar: "مناسبة ديالك؟ ختاري المواضيع، خلي الأفكار اللي عجبوك وبارطاجي الليستة." },
    name: { fr: "Autre occasion", en: "Other occasion", ar: "مناسبة أخرى" },
    hint: { fr: "Ta liste, à ta façon", en: "Your list, your way", ar: "الليستة ديالك كيف بغيتي" },
    nameTitle: { fr: "Comment appeler cette liste ?", en: "What should this list be called?", ar: "شنو نسميو هاد الليستة؟" },
    namePlaceholder: { fr: "Ex. : Les 30 ans de Nadia", en: "E.g. Nadia’s 30th", ar: "مثلا: 30 عام ديال نادية" },
  },
];

/** Adresse ouverte depuis l'accueil : la page de l'occasion, qui commence le quiz (les sujets se choisissent après les questions). */
export const occasionHref = (o: Occasion, lang: string) => `/${lang}/${o.slug}`;

export const occasionOf = (id: string | null | undefined): Occasion => OCCASIONS.find((o) => o.id === id) ?? OCCASIONS[0];
export const isOccasion = (id: unknown): id is OccasionId => typeof id === "string" && (OCCASION_IDS as readonly string[]).includes(id);
/** Occasion d'une liste créée avant les occasions : d'après ses sujets. */
export const isBabyTopic = (t: CategoryId) => BABY_TOPICS.includes(t);

/**
 * Occasions montrées sur le site : l'admin peut en cacher (réglage « occasions_hidden », ids séparés par des virgules).
 * Au moins une reste toujours visible : si tout est caché, on montre tout.
 * Les listes déjà créées pour une occasion cachée continuent de marcher.
 */
export function visibleOccasions(hidden: string | null | undefined): Occasion[] {
  const off = new Set((hidden ?? "").split(",").map((s) => s.trim()));
  const out = OCCASIONS.filter((o) => !off.has(o.id));
  return out.length ? out : OCCASIONS;
}
