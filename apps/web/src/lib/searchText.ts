/**
 * Petit moteur de recherche commun (barre de recherche du site et La boutique) :
 * sans accents ni majuscules, et sans tenir compte du pluriel (« biberons » trouve « Chauffe-biberon »).
 */
export const norm = (v: string) => v.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Retire la marque du pluriel français (s, x) d'un mot de plus de 3 lettres. */
const stem = (w: string) => (w.length > 3 && /[sx]$/.test(w) ? w.slice(0, -1) : w);

/** Les mots cherchés, déjà normalisés. */
export const searchWords = (q: string) => norm(q).split(/[\s'’-]+/).filter(Boolean).map(stem);

/** Vrai si tous les mots cherchés se trouvent dans l'un des textes. */
export const matches = (words: string[], ...texts: (string | null | undefined)[]) => {
  if (!words.length) return true;
  const hay = norm(texts.filter(Boolean).join(" "));
  return words.every((w) => hay.includes(w));
};

/** Chiffres d'un téléphone sans l'indicatif : « +212 6 12 34 56 78 » et « 0612345678 » donnent « 612345678 ». */
const phoneDigits = (v: string) => v.replace(/\D/g, "").replace(/^(00212|212|0)/, "");

/**
 * Recherche de l'admin : chaque mot doit se trouver dans un des champs, sans accents ni majuscules.
 * Un numéro se retrouve quelle que soit son écriture (espaces, 0 ou +212).
 */
export const adminMatch = (q: string, ...fields: (string | null | undefined)[]) => {
  const words = norm(q).split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const hay = norm(fields.filter(Boolean).join(" "));
  const digits = fields.filter(Boolean).map((f) => phoneDigits(f as string)).join(" ");
  const numeric = q.replace(/[\s.+-]/g, "");
  if (/^\d{4,}$/.test(numeric) && digits.includes(phoneDigits(numeric))) return true;
  return words.every((w) => hay.includes(w));
};
