import type { CategoryId, Locale } from "@mamanona/shared";

/** Aperçu « plateforme générale » : une liste de cadeaux pour chaque occasion, pas seulement bébé. */
export type OccasionId = "naissance" | "mariage" | "fiancailles" | "anniversaire" | "maison" | "aid" | "diplome" | "autre";
type T = Record<Locale, string>;
export type Occasion = { id: OccasionId; icon: string; name: T; hint: T; topics?: CategoryId[]; who: T };

export const OCCASIONS: Occasion[] = [
  { id: "naissance", icon: "/illus/eveil.webp", name: { fr: "Naissance", en: "New baby", ar: "الزيادة" }, hint: { fr: "Liste de naissance, Sbou3", en: "Baby registry, Sbou3", ar: "ليستة الزيادة، السبوع" }, who: { fr: "le bébé", en: "the baby", ar: "البيبي" } },
  { id: "mariage", icon: "/apercu/occ-mariage.webp", name: { fr: "Mariage", en: "Wedding", ar: "العرس" }, hint: { fr: "Cuisine, maison, voyage", en: "Kitchen, home, honeymoon", ar: "الكوزينة، الدار، السفر" }, topics: ["cuisine", "linge", "salon", "voyage"], who: { fr: "les mariés", en: "the couple", ar: "العرسان" } },
  { id: "fiancailles", icon: "/apercu/occ-fiancailles.webp", name: { fr: "Fiançailles", en: "Engagement", ar: "الخطوبة" }, hint: { fr: "Bijoux, parfums, tenues", en: "Jewellery, perfume, outfits", ar: "الذهب، العطور، الحوايج" }, who: { fr: "les fiancés", en: "the couple", ar: "الخطّاب" } },
  { id: "anniversaire", icon: "/illus/anniversaire.webp", name: { fr: "Anniversaire", en: "Birthday", ar: "عيد الميلاد" }, hint: { fr: "Enfant ou adulte", en: "Child or adult", ar: "صغير ولا كبير" }, who: { fr: "la personne fêtée", en: "the birthday person", ar: "مول العيد" } },
  { id: "maison", icon: "/apercu/occ-maison.webp", name: { fr: "Crémaillère", en: "Housewarming", ar: "الدار الجديدة" }, hint: { fr: "Nouvelle maison", en: "New home", ar: "دار جديدة" }, topics: ["cuisine", "linge", "salon"], who: { fr: "la nouvelle maison", en: "the new home", ar: "الدار الجديدة" } },
  { id: "aid", icon: "/apercu/occ-aid.webp", name: { fr: "Aïd et Ramadan", en: "Eid and Ramadan", ar: "العيد ورمضان" }, hint: { fr: "Cadeaux de fête", en: "Festive gifts", ar: "هدايا العيد" }, who: { fr: "la famille", en: "the family", ar: "العائلة" } },
  { id: "diplome", icon: "/apercu/occ-diplome.webp", name: { fr: "Diplôme", en: "Graduation", ar: "الديبلوم" }, hint: { fr: "Bac, licence, master", en: "Diploma, degree", ar: "الباك، الإجازة، الماستر" }, who: { fr: "le ou la diplômée", en: "the graduate", ar: "الناجح" } },
  { id: "autre", icon: "/apercu/occ-cadeau.webp", name: { fr: "Autre occasion", en: "Other occasion", ar: "مناسبة أخرى" }, hint: { fr: "Ta liste, à ta façon", en: "Your list, your way", ar: "الليستة ديالك كيف بغيتي" }, who: { fr: "toi", en: "you", ar: "نتا" } },
];

export const occasion = (id: string | null | undefined) => OCCASIONS.find((o) => o.id === id);
