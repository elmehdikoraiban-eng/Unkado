// Import du catalogue des boutiques marocaines (2026-11-21).
// Entrée : le dossier « unkado-import » préparé sur le PC d'El Mehdi (products_dedup.jsonl + images/<boutique>/...).
// Sortie : apps/api/data/boutiques.json (lu au déploiement par apps/api/scripts/migrate.ts)
//          et apps/web/public/b/<id>.webp (photo carrée sur fond blanc, 320 px, légère).
// Usage : node scripts/import-boutiques.mjs <dossier-unkado-import>
import { copyFileSync, createReadStream, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createInterface } from "node:readline";
import sharp from "sharp";

const SRC = process.argv[2];
if (!SRC) throw new Error("usage : node scripts/import-boutiques.mjs <dossier>");
const ROOT = join(import.meta.dirname, "..");
const OUT_IMG = join(ROOT, "apps/web/public/b");
const OUT_JSON = join(ROOT, "apps/api/data/boutiques.json");
mkdirSync(OUT_IMG, { recursive: true });
mkdirSync(join(ROOT, "apps/api/data"), { recursive: true });

/** Nom affiché de chaque boutique. */
const SHOPS = { millelunes: "Mille Lunes", gobebe: "GoBébé", bebeshop: "Bébé Shop", monloulou: "Mon Loulou", wlidaty: "Wlidaty", babyandmom: "Baby and Mom", lamaisondubebe: "La Maison du Bébé" };

const norm = (s) => String(s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const slug = (s) => norm(s).replace(/ /g, "-").slice(0, 40).replace(/-$/, "");

// Nos sujets, dans l'ordre où on les teste (le premier qui correspond gagne).
const RULES = [
  ["maman", /\b(maternite|grossesse|future maman|soutien gorge|coussinets? d allaitement|ceinture (de )?(grossesse|post)|post partum|femme enceinte|valise maternite)\b/],
  ["sante", /\b(thermometres?|mouche bebe|aspirateur nasal|humidificateur|pharmacie|sante|securite|barrieres?|bloque porte|cache prise)\b/],
  ["sorties", /\b(poussettes?|sieges? auto|siege bebe voiture|cosy|nacelles?|porte bebes?|echarpe de portage|sacs? a langer|ombrelle|chanceliere|isofix|trottinettes?)\b/],
  ["change", /\b(couches?|lingettes?|table a langer|matelas a langer|baignoires?|cape de bain|sortie de bain|pots? bebe|reducteur|poubelle a couches|change)\b/],
  ["eveil", /\b(jouets?|jeux|jeu|puzzles?|lego|duplo|poupees?|peluches?|doudous?|hochets?|eveil|tapis d eveil|transat|balancelle|trotteur|livres?|figurines?|playmobil|montessori|draisienne|porteur|velos?|construction|pate a modeler|coloriage|musical)\b/],
  ["sommeil", /\b(lits?|berceaux?|berceau|cododo|matelas|gigoteuses?|turbulettes?|draps?|parures?|couffins?|babyphones?|ecoute bebe|veilleuses?|moustiquaires?|tour de lit|chambre|commodes?|armoires?|couvertures?|nid d ange|sommeil)\b/],
  ["repas", /\b(biberons?|tetines?|sucettes?|chaises? hautes?|rehausseur|assiettes?|bols?|couverts?|bavoirs?|gourdes?|tasses?|lunch|repas|sterilisateurs?|chauffe biberon|tire lait|allaitement|lait|robot|mixeur|vaisselle|grignoteuse|alimentation|goupillon)\b/],
  ["soins", /\b(cremes?|shampo\w*|gel|liniment|savons?|huiles?|lotions?|soins?|hygiene|brosses?|peignes?|ciseaux|coupe ongles?|eau de|cosmetiques?|serum|toilette|dentifrice|mustela)\b/],
  ["vetements", /\b(body|bodies|bodys|pyjamas?|grenouilleres?|gilets?|bonnets?|chaussettes?|chaussons?|chaussures?|robes?|pantalons?|t shirts?|tee shirts?|ensembles?|vetements?|manteaux?|combinaisons?|leggings?|jupes?|sweats?|shorts?|chapeaux?|casquettes?|mode)\b/],
];
function category(p) {
  const cats = norm((p.categories ?? []).join(" "));
  const name = norm(p.name);
  for (const text of [name, cats]) for (const [id, re] of RULES) if (re.test(text)) return id;
  return "eveil";
}

async function* lines(file) {
  for await (const line of createInterface({ input: createReadStream(file, "utf8"), crlfDelay: Infinity })) if (line.trim()) yield JSON.parse(line);
}

const file = existsSync(join(SRC, "products_dedup_webp.jsonl")) ? join(SRC, "products_dedup_webp.jsonl") : existsSync(join(SRC, "products_dedup.jsonl")) ? join(SRC, "products_dedup.jsonl") : join(SRC, "products.jsonl");
const rows = [];
const seen = new Set();
let n = 0, skipped = 0;
for await (const p of lines(file)) {
  n++;
  const price = Math.round(Number(p.price_mad));
  // WebP déjà préparés sur le PC (320 px, fond blanc) : on les copie tels quels ; sinon on convertit l'original.
  const webp = p.image_webp && join(SRC, p.image_webp);
  const img = webp && existsSync(webp) ? webp : p.image_file && join(SRC, p.image_file);
  if (!p.name || !(price > 0) || price > 100000 || !img || !existsSync(img)) { skipped++; continue; }
  let id = `${slug(p.shop).slice(0, 12)}-${slug(String(p.id)) || n}`.slice(0, 60).replace(/-$/, "");
  if (seen.has(id)) id = `${id.slice(0, 54)}-${n}`;
  seen.add(id);
  const out = join(OUT_IMG, `${id}.webp`);
  if (!existsSync(out) && img === webp) copyFileSync(img, out);
  if (!existsSync(out)) {
    try {
      const fitted = await sharp(img).flatten({ background: "#ffffff" }).trim({ threshold: 12 }).resize(296, 296, { fit: "inside", withoutEnlargement: false }).toBuffer();
      await sharp({ create: { width: 320, height: 320, channels: 3, background: "#ffffff" } })
        .composite([{ input: fitted, gravity: "center" }]).webp({ quality: 72 }).toFile(out);
    } catch {
      skipped++; continue;
    }
  }
  // Carrousel : jusqu'à 3 photos en plus, déjà sans doublons (préparées sur le PC).
  const gallery = [];
  for (const [i, g] of (p.gallery_webp ?? []).slice(0, 3).entries()) {
    const from = join(SRC, g), to = join(OUT_IMG, `${id}-${i + 1}.webp`);
    if (existsSync(from)) { if (!existsSync(to)) copyFileSync(from, to); gallery.push(`/b/${id}-${i + 1}.webp`); }
  }
  rows.push({
    id, category: category(p), name: String(p.name).replace(/\s+/g, " ").trim().slice(0, 140), brand: p.brand ? String(p.brand).trim().slice(0, 60) : null,
    shop: SHOPS[p.shop] ?? p.shop, url: p.url, price, image: `/b/${id}.webp`, gallery,
    offers: (p.other_offers ?? []).map((o) => ({ shop: SHOPS[o.shop] ?? o.shop, price: Math.round(Number(o.price_mad ?? o.price)), url: o.url })),
  });
  if (rows.length % 500 === 0) console.log(rows.length, "produits…");
}
writeFileSync(OUT_JSON, JSON.stringify(rows));
const byCat = rows.reduce((m, r) => ((m[r.category] = (m[r.category] ?? 0) + 1), m), {});
console.log(`${rows.length} produits gardés sur ${n} (${skipped} sans photo ou sans prix)`, byCat);
