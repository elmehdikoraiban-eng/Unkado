import { BABY_TOPICS, CATEGORIES, type CategoryId } from "./catalog";
import type { Text } from "./locales";
import type { OccasionId } from "./occasions";
import type { Answers, QuestionId } from "./quiz";

/** Qui remplit le questionnaire. Les parents créent et gèrent ; les proches peuvent aussi lancer un dossier pour la maman. */
/** Rôles proposés selon qu'on est une femme ou un homme (« autre » est proposé aux deux). */
export const FEMALE_ROLES: string[] = ["maman", "grand-mere", "tante", "soeur", "cousine", "amie", "autre"];
export const MALE_ROLES: string[] = ["papa", "grand-pere", "oncle", "frere", "cousin", "amie", "autre"];

export const ROLES = [
  { id: "maman", emoji: "🤰", parent: true, label: { fr: "La maman", en: "Mum", ar: "الأم" } },
  { id: "papa", emoji: "👨", parent: true, label: { fr: "Le papa", en: "Dad", ar: "الأب" } },
  { id: "grand-mere", emoji: "👵", parent: false, label: { fr: "Grand-mère", en: "Grandma", ar: "الجدة" } },
  { id: "grand-pere", emoji: "👴", parent: false, label: { fr: "Grand-père", en: "Grandpa", ar: "الجد" } },
  { id: "tante", emoji: "👩", parent: false, label: { fr: "Tante", en: "Aunt", ar: "العمة أو الخالة" } },
  { id: "oncle", emoji: "🧔", parent: false, label: { fr: "Oncle", en: "Uncle", ar: "العم أو الخال" } },
  { id: "soeur", emoji: "👧", parent: false, label: { fr: "Sœur", en: "Sister", ar: "الأخت" } },
  { id: "frere", emoji: "👦", parent: false, label: { fr: "Frère", en: "Brother", ar: "الأخ" } },
  { id: "cousine", emoji: "👩", parent: false, label: { fr: "Cousine", en: "Cousin", ar: "ابنة العم أو ابنة الخال" } },
  { id: "cousin", emoji: "🧑", parent: false, label: { fr: "Cousin", en: "Cousin", ar: "ابن العم أو ابن الخال" } },
  { id: "amie", emoji: "💐", parent: false, label: { fr: "Ami ou amie", en: "Friend", ar: "صديق أو صديقة" } },
  { id: "autre", emoji: "🤍", parent: false, label: { fr: "Autre proche", en: "Other relative", ar: "شخص قريب" } },
  // Autres occasions : la liste est pour soi (mariage, anniversaire…) ou pour un proche (« autre »).
  { id: "moi", emoji: "🎉", parent: true, label: { fr: "La personne fêtée", en: "Celebrating", ar: "صاحب المناسبة" } },
] as const satisfies ReadonlyArray<{ id: string; emoji: string; parent: boolean; label: Text }>;

export type RoleId = (typeof ROLES)[number]["id"];
export const ROLE_IDS = ROLES.map((r) => r.id) as RoleId[];
/**
 * Le compte ne garde que « femme » ou « homme » : le rôle (maman, tante…) change d'une liste à l'autre
 * et se choisit à chaque nouvelle liste. Les anciens comptes ont encore un rôle, on en déduit le genre.
 */
export const ACCOUNT_KINDS = ["femme", "homme"] as const;
export const genderOf = (role?: string | null): "f" | "m" => (role === "homme" || (!!role && role !== "amie" && role !== "autre" && MALE_ROLES.includes(role)) ? "m" : "f");
export const roleLabel = (id: string) => ROLES.find((r) => r.id === id)?.label;
export const isParent = (id: string) => !!ROLES.find((r) => r.id === id)?.parent;

export const TOPIC_IDS = CATEGORIES.map((c) => c.id) as CategoryId[];

/**
 * Les 4 questions de chaque occasion (choix d'El Mehdi, 2026-11-12) : posées avant le choix des sujets,
 * donc utiles à tous les sujets de l'occasion. Les autres réponses prennent leur valeur par défaut (completeAnswers).
 */
export const OCCASION_QUESTIONS: Record<OccasionId, QuestionId[]> = {
  // Une seule question (2026-11-12) : il veut un large choix, tous les produits sont proposés et la maman coche ce qu'elle veut.
  // + la gamme (2026-11-24, sa demande) : un vrai produit par idée, dans cette gamme.
  naissance: ["baby", "gamme"],
  mariage: ["settled", "place", "style", "gift"],
  fiancailles: ["who", "settled", "style", "gift"],
  // L'âge d'abord : « Fille ou garçon » devient « Femme ou homme » pour un adulte.
  anniversaire: ["age", "sex", "party", "gift"],
  maison: ["settled", "place", "style", "gift"],
  aid: ["kids", "who", "style", "gift"],
  diplome: ["next", "who", "laptop", "gift"],
  autre: ["who", "place", "style", "gift"],
};

/** Questions de cette occasion, dans l'ordre. */
export const questionsFor = (occasion: OccasionId): QuestionId[] => OCCASION_QUESTIONS[occasion] ?? [];

/** Seul le sujet « Anniversaire » est choisi : l'enfant est déjà né. */
export const isBirthdayOnly = (topics: CategoryId[]) => {
  // Les sujets cadeaux (cuisine, perso…) ne disent rien sur l'enfant : on ne regarde que les sujets bébé.
  const baby = topics.filter((t) => BABY_TOPICS.includes(t));
  return baby.length > 0 && baby.every((t) => t === "anniversaire");
};

/** Réponses par défaut pour les questions qui n'ont pas été posées. */
export function completeAnswers(partial: Partial<Answers>, topics: CategoryId[]): Answers {
  return {
    // Pas demandé (pas de valise) : bébé arrive bientôt, ou il est né pour une liste d'anniversaire.
    stage: isBirthdayOnly(topics) ? "born" : "t3",
    age: "a1",
    first: "yes",
    babies: "one",
    sex: "unknown",
    season: "mid",
    region: "coast",
    home: "lift",
    car: "yes",
    feeding: "unsure",
    sleep: "parents",
    diapers: "disposable",
    budget: "confort",
    baby: "unknown",
    arrival: "mid",
    gift: "any",
    gamme: "mid",
    style: "mix",
    settled: "new",
    place: "flat",
    party: "yes",
    kids: "yes",
    next: "near",
    laptop: "no",
    ...partial,
    // Anniversaire : « Fille ou garçon » dit aussi pour qui sont les cadeaux personnels.
    who: partial.who ?? (partial.sex === "boy" ? "m" : partial.sex === "girl" ? "f" : "both"),
    prefs: (["sbou3", "anniversaire"] as const).filter((p) => topics.includes(p)),
  };
}

/** « offered » : un proche a dit « Je l'offre » et achète le cadeau ailleurs (MVP, sans paiement sur le site). */
export const CLAIM_STATUSES = ["reserved", "review", "paid", "offered"] as const;
export type ClaimStatus = (typeof CLAIM_STATUSES)[number];
export const DOSSIER_STATUSES = ["open", "preparing", "shipped", "delivered"] as const;
export type DossierStatus = (typeof DOSSIER_STATUSES)[number];
/** Comment la famille participe : un article chacun, ou une cagnotte (montant libre sur le total). */
export const DOSSIER_MODES = ["items", "pot"] as const;
export type DossierMode = (typeof DOSSIER_MODES)[number];
/** « list » : liste de cadeaux ; « self » : commande pour soi (« Acheter pour moi »), privée et cachée des listes. */
export const DOSSIER_KINDS = ["list", "self"] as const;
export type DossierKind = (typeof DOSSIER_KINDS)[number];
/** Plus petite participation à la cagnotte, en dirhams. */
export const POT_MIN = 50;

/** Livraison gratuite partout au Maroc à partir de ce montant d'achats pour soi (choix d'El Mehdi, 2026-11-11). */
export const FREE_SHIPPING = 399;

const CITY_ALIASES: Record<string, string> = { casa: "casablanca", rbat: "rabat", tangier: "tanger", fez: "fes", marrakesh: "marrakech" };
/** Ville saisie à la main ramenée à une clé : « casa », « Casablanca » et « CASABLANCA » donnent la même. */
export function cityKey(c: string | null | undefined): string {
  const k = (c ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z؀-ۿ ]+/g, " ").replace(/\s+/g, " ").trim();
  return CITY_ALIASES[k] ?? k;
}

/** Villes proposées dans la liste « Ville » (livraison). La valeur enregistrée est le nom français ; « Autre ville » garde la saisie libre. */
export const CITIES: { fr: string; ar: string }[] = [
  { fr: "Casablanca", ar: "الدار البيضاء" }, { fr: "Rabat", ar: "الرباط" }, { fr: "Salé", ar: "سلا" }, { fr: "Témara", ar: "تمارة" },
  { fr: "Marrakech", ar: "مراكش" }, { fr: "Fès", ar: "فاس" }, { fr: "Meknès", ar: "مكناس" }, { fr: "Tanger", ar: "طنجة" },
  { fr: "Tétouan", ar: "تطوان" }, { fr: "Agadir", ar: "أكادير" }, { fr: "Oujda", ar: "وجدة" }, { fr: "Kénitra", ar: "القنيطرة" },
  { fr: "Mohammedia", ar: "المحمدية" }, { fr: "El Jadida", ar: "الجديدة" }, { fr: "Safi", ar: "آسفي" }, { fr: "Béni Mellal", ar: "بني ملال" },
  { fr: "Nador", ar: "الناظور" }, { fr: "Khouribga", ar: "خريبكة" }, { fr: "Settat", ar: "سطات" }, { fr: "Berrechid", ar: "برشيد" },
  { fr: "Larache", ar: "العرائش" }, { fr: "Khémisset", ar: "الخميسات" }, { fr: "Taza", ar: "تازة" }, { fr: "Essaouira", ar: "الصويرة" },
  { fr: "Al Hoceïma", ar: "الحسيمة" }, { fr: "Errachidia", ar: "الرشيدية" }, { fr: "Ouarzazate", ar: "ورزازات" }, { fr: "Guelmim", ar: "كلميم" },
  { fr: "Laâyoune", ar: "العيون" }, { fr: "Dakhla", ar: "الداخلة" },
];
/** Ville de la liste qui correspond à une saisie (« casa » → « Casablanca »), sinon rien. */
export function knownCity(c: string | null | undefined): string | undefined {
  const k = cityKey(c);
  return k ? CITIES.find((x) => cityKey(x.fr) === k || cityKey(x.ar) === k)?.fr : undefined;
}

/** Prix de livraison : offerte dès FREE_SHIPPING, sinon le prix de la ville, sinon celui des « autres villes », sinon 0. */
export function shippingFee(subtotal: number, city: string | null | undefined, rates: { key: string; price: number }[]): number {
  if (subtotal <= 0 || subtotal >= FREE_SHIPPING) return 0;
  const k = cityKey(city);
  const own = k ? rates.find((r) => r.key === k) : undefined;
  return own?.price ?? rates.find((r) => r.key === "*")?.price ?? 0;
}

/**
 * Liste finalisée : ce que la créatrice paie pour ses achats faits avec le crédit de la cagnotte.
 * La livraison compte tout ce qui part chez elle (articles déjà payés par les proches + ses achats) :
 * offerte dès FREE_SHIPPING, sinon le prix de sa ville, moins ce qui a déjà été payé pour la livraison.
 * Le crédit paie d'abord les articles puis la livraison ; ce qui dépasse se paie par virement.
 */
export function listCheckout(v: { goods: number; shippedBefore: number; shippingPaid: number; credit: number; city: string | null | undefined; rates: { key: string; price: number }[] }) {
  const value = v.shippedBefore + v.goods;
  const fee = shippingFee(value, v.city, v.rates);
  const shipping = v.goods > 0 ? Math.max(0, fee - v.shippingPaid) : 0;
  const credit = Math.max(0, Math.min(v.credit, v.goods + shipping));
  return { shipping, credit, payable: v.goods + shipping - credit, freeLeft: Math.max(0, FREE_SHIPPING - value) };
}

/**
 * Vente sur le site (La boutique, paiements, cagnotte, livraison, finalisation). Coupée pour le MVP « outil seulement »
 * (choix d'El Mehdi et Abdellah, 2026-11-20) : on crée sa liste, on la partage, la famille clique « Je l'offre » et achète où elle veut.
 * Rien n'est supprimé : remplacer la valeur par true rallume toute la vente.
 * Les tests de la vente (Vitest) la rallument avec MN_SALES=1 ; en ligne, la variable n'a aucun effet.
 */
const testEnv = typeof process !== "undefined" ? process.env : undefined;
export const SALES: boolean = !!testEnv?.VITEST && testEnv.MN_SALES === "1";
