import type { Answers } from "@mamanona/shared";

/**
 * Choix des vrais produits d'une liste créée sans choix (méthode d'El Mehdi, 2026-11-24) :
 * 1. les idées viennent des sujets et des réponses (fait avant, dans preview) ;
 * 2. parmi les modèles d'une idée, on préfère ceux qui collent au quiz : saison, fille/garçon, taille naissance ;
 * 3. la gamme choisie dans le quiz place le choix : bas = parmi les moins chers, milieu = autour du prix du milieu, haut = parmi les plus chers ;
 * 4. UNE pièce par idée (« pyjamas × 3 » = 3 fois le même modèle), jamais le même produit pour deux idées.
 */
export type Candidate = { id: string; price: number; shop: string | null; search: string; photos: number; title?: string };

const has = (s: string, re: RegExp) => re.test(` ${s} `);
const W = (words: string) => new RegExp(`[ ](${words})s?[ ]`);

const WINTER = W("velours|polaire|chaud|chaude|hiver|molleton|pilou|doudoune|laine|matelasse|ouatine|fourre");
const SUMMER = W("coton|leger|legere|ete|bambou|mousseline|lin|manches courtes|sans manches");
const GIRL = W("rose|fille|girl|fleur|fleurs|princesse|robe");
const BOY = W("bleu|garcon|boy|marine");
const NEUTRAL = W("blanc|blanche|ecru|gris|grise|beige|neutre|unisexe|naturel|creme");
const NEWBORN = /(naissance|nouveau ne|premature| 0 ?1 mois| 0 ?3 mois| 1 mois| 50 cm| 56 cm)/;
const OLDER = /((?<!0) (6|9|12|18|24|36) mois| [1-9] ans )/;

/** Idées de vêtements : la taille compte. */
const CLOTHES = new Set(["valise-pyjamas-bebe", "pyjamas", "bodies", "combinaison", "gigoteuse"]);

/** Gamme du quiz (sinon « Un cadeau coûte au plus… ») : où viser dans les prix ; le plafond vient seulement de « coûte au plus ». */
const TARGET: Record<string, number> = { low: 0.1, mid: 0.5, high: 0.9, small: 0.2, any: 0.8, essentiel: 0.2, confort: 0.5, premium: 0.8 };
const CAP: Record<string, number> = { small: 500, mid: 1500 };

export function scoreModels(idea: string, cands: Candidate[], a: Partial<Answers>): { c: Candidate; score: number; off: boolean }[] {
  if (!cands.length) return [];
  const byPrice = [...cands].sort((x, y) => x.price - y.price);
  const pct = new Map(byPrice.map((c, i) => [c.id, byPrice.length > 1 ? i / (byPrice.length - 1) : 0.5]));
  const target = TARGET[a.gamme ?? a.gift ?? a.budget ?? "mid"] ?? 0.5;
  const cap = CAP[a.gift ?? "any"] ?? Infinity;
  return cands.map((c) => {
    const s = c.search;
    let score = 0;
    // Contraire à une réponse (bleu pour une fille, 12 mois pour la naissance, velours en été) : écarté s'il reste d'autres modèles.
    let off = false;
    // 2. Réponses du quiz.
    if (a.season === "winter") { if (has(s, WINTER)) score += 2; else if (has(s, SUMMER)) off = true; }
    if (a.season === "summer") { if (has(s, SUMMER)) score += 2; else if (has(s, WINTER)) off = true; }
    const girl = a.sex === "girl" || a.sex === "girls", boy = a.sex === "boy" || a.sex === "boys";
    if (girl) { if (has(s, GIRL)) score += 2; else if (has(s, BOY)) off = true; }
    else if (boy) { if (has(s, BOY)) score += 2; else if (has(s, GIRL)) off = true; }
    else score += has(s, GIRL) || has(s, BOY) ? -2 : has(s, NEUTRAL) ? 1 : 0;
    if (CLOTHES.has(idea)) { if (NEWBORN.test(` ${s} `)) score += 2; else if (OLDER.test(` ${s} `)) off = true; }
    if (c.price > cap) off = true;
    // 3. Budget : plus le modèle est loin de la place visée dans les prix, moins il compte.
    score -= Math.abs((pct.get(c.id) ?? 0.5) - target) * 6;
    // 4. Avec photos.
    if (c.photos > 0) score += 0.5;
    return { c, score, off };
  }).sort((x, y) => y.score - x.score || x.c.price - y.c.price || x.c.id.localeCompare(y.c.id));
}

const words = (s: string) => new Set(s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !/^\d+$/.test(w)));
/** Deux noms qui dont le plus court tient presque entier dans l'autre (ex. « Serviettes maternité Abena Premium » et « Serviettes maternité-Abena »). */
export function sameProduct(a: string, b: string): boolean {
  const x = words(a), y = words(b);
  if (!x.size || !y.size) return false;
  let common = 0;
  for (const w of x) if (y.has(w)) common++;
  return common / Math.min(x.size, y.size) >= 0.8;
}

/** Une pièce pour l'idée : le meilleur modèle qui ne contredit pas le quiz et n'est pas déjà pris (ni presque le même) pour une autre idée. */
export function pickModel(idea: string, cands: Candidate[], a: Partial<Answers>, taken: Candidate[] = []): Candidate | null {
  const all = scoreModels(idea, cands, a);
  const fit = all.filter((r) => !r.off);
  const pool = fit.length ? fit : all;
  const twin = (c: Candidate) => taken.some((t) => t.id === c.id || sameProduct(t.title || t.search, c.title || c.search));
  return (pool.find((r) => !twin(r.c)) ?? null)?.c ?? null;
}

/** Produit vendu par lot (« Lot de 4 bodies », « Ensemble de 2 gigoteuses », « pack x3 ») : nombre de pièces dans le lot, sinon 1. */
export function packSize(title: string): number {
  const t = title.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const m = t.match(/\b(?:(?:lot|pack) (?:de )?|(?:coffret|set|ensemble) de )(\d{1,2})\b/) ?? t.match(/\b(?:pack|lot) ?x ?(\d{1,2})\b/) ?? t.match(/\b(\d{1,2}) ?(?:pcs|paires)\b/);
  const n = m ? Number(m[1]) : 1;
  return n >= 2 && n <= 12 ? n : 1;
}

/** Quantité à demander pour un modèle : « bodies × 8 » avec un lot de 4 = 2 lots. */
export const qtyFor = (qty: number, c: Candidate) => Math.max(1, Math.ceil(qty / packSize(c.title || c.search)));
