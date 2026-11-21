import type { Locale } from "@mamanona/shared";

/** Titres courts des idées (quiz et liste). */
const SHORT: Record<string, Record<Locale, string>> = {
  "valise-pyjamas-bebe": { fr: "Pyjamas naissance", en: "Newborn pyjamas", ar: "بيجامات الولادة" },
  "valise-chemises": { fr: "Chemises de nuit", en: "Nightgowns", ar: "قمصان النوم" },
  "valise-serviettes": { fr: "Serviettes maternité", en: "Maternity pads", ar: "فوط الولادة" },
  "valise-culottes": { fr: "Culottes jetables", en: "Disposable briefs", ar: "سراويل داخلية للاستعمال مرة واحدة" },
  "valise-documents": { fr: "Pochette documents", en: "Documents pouch", ar: "ملف الوثائق" },
  matelas: { fr: "Matelas", en: "Mattress", ar: "فراش" },
  lait: { fr: "Lait 1er âge", en: "First-stage milk", ar: "حليب المرحلة الأولى" },
  couches: { fr: "Couches", en: "Diapers", ar: "الحفاضات" },
  lingettes: { fr: "Lingettes", en: "Wipes", ar: "المناديل المبللة" },
  "serum-phy": { fr: "Sérum physiologique", en: "Saline", ar: "محلول ملحي" },
  ciseaux: { fr: "Ciseaux à ongles", en: "Nail scissors", ar: "مقص الأظافر" },
  bodies: { fr: "Bodies", en: "Bodysuits", ar: "ملابس داخلية (بودي)" },
  "siege-auto": { fr: "Siège auto", en: "Car seat", ar: "كرسي السيارة" },
  "trousse-soins": { fr: "Trousse de soins", en: "First-aid kit", ar: "حقيبة الإسعافات" },
};
export const shortName = (p: { id: string; name: Record<Locale, string> }, l: Locale) => SHORT[p.id]?.[l] ?? p.name[l].replace(/\s*\([^)]*\)\s*$/, "");

