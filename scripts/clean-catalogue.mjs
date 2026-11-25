// Nettoyage du catalogue des boutiques (2026-11-25, demandé par El Mehdi) :
//  1. noms sans nom de boutique ni « au Maroc » (fiches sans vrai nom enlevées) ; marques qui étaient des noms de boutique effacées ;
//  2. marque complétée quand une marque connue est dans le nom ; marques écrites de deux façons unifiées ;
//  3. photo sur fond blanc ou non (« white »), mesurée sur les bords de la photo principale ;
//  4. doublons sûrs (même nom une fois nettoyé) fusionnés en une fiche : les autres ids vont dans « aliases »
//     (au déploiement, listes et offres qui les utilisent passent sur la fiche gardée) ;
//  5. doublons revus un par un (data/doublons-revus.json) : fusionnés, ou écartés s'ils n'en sont pas ;
//  6. doublons probables (même marque/sujet, noms proches) écrits dans apps/api/data/doublons.json pour l'Admin.
// Relancer après chaque import : node scripts/clean-catalogue.mjs  (le résultat ne change pas si on le relance).
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const ROOT = join(import.meta.dirname, "..");
const FILE = join(ROOT, "apps/api/data/boutiques.json");
const DUPS = join(ROOT, "apps/api/data/doublons.json");
const IMG = join(ROOT, "apps/web/public");

const norm = (s) => String(s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

/** Noms de boutiques (et leurs marques maison) : jamais montrés au client. */
const SHOP_WORDS = ["baby and mom", "babyandmom", "wlidaty home", "wlidaty", "gobebe", "go bebe", "mon loulou", "monloulou", "mille lunes", "millelunes", "bebe shop", "bebeshop", "mon bebe", "la maison du bebe", "promo lead"];
const isShopBrand = (b) => { const n = norm(b); return !n || SHOP_WORDS.some((w) => n === w || n.startsWith(`${w} `) || n.endsWith(` ${w}`)); };

/** Retire « au Maroc », « Maroc », « prix Maroc » et les noms de boutiques d'un nom de produit. */
export function cleanName(name) {
  let s = ` ${String(name)} `;
  s = s.replace(/\s*[-–—|,:]?\s*(?:(?:au|en|du|prix(?: au)?|livraison(?: partout)?(?: au)?)\s+)?maroc\b/gi, " ");
  for (const w of SHOP_WORDS) {
    const re = new RegExp(`\\s*[-–—|,:]?\\s*\\b${w.split(" ").map((x) => x.replace(/e/g, "[eéèê]")).join("\\s*")}\\b`, "gi");
    s = s.replace(re, " ");
  }
  s = s.replace(/\s{2,}/g, " ").replace(/\s+([,.)])/g, "$1").replace(/\(\s*\)/g, "").trim();
  s = s.replace(/^[-–—|,:\s]+|[-–—|,:\s]+$/g, "").trim();
  return s;
}

// Un nom qui n'est fait que de « au Maroc » et du nom de la boutique n'est pas un produit : on l'enlève.
const all = JSON.parse(readFileSync(FILE, "utf8"));
const rows = all.filter((r) => cleanName(r.name));
const before = all.length;

// ——— Marques : formes unifiées, marques de boutique effacées, marque retrouvée dans le nom ———
const forms = new Map(); // clé normalisée → { forme la plus fréquente }
for (const r of rows) {
  if (!r.brand || isShopBrand(r.brand)) continue;
  const b = String(r.brand).replace(/\s+maroc$/i, "").trim();
  const k = norm(b).replace(/ /g, "");
  const m = forms.get(k) ?? new Map();
  m.set(b, (m.get(b) ?? 0) + 1);
  forms.set(k, m);
}
const canon = new Map([...forms].map(([k, m]) => [k, [...m].sort((a, b) => b[1] - a[1])[0][0]]));
const total = new Map([...forms].map(([k, m]) => [k, [...m.values()].reduce((a, b) => a + b, 0)]));
// Marques assez sûres pour être cherchées dans les noms (au moins 2 produits, au moins 3 lettres).
const known = [...canon].filter(([k]) => (total.get(k) ?? 0) >= 2 && k.length >= 3)
  .map(([k, form]) => ({ form, re: new RegExp(`(?:^| )${norm(form).replace(/ /g, " ?")}(?: |$)`) }))
  .sort((a, b) => b.form.length - a.form.length);

let brandsCleared = 0, brandsFilled = 0, namesChanged = 0;
for (const r of rows) {
  const name = cleanName(r.name);
  if (name !== r.name) { r.name = name; namesChanged++; }
  if (r.brand && isShopBrand(r.brand)) { r.brand = null; brandsCleared++; }
  else if (r.brand) r.brand = canon.get(norm(String(r.brand).replace(/\s+maroc$/i, "")).replace(/ /g, "")) ?? r.brand;
  if (!r.brand) {
    const n = norm(r.name);
    const hit = known.find((b) => b.re.test(n));
    if (hit) { r.brand = hit.form; brandsFilled++; }
  }
}

// ——— Photos : fond blanc si les bords sont presque tous blancs ———
async function isWhite(src) {
  const file = join(IMG, String(src ?? "").split("?")[0]);
  if (!src || !existsSync(file)) return false;
  const { data, info } = await sharp(file).flatten({ background: "#ffffff" }).resize(64, 64, { fit: "fill" }).raw().toBuffer({ resolveWithObject: true });
  let edge = 0, white = 0;
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    if (x > 3 && x < 60 && y > 3 && y < 60) continue;
    const i = (y * 64 + x) * info.channels;
    edge++;
    if (data[i] > 235 && data[i + 1] > 235 && data[i + 2] > 235) white++;
  }
  return white / edge >= 0.85;
}
let done = 0;
for (let i = 0; i < rows.length; i += 64) {
  await Promise.all(rows.slice(i, i + 64).map(async (r) => { r.white = await isWhite(r.image).catch(() => false); }));
  done += 64;
  if (done % 2048 === 0) process.stdout.write(`photos ${done}/${rows.length}\n`);
}

// ——— Doublons sûrs : mêmes mots une fois le nom nettoyé (chiffres compris) ———
const STOP = new Set(["au", "le", "la", "les", "de", "du", "des", "et", "pour", "a", "en", "un", "une", "avec", "l", "d"]);
const words = (r) => norm(r.name).split(" ").filter((w) => w && !STOP.has(w));
const keyOf = (r) => [...new Set(words(r))].sort().join(" ");
/** La fiche gardée : photo sur fond blanc, puis la plus de photos, puis le plus d'offres, puis l'id le plus petit (stable). */
const better = (a, b) => (Number(b.white) - Number(a.white)) || ((b.gallery?.length ?? 0) - (a.gallery?.length ?? 0)) || ((b.offers?.length ?? 0) - (a.offers?.length ?? 0)) || a.id.localeCompare(b.id);
const groups = new Map();
for (const r of rows) {
  const k = keyOf(r);
  if (k.split(" ").length < 2) { groups.set(`#${r.id}`, [r]); continue; }
  groups.set(k, [...(groups.get(k) ?? []), r]);
}
/** Fusionne « same » dans « head » : ids en alias, prix des autres boutiques en offres, prix le plus bas. */
function mergeInto(head, same) {
  head.aliases = [...new Set([...(head.aliases ?? []), ...same.flatMap((r) => [r.id, ...(r.aliases ?? [])])])];
  const offers = [...(head.offers ?? []), ...same.flatMap((r) => [{ shop: r.shop, price: r.price, url: r.url }, ...(r.offers ?? [])])];
  head.offers = [...new Map(offers.filter((o) => o.shop !== head.shop).map((o) => [o.shop, o])).values()];
  head.price = Math.min(head.price, ...same.map((r) => r.price));
  if (!head.brand) head.brand = same.find((r) => r.brand)?.brand ?? null;
}
let kept = [];
let merged = 0;
for (const g of groups.values()) {
  // Prix trop différents (lot et pièce seule, tailles…) : pas le même produit.
  g.sort(better);
  const head = g[0];
  const same = g.slice(1).filter((r) => Math.max(r.price, head.price) <= Math.min(r.price, head.price) * 1.6);
  const others = g.slice(1).filter((r) => !same.includes(r));
  if (same.length) { mergeInto(head, same); merged += same.length; }
  kept.push(head, ...others);
}

// ——— Doublons revus un par un (data/doublons-revus.json, 2026-11-25) : « merge » = vrais doublons, fusionnés ;
// les autres groupes de « reviewed » ne sont pas des doublons (couleurs, tailles, modèles) et ne reviennent plus. ———
const REVIEWED = join(ROOT, "apps/api/data/doublons-revus.json");
const revus = existsSync(REVIEWED) ? JSON.parse(readFileSync(REVIEWED, "utf8")) : { merge: [], reviewed: [] };
const owner = new Map(); // id (ou ancien id fusionné) → fiche gardée
const refresh = () => { owner.clear(); for (const r of kept) for (const id of [r.id, ...(r.aliases ?? [])]) owner.set(id, r); };
refresh();
let reviewedMerged = 0;
for (const ids of revus.merge) {
  const g = [...new Set(ids.map((id) => owner.get(id)).filter(Boolean))].sort(better);
  if (g.length < 2) continue;
  mergeInto(g[0], g.slice(1));
  const gone = new Set(g.slice(1));
  kept = kept.filter((r) => !gone.has(r));
  reviewedMerged += gone.size;
  refresh();
}
merged += reviewedMerged;
const reviewedSets = revus.reviewed.map((ids) => new Set(ids));
/** Un groupe probable déjà revu : toutes ses fiches (ou les fiches fusionnées dedans) viennent d'un même groupe revu. */
const alreadyReviewed = (ids) => reviewedSets.some((set) => ids.every((id) => [id, ...(owner.get(id)?.aliases ?? [])].some((x) => set.has(x))));

// ——— Doublons probables : même sujet, mêmes chiffres, même couleur, et le nom le plus court presque contenu dans l'autre ———
const COLORS = new Set("blanc blanche noir noire gris grise rose bleu bleue vert verte rouge jaune beige marron violet orange turquoise lila olive creme cream ivoire white black grey gray pink blue green red yellow navy sage taupe camel dore doree argent kaki corail menthe ciel fuchsia mauve prune bordeaux anthracite nude sable lilas".split(" "));
const nums = (ws) => ws.filter((w) => /\d/.test(w)).sort().join(" ");
const info = kept.map((r) => { const ws = [...new Set(words(r))]; return { r, ws: new Set(ws), nums: nums(ws), colors: ws.filter((w) => COLORS.has(w)).sort().join(" ") }; });
// On ne compare que des fiches qui partagent la marque ou un mot rare (moins de 150 fiches).
const df = new Map();
for (const x of info) for (const w of x.ws) df.set(w, (df.get(w) ?? 0) + 1);
const blocks = new Map();
for (const x of info) {
  const keys = [...(x.r.brand ? [`b:${norm(x.r.brand)}`] : []), ...[...x.ws].filter((w) => w.length >= 4 && !/\d/.test(w) && (df.get(w) ?? 0) < 150).map((w) => `w:${w}`)];
  for (const k of keys) blocks.set(k, [...(blocks.get(k) ?? []), x]);
}
const parent = new Map();
const find = (a) => { while (parent.get(a) !== a) a = parent.get(a); return a; };
for (const x of info) parent.set(x.r.id, x.r.id);
/** Le nom court est presque tout entier dans le long ; les mots en plus sont des mots courants (pas un autre modèle : « Dog » / « Fox »). */
const close = (a, b) => {
  const [small, big] = a.ws.size <= b.ws.size ? [a.ws, b.ws] : [b.ws, a.ws];
  const missing = [...small].filter((w) => !big.has(w));
  const extra = [...big].filter((w) => !small.has(w));
  if (small.size < 3 || missing.length > 1 || extra.length > 4) return false;
  const generic = (w) => (df.get(w) ?? 0) >= 25;
  return missing.every(generic) || (missing.length + extra.length <= 3 && [...missing, ...extra].filter((w) => !generic(w)).length <= 1 && missing.length === 0);
};
const seen = new Set();
for (const list of blocks.values()) {
  if (list.length > 400) continue;
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = list[i], b = list[j];
    const pair = a.r.id < b.r.id ? `${a.r.id} ${b.r.id}` : `${b.r.id} ${a.r.id}`;
    if (seen.has(pair)) continue;
    seen.add(pair);
    if (a.r.category !== b.r.category || a.nums !== b.nums || a.colors !== b.colors) continue;
    if (Math.max(a.r.price, b.r.price) > Math.min(a.r.price, b.r.price) * 1.4) continue;
    if (a.r.brand && b.r.brand && norm(a.r.brand) !== norm(b.r.brand)) continue;
    if (close(a, b)) parent.set(find(a.r.id), find(b.r.id));
  }
}
const sets = new Map();
for (const x of info) { const p = find(x.r.id); sets.set(p, [...(sets.get(p) ?? []), x.r.id]); }
const probable = [...sets.values()].filter((g) => g.length >= 2 && g.length <= 4).map((g) => g.sort()).filter((g) => !alreadyReviewed(g));

writeFileSync(FILE, JSON.stringify(kept));
writeFileSync(DUPS, JSON.stringify(probable));
console.log({ before, after: kept.length, merged, reviewedMerged, namesChanged, brandsCleared, brandsFilled, notWhite: kept.filter((r) => !r.white).length, probableGroups: probable.length, probableItems: probable.flat().length });
