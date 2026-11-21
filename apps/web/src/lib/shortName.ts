import type { Locale } from "@mamanona/shared";

/** Titres courts des idées (quiz et liste). */
const SHORT: Record<string, Record<Locale, string>> = {
  "valise-pyjamas-bebe": { fr: "Pyjamas naissance", en: "Newborn pyjamas", ar: "بيجامات الولادة" },
  "valise-chemises": { fr: "Chemises de nuit", en: "Nightgowns", ar: "قمجات النعاس" },
  "valise-serviettes": { fr: "Serviettes maternité", en: "Maternity pads", ar: "فوط الولادة" },
  "valise-culottes": { fr: "Culottes jetables", en: "Disposable briefs", ar: "سليبات ديال مرة وحدة" },
  "valise-documents": { fr: "Pochette documents", en: "Documents pouch", ar: "ملف الوراق" },
  matelas: { fr: "Matelas", en: "Mattress", ar: "ماطلة" },
  lait: { fr: "Lait 1er âge", en: "First-stage milk", ar: "حليب المرحلة الأولى" },
  couches: { fr: "Couches", en: "Diapers", ar: "ليكوش" },
  lingettes: { fr: "Lingettes", en: "Wipes", ar: "المناديل المبللة" },
  "serum-phy": { fr: "Sérum physiologique", en: "Saline", ar: "سيروم" },
  ciseaux: { fr: "Ciseaux à ongles", en: "Nail scissors", ar: "مقص الضفار" },
  bodies: { fr: "Bodies", en: "Bodysuits", ar: "بوديات" },
  "siege-auto": { fr: "Siège auto", en: "Car seat", ar: "كرسي الطوموبيل" },
  "trousse-soins": { fr: "Trousse de soins", en: "First-aid kit", ar: "صاك الإسعافات" },
};
export const shortName = (p: { id: string; name: Record<Locale, string> }, l: Locale) => SHORT[p.id]?.[l] ?? p.name[l].replace(/\s*\([^)]*\)\s*$/, "");

