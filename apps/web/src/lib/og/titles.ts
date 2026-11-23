import type { DossierPreview, Locale, OccasionId } from "@mamanona/shared";

/** Début du titre de l'aperçu d'une liste, avant le prénom (image et og:title). Fichier léger, sans satori. */
export const PRE: Record<Locale, Record<OccasionId, string>> = {
  fr: { naissance: "La liste de naissance de", mariage: "La liste de mariage de", fiancailles: "La liste de fiançailles de", anniversaire: "La liste d’anniversaire de", maison: "La liste de crémaillère de", aid: "La liste de l’Aïd de", diplome: "La liste de diplôme de", autre: "La liste de cadeaux de" },
  en: { naissance: "Baby registry for", mariage: "Wedding registry for", fiancailles: "Engagement list for", anniversaire: "Birthday list for", maison: "Housewarming list for", aid: "Eid gift list for", diplome: "Graduation list for", autre: "Gift list for" },
  ar: { naissance: "قائمة ولادة", mariage: "قائمة زفاف", fiancailles: "قائمة خطوبة", anniversaire: "قائمة عيد ميلاد", maison: "قائمة المنزل الجديد لـ", aid: "قائمة العيد لـ", diplome: "قائمة تخرّج", autre: "قائمة هدايا" },
};
/** Titre du lien (og:title), le même texte que sur l'image : « La liste de naissance de Yasmine ». */
export function previewTitle(p: DossierPreview): string {
  const pre = PRE[p.lang][p.occasion];
  const name = p.name.trim();
  if (!name) return pre.replace(/ (de|for|لـ)$/, "");
  if (p.lang === "fr" && pre.endsWith(" de") && /^[aeiouhàâéèêëîïôûü]/i.test(name)) return `${pre.slice(0, -2)}d’${name}`;
  if (pre.endsWith("لـ")) return `${pre}${name}`;
  return `${pre} ${name}`;
}
