/**
 * Checklist de naissance en PDF (fr, ar, en), design épuré « à la OpenAI » : blanc, texte noir, traits fins, seul le logo en bleu.
 * Lancer après un changement des prix : `npx tsx scripts/checklist-pdf.ts` (depuis apps/web). Sortie : public/checklist/*.pdf.
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { CATEGORIES, ITEMS, type Locale } from "@mamanona/shared";
import { NAISSANCE_PRIX, PRIX_T } from "../src/lib/naissancePrix";
import { LOGO_REST, LOGO_U } from "../src/components/Logo";

const require = createRequire(import.meta.url);
// Playwright est installé sur la machine (pas une dépendance du projet).
const { chromium } = require("playwright") as typeof import("playwright");
const font = (path: string) => readFileSync(path).toString("base64");
const FIGTREE = font(require.resolve("@fontsource-variable/figtree/files/figtree-latin-wght-normal.woff2"));
const FIGTREE_EXT = font(require.resolve("@fontsource-variable/figtree/files/figtree-latin-ext-wght-normal.woff2"));
const ALMARAI = [400, 700, 800].map((w) => [w, font(new URL(`../public/fonts/almarai-${w}.woff2`, import.meta.url).pathname)] as const);

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

function html(lang: Locale): string {
  const ar = lang === "ar";
  const nf = new Intl.NumberFormat(ar ? "ar-MA" : lang === "en" ? "en-US" : "fr-FR", { numberingSystem: "latn" });
  const dh = (n: number) => (ar ? `${nf.format(n)} درهم` : `${nf.format(n)} DH`);
  const name = (id: string) => ITEMS.find((i) => i.id === id)?.name[lang] ?? id;
  const cat = (id: string) => CATEGORIES.find((c) => c.id === id)?.name[lang] ?? id;
  const total = NAISSANCE_PRIX.flatMap((g) => g.rows).reduce((s, r) => s + r.med * (r.qty ?? 1), 0);
  const groups = NAISSANCE_PRIX.map((g) => `
    <section>
      <h2>${esc(cat(g.cat))}</h2>
      ${g.rows.map((r) => `<div class="row"><span class="box"></span><span class="name">${esc(name(r.id))}</span><span class="qty">${r.qty && r.qty > 1 ? `× ${r.qty}` : ""}</span><span class="price">${dh(r.med)}</span></div>`).join("")}
    </section>`).join("");
  return `<!doctype html><html lang="${lang}" dir="${ar ? "rtl" : "ltr"}"><head><meta charset="utf-8"><style>
    @font-face { font-family: Figtree; src: url(data:font/woff2;base64,${FIGTREE}) format("woff2"); font-weight: 300 900; unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215; }
    @font-face { font-family: Figtree; src: url(data:font/woff2;base64,${FIGTREE_EXT}) format("woff2"); font-weight: 300 900; unicode-range: U+0100-024F, U+1E00-1EFF, U+20A0-20AB, U+20AD-20CF, U+2C60-2C7F, U+A720-A7FF; }
    ${ALMARAI.map(([w, b]) => `@font-face { font-family: Almarai; src: url(data:font/woff2;base64,${b}) format("woff2"); font-weight: ${w}; }`).join("\n")}
    @page { size: A4; margin: 18mm 18mm 16mm; }
    * { box-sizing: border-box; margin: 0; }
    body { font-family: ${ar ? "Almarai, Figtree" : "Figtree, Almarai"}, sans-serif; color: #0d0d0d; font-size: 10.5pt; line-height: 1.45; -webkit-print-color-adjust: exact; }
    header { display: flex; justify-content: space-between; align-items: center; }
    .logo { height: 18px; fill: #2f7bf5; }
    .date { color: #8e8e8e; font-size: 9pt; }
    h1 { margin-top: 11mm; font-size: 30pt; font-weight: ${ar ? 800 : 600}; letter-spacing: ${ar ? 0 : "-0.02em"}; line-height: 1.1; }
    .sub { margin-top: 4mm; max-width: 125mm; color: #5d5d5d; font-size: 11.5pt; }
    .grid { margin-top: 9mm; column-count: 2; column-gap: 12mm; }
    section { break-inside: avoid; margin-bottom: 5.5mm; }
    h2 { font-size: 9pt; font-weight: ${ar ? 700 : 600}; color: #8e8e8e; text-transform: ${ar ? "none" : "uppercase"}; letter-spacing: ${ar ? 0 : "0.06em"}; padding-bottom: 2mm; border-bottom: 0.6pt solid #0d0d0d; }
    .row { display: flex; align-items: baseline; gap: 2.5mm; padding: 1.6mm 0; border-bottom: 0.4pt solid #e5e5e5; }
    .box { flex: none; width: 3.2mm; height: 3.2mm; border: 0.8pt solid #0d0d0d; border-radius: 0.8mm; transform: translateY(0.4mm); }
    .name { flex: 1; }
    .qty { color: #8e8e8e; white-space: nowrap; }
    .price { white-space: nowrap; font-variant-numeric: tabular-nums; min-width: 17mm; text-align: end; }
    .total { margin-top: 4mm; display: flex; justify-content: space-between; align-items: baseline; padding: 4mm 0; border-top: 0.6pt solid #0d0d0d; border-bottom: 0.6pt solid #0d0d0d; font-size: 12pt; font-weight: ${ar ? 700 : 600}; }
    footer { margin-top: 6mm; display: flex; justify-content: space-between; gap: 8mm; align-items: flex-end; }
    .source { color: #8e8e8e; font-size: 8pt; max-width: 95mm; }
    .cta { font-weight: ${ar ? 700 : 600}; font-size: 10pt; text-align: end; }
  </style></head><body>
    <header><svg class="logo" viewBox="31 -757 3825 773"><path d="${LOGO_U}"/><path d="${LOGO_REST}"/></svg><span class="date">${esc(PRIX_T.updated[lang])}</span></header>
    <h1>${esc(PRIX_T.pdfTitle[lang])}</h1>
    <p class="sub">${esc(PRIX_T.pdfSub[lang])}</p>
    <div class="grid">${groups}</div>
    <div class="total"><span>${esc(PRIX_T.total[lang])}</span><span>≈ ${dh(Math.round(total / 100) * 100)}</span></div>
    <footer><p class="source">${esc(PRIX_T.source[lang])}</p><p class="cta">${esc(PRIX_T.cta[lang])}</p></footer>
  </body></html>`;
}

const browser = await chromium.launch();
const page = await browser.newPage();
for (const lang of ["fr", "ar", "en"] as const) {
  await page.setContent(html(lang), { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  const path = new URL(`../public/checklist/liste-de-naissance-maroc-${lang}.pdf`, import.meta.url).pathname;
  await page.pdf({ path, format: "A4", printBackground: true, preferCSSPageSize: true });
  console.log("écrit", path);
}
await browser.close();
