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
    cta: { fr: "Créer ma liste de naissance", en: "Start my baby registry", ar: "أنشئي قائمة الولادة" },
    // Titre Google (2026-11-24) : « gratuite » et « WhatsApp » comme les 10 premiers résultats.
    seo: { fr: "Liste de naissance au Maroc, gratuite et sur WhatsApp", en: "Free baby registry in Morocco, shared on WhatsApp", ar: "قائمة الولادة في المغرب مجانًا وعبر واتساب" },
    title: { fr: "Ta liste de naissance", en: "Your baby registry", ar: "قائمة ولادتك" },
    intro: { fr: "Gratuit, prête en 1 minute. Partage ta liste sur WhatsApp : ta famille offre ce dont bébé a vraiment besoin, sans doublons.", en: "Free, ready in 1 minute. Share your list on WhatsApp: your family gives what baby really needs, with no duplicates.", ar: "مجانية وجاهزة في دقيقة. شاركي قائمتك عبر واتساب: تُهدي العائلة ما يحتاجه المولود حقًا، دون تكرار." },
    name: { fr: "Naissance", en: "New baby", ar: "الولادة" },
    hint: { fr: "Liste de naissance, Sbou3", en: "Baby registry, Sbou3", ar: "قائمة الولادة، السبوع" },
    nameTitle: { fr: "Comment s’appelle bébé ?", en: "What is the baby’s name?", ar: "ما اسم المولود؟" },
    namePlaceholder: { fr: "Ex. : Yasmine", en: "E.g. Yasmine", ar: "مثلًا: ياسمين" },
  },
  {
    id: "mariage", icon: "/occasions/mariage.webp", slug: "liste-de-mariage", topics: ["cuisine", "table", "linge", "salon", "voyage"],
    cta: { fr: "Créer ma liste de mariage", en: "Start my wedding registry", ar: "أنشئي قائمة الزفاف" },
    seo: { fr: "Liste de mariage au Maroc", en: "Wedding registry in Morocco", ar: "قائمة الزفاف في المغرب" },
    title: { fr: "Ta liste de mariage", en: "Your wedding registry", ar: "قائمة الزفاف" },
    intro: { fr: "Cuisine, linge, salon, voyage de noces : choisis tes cadeaux, partage la liste, tes invités offrent.", en: "Kitchen, linen, living room, honeymoon: pick your gifts, share the list, your guests give.", ar: "المطبخ، المفروشات، الصالون، السفر: اختاري الهدايا، شاركي القائمة، ويُهدي الضيوف." },
    name: { fr: "Mariage", en: "Wedding", ar: "الزفاف" },
    hint: { fr: "Cuisine, maison, voyage", en: "Kitchen, home, honeymoon", ar: "المطبخ، المنزل، السفر" },
    nameTitle: { fr: "Comment s’appellent les mariés ?", en: "What are the couple’s names?", ar: "ما اسما العروسين؟" },
    namePlaceholder: { fr: "Ex. : Salma & Youssef", en: "E.g. Salma & Youssef", ar: "مثلًا: سلمى ويوسف" },
  },
  {
    id: "fiancailles", icon: "/occasions/fiancailles.webp", slug: "liste-de-fiancailles", topics: ["perso", "table", "salon"],
    cta: { fr: "Créer ma liste de fiançailles", en: "Start my engagement list", ar: "أنشئي قائمة الخطوبة" },
    seo: { fr: "Liste de fiançailles", en: "Engagement gift list", ar: "قائمة الخطوبة" },
    title: { fr: "Ta liste de fiançailles", en: "Your engagement list", ar: "قائمة الخطوبة" },
    intro: { fr: "Bijoux, parfums, belle vaisselle : choisis ce qui te fait plaisir, tes proches s’occupent du reste.", en: "Jewellery, perfume, fine tableware: pick what you love, your loved ones do the rest.", ar: "الذهب، العطور، الأواني الجميلة: اختاري ما يعجبك، ويتكفّل الأحبّة بالباقي." },
    name: { fr: "Fiançailles", en: "Engagement", ar: "الخطوبة" },
    hint: { fr: "Bijoux, parfums, maison", en: "Jewellery, perfume, home", ar: "الذهب، العطور، المنزل" },
    nameTitle: { fr: "Comment s’appellent les fiancés ?", en: "What are the couple’s names?", ar: "ما اسما الخطيبين؟" },
    namePlaceholder: { fr: "Ex. : Imane & Karim", en: "E.g. Imane & Karim", ar: "مثلًا: إيمان وكريم" },
  },
  {
    id: "anniversaire", icon: "/illus/anniversaire.webp", slug: "liste-anniversaire", topics: ["anniversaire", "perso"],
    cta: { fr: "Créer ma liste d’anniversaire", en: "Start my birthday list", ar: "أنشئي قائمة عيد الميلاد" },
    seo: { fr: "Liste d’anniversaire", en: "Birthday gift list", ar: "قائمة عيد الميلاد" },
    title: { fr: "Ta liste d’anniversaire", en: "Your birthday list", ar: "قائمة عيد الميلاد" },
    intro: { fr: "Pour un enfant ou pour un adulte : une liste claire, et plus de cadeaux en double.", en: "For a child or an adult: a clear list, and no more duplicate gifts.", ar: "لصغير أو كبير: قائمة واضحة، ودون هدايا مكرّرة." },
    name: { fr: "Anniversaire", en: "Birthday", ar: "عيد الميلاد" },
    hint: { fr: "Enfant ou adulte", en: "Child or adult", ar: "صغير أو كبير" },
    nameTitle: { fr: "Qui fête son anniversaire ?", en: "Whose birthday is it?", ar: "من صاحب عيد الميلاد؟" },
    namePlaceholder: { fr: "Ex. : Nadia", en: "E.g. Nadia", ar: "مثلًا: نادية" },
  },
  {
    id: "maison", icon: "/occasions/maison.webp", slug: "liste-cremaillere", topics: ["cuisine", "table", "linge", "salon", "electromenager", "bricolage"],
    cta: { fr: "Créer ma liste de crémaillère", en: "Start my housewarming list", ar: "أنشئي قائمة المنزل الجديد" },
    seo: { fr: "Liste de crémaillère", en: "Housewarming gift list", ar: "قائمة المنزل الجديد" },
    title: { fr: "Ta liste de crémaillère", en: "Your housewarming list", ar: "قائمة المنزل الجديد" },
    intro: { fr: "Nouvelle maison ? Cuisine, linge, déco : tes proches t’aident à t’installer.", en: "New home? Kitchen, linen, decor: your loved ones help you settle in.", ar: "منزل جديد؟ المطبخ، المفروشات، الديكور: يساعدك الأحبّة على الاستقرار." },
    name: { fr: "Crémaillère", en: "Housewarming", ar: "المنزل الجديد" },
    hint: { fr: "Nouvelle maison", en: "New home", ar: "منزل جديد" },
    nameTitle: { fr: "Comment appeler cette liste ?", en: "What should this list be called?", ar: "ما اسم هذه القائمة؟" },
    namePlaceholder: { fr: "Ex. : Notre maison à Rabat", en: "E.g. Our home in Rabat", ar: "مثلًا: منزلنا في الرباط" },
  },
  {
    id: "aid", icon: "/occasions/aid.webp", slug: "liste-aid", topics: ["aid", "perso", "table"],
    cta: { fr: "Créer ma liste pour l’Aïd", en: "Start my Eid list", ar: "أنشئي قائمة العيد" },
    seo: { fr: "Cadeaux de l’Aïd et du Ramadan", en: "Eid and Ramadan gifts", ar: "هدايا العيد ورمضان" },
    title: { fr: "Ta liste pour l’Aïd et le Ramadan", en: "Your Eid and Ramadan list", ar: "قائمة العيد ورمضان" },
    intro: { fr: "Tenues, gâteaux, jouets pour les enfants : une liste pour gâter toute la famille.", en: "Outfits, pastries, toys for the kids: one list to spoil the whole family.", ar: "الملابس، الحلويات، الألعاب للأطفال: قائمة واحدة لإسعاد العائلة كلها." },
    name: { fr: "Aïd et Ramadan", en: "Eid and Ramadan", ar: "العيد ورمضان" },
    hint: { fr: "Cadeaux de fête", en: "Festive gifts", ar: "هدايا العيد" },
    nameTitle: { fr: "Pour qui est cette liste ?", en: "Who is this list for?", ar: "لمن هذه القائمة؟" },
    namePlaceholder: { fr: "Ex. : La famille Alami", en: "E.g. The Alami family", ar: "مثلًا: عائلة العلمي" },
  },
  {
    id: "diplome", icon: "/occasions/diplome.webp", slug: "liste-diplome", topics: ["etudes", "perso", "voyage"],
    cta: { fr: "Créer ma liste de diplôme", en: "Start my graduation list", ar: "أنشئي قائمة التخرّج" },
    seo: { fr: "Cadeaux de diplôme", en: "Graduation gifts", ar: "هدايا التخرّج" },
    title: { fr: "Ta liste de diplôme", en: "Your graduation list", ar: "قائمة التخرّج" },
    intro: { fr: "Bac, licence ou master : un ordinateur, un voyage, un beau stylo. Tes proches fêtent ta réussite.", en: "Diploma or degree: a laptop, a trip, a fine pen. Your loved ones celebrate your success.", ar: "البكالوريا، الإجازة أو الماستر: حاسوب، سفر، قلم جميل. يحتفل الأحبّة بنجاحك." },
    name: { fr: "Diplôme", en: "Graduation", ar: "التخرّج" },
    hint: { fr: "Bac, licence, master", en: "Diploma, degree", ar: "البكالوريا، الإجازة، الماستر" },
    nameTitle: { fr: "Qui a eu son diplôme ?", en: "Who graduated?", ar: "من الناجح؟" },
    namePlaceholder: { fr: "Ex. : Rim", en: "E.g. Rim", ar: "مثلًا: ريم" },
  },
  {
    id: "autre", icon: "/occasions/autre.webp", slug: "liste-de-cadeaux", topics: GIFT_TOPICS,
    cta: { fr: "Créer ma liste de cadeaux", en: "Start my gift list", ar: "أنشئي قائمة الهدايا" },
    seo: { fr: "Liste de cadeaux en ligne", en: "Online gift list", ar: "قائمة الهدايا عبر الإنترنت" },
    title: { fr: "Ta liste de cadeaux", en: "Your gift list", ar: "قائمة الهدايا" },
    intro: { fr: "Une occasion à toi ? Choisis tes thèmes, garde les idées qui te plaisent et partage la liste.", en: "Your own occasion? Pick your themes, keep the ideas you like and share the list.", ar: "مناسبتك الخاصة؟ اختاري المواضيع، احتفظي بالأفكار التي تعجبك وشاركي القائمة." },
    name: { fr: "Autre occasion", en: "Other occasion", ar: "مناسبة أخرى" },
    hint: { fr: "Ta liste, à ta façon", en: "Your list, your way", ar: "قائمتك كما تريدين" },
    nameTitle: { fr: "Comment appeler cette liste ?", en: "What should this list be called?", ar: "ما اسم هذه القائمة؟" },
    namePlaceholder: { fr: "Ex. : Les 30 ans de Nadia", en: "E.g. Nadia’s 30th", ar: "مثلًا: 30 سنة نادية" },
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
