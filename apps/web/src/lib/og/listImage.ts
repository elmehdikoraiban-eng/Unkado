import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Resvg } from "@resvg/resvg-js";
import satori from "satori";
import sharp from "sharp";
import type { DossierPreview, Locale, OccasionId } from "@mamanona/shared";
import { PRE } from "./titles";

/**
 * Image d'aperçu du lien d'une liste (WhatsApp, Instagram, Facebook…), 1200 x 630, fabriquée à la demande
 * par le serveur du site (pas d'IA) : photo et prénom de la créatrice, « La liste de naissance de Yasmine »,
 * rose pour une fille, bleu pour un garçon, icônes 3D des sujets de la liste, dans la langue de la liste.
 * Polices et icônes : fichiers PNG/TTF de /public/og (satori ne lit ni le WebP ni le WOFF2).
 */

type El = { type: string; props: Record<string, unknown> };
const h = (type: string, style: Record<string, unknown>, ...children: unknown[]): El => ({
  type,
  props: { style, children: children.length === 1 ? children[0] : children },
});
const img = (src: string, style: Record<string, unknown>): El => ({ type: "img", props: { src, style, width: style.width, height: style.height } });

const COLORS = {
  girl: { bg: "#FFF6F9", glow: "#FFD3E3", accent: "#E2477C" },
  boy: { bg: "#F4F8FF", glow: "#CFE2FF", accent: "#2F7BF5" },
  unknown: { bg: "#F8F7FA", glow: "#DCE6FF", accent: "#2F7BF5" },
} as const;

const ICON: Record<OccasionId, string> = {
  naissance: "eveil", mariage: "occ-mariage", fiancailles: "occ-fiancailles", anniversaire: "anniversaire",
  maison: "occ-maison", aid: "occ-aid", diplome: "occ-diplome", autre: "occ-autre",
};
const DEFAULT_TOPICS: Record<OccasionId, string[]> = {
  naissance: ["sommeil", "soins", "repas", "sorties"], mariage: ["cuisine", "table", "linge", "voyage"],
  fiancailles: ["perso", "table", "salon", "voyage"], anniversaire: ["perso", "eveil", "voyage", "table"],
  maison: ["cuisine", "salon", "linge", "electromenager"], aid: ["table", "perso", "vetements", "cuisine"],
  diplome: ["etudes", "voyage", "perso", "salon"], autre: ["perso", "table", "voyage", "salon"],
};
const HAS_ICON = new Set(["aid", "anniversaire", "bricolage", "change", "cuisine", "electromenager", "etudes", "eveil", "linge", "maman", "perso", "repas", "salon", "sante", "sbou3", "soins", "sommeil", "sorties", "table", "valise", "vetements", "voyage"]);

const TXT: Record<Locale, { invite: string; sub: string; zero: string }> = {
  fr: { invite: "t’invite à offrir un cadeau", sub: "Choisis le cadeau que tu veux offrir.", zero: "Zéro doublon." },
  en: { invite: "invites you to give a gift", sub: "Pick the gift you want to give.", zero: "No duplicates." },
  ar: { invite: "تدعوكم لتقديم هدية", sub: "اختاروا الهدية التي تودّون تقديمها", zero: "دون تكرار" },
};

/** Texte latin : satori. Texte arabe : satori ne gère pas bien le sens ni les espaces, on le dessine avec resvg (voir arabic()). */
/** Lettres arabes : la police Almarai du site ne contient que l'arabe, un prénom en lettres latines passe par Figtree. */
const AR = /[\u0600-\u06FF]/;
function words(text: string, style: Record<string, unknown>): El {
  return h("div", { display: "flex", ...style }, text);
}

/**
 * Ligne arabe dessinée par resvg (bonne liaison des lettres, bon sens de lecture), recadrée au plus juste,
 * puis posée comme une image dans la mise en page de satori.
 */
async function arabic(text: string, size: number, weight: 400 | 700, color: string, fonts: string[], marginTop = 0): Promise<El> {
  const esc = text.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const H = Math.round(size * 1.7);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1100" height="${H}"><text x="1090" y="${Math.round(size * 1.2)}" text-anchor="end" direction="rtl" font-family="${weight === 700 ? "Almarai Bold" : "Almarai"}" font-size="${size}" fill="${color}">${esc}</text></svg>`;
  const png = new Resvg(svg, { font: { fontFiles: fonts, loadSystemFonts: false, defaultFontFamily: "Almarai" } }).render().asPng();
  const { data, info } = await sharp(png).trim({ threshold: 1 }).png().toBuffer({ resolveWithObject: true });
  return img(`data:image/png;base64,${data.toString("base64")}`, { width: info.width, height: info.height, marginTop });
}

const cache = new Map<string, Promise<ArrayBuffer>>();
function load(origin: string, path: string): Promise<ArrayBuffer> {
  let p = cache.get(path);
  if (!p) {
    p = fetch(new URL(path, origin)).then((r) => {
      if (!r.ok) throw new Error(`${path} ${r.status}`);
      return r.arrayBuffer();
    });
    p.catch(() => cache.delete(path));
    cache.set(path, p);
  }
  return p;
}
/** resvg lit les polices depuis des fichiers : copie unique dans le dossier temporaire (/tmp sur Vercel). */
let fontPaths: Promise<string[]> | null = null;
function fontFiles(files: Record<string, ArrayBuffer>): Promise<string[]> {
  fontPaths ??= (async () => {
    const dir = await mkdtemp(join(tmpdir(), "og-fonts-"));
    return Promise.all(Object.entries(files).map(async ([n, b]) => { const f = join(dir, n); await writeFile(f, Buffer.from(b)); return f; }));
  })();
  fontPaths.catch(() => { fontPaths = null; });
  return fontPaths;
}
const dataUri = (buf: ArrayBuffer, type = "image/png") => `data:${type};base64,${Buffer.from(buf).toString("base64")}`;

/** Photo de la créatrice en PNG rond 184 px (elle peut être en WebP). Null si absente ou illisible. */
async function avatar(origin: string, url: string | null): Promise<string | null> {
  if (!url) return null;
  try {
    const r = await fetch(new URL(url, origin), { signal: AbortSignal.timeout(2500) });
    if (!r.ok) return null;
    const png = await sharp(Buffer.from(await r.arrayBuffer())).resize(184, 184, { fit: "cover" }).png().toBuffer();
    return `data:image/png;base64,${png.toString("base64")}`;
  } catch {
    return null;
  }
}

export async function renderListImage(p: DossierPreview, origin: string): Promise<Buffer> {
  const rtl = p.lang === "ar";
  const c = COLORS[p.sex];
  const t = TXT[p.lang];
  const topics = [...p.topics.filter((x) => HAS_ICON.has(x)), ...DEFAULT_TOPICS[p.occasion]].filter((x, i, a) => a.indexOf(x) === i).slice(0, 4);

  const [f500, f700, f800, a400, a700, big, av, ...icons] = await Promise.all([
    load(origin, "/og/f/figtree-500.ttf"), load(origin, "/og/f/figtree-700.ttf"), load(origin, "/og/f/figtree-800.ttf"),
    load(origin, "/og/f/almarai-400.ttf"), load(origin, "/og/f/almarai-700.ttf"),
    load(origin, `/og/i/${ICON[p.occasion]}.png`), avatar(origin, p.avatarUrl),
    ...topics.map((x) => load(origin, `/og/i/${x}.png`)),
  ]);

  const name = p.name.trim().slice(0, 28);
  const nameSize = name.length > 16 ? 64 : name.length > 12 ? 76 : name.length > 9 ? 92 : 112;
  const pre = PRE[p.lang][p.occasion];
  const frElide = p.lang === "fr" && pre.endsWith(" de") && /^[aeiouhàâéèêëîïôûü]/i.test(name);
  const preShown = !name ? pre.replace(/ (de|for|لـ)$/, "") : frElide ? `${pre.slice(0, -3)} d’` : pre;
  const by = p.by.slice(0, 24);
  const font = rtl ? "A" : "F";
  const ar = rtl ? await fontFiles({ "almarai-400.ttf": a400, "almarai-700.ttf": a700 }) : [];
  const align = rtl ? "flex-end" : "flex-start";

  const byRow = by
    ? h("div", { display: "flex", flexDirection: rtl ? "row-reverse" : "row", alignItems: "center" },
        av
          ? img(av, { width: 92, height: 92, borderRadius: 46, border: "5px solid #fff", boxShadow: "0 8px 24px rgba(0,0,0,0.12)" })
          : h("div", { display: "flex", width: 92, height: 92, borderRadius: 46, border: "5px solid #fff", background: c.accent, color: "#fff", fontSize: 44, fontWeight: 700, alignItems: "center", justifyContent: "center", fontFamily: font }, by.slice(0, 1).toUpperCase()),
        h("div", { display: "flex", flexDirection: "column", alignItems: align, [rtl ? "marginRight" : "marginLeft"]: 18 },
          (rtl && AR.test(by) ? await arabic(by, 30, 700, "#0D0D0D", ar) : h("div", { display: "flex", fontSize: 30, fontWeight: 700, fontFamily: "F" }, by)),
          (rtl ? await arabic(t.invite, 26, 400, "#5A5A66", ar, 8) : words(t.invite, { fontSize: 26, color: "#5A5A66", marginTop: 2, fontFamily: font }))))
    : null;

  const text = h("div", { position: "absolute", top: 0, bottom: 0, [rtl ? "right" : "left"]: 80, width: 620, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: align },
    ...[byRow,
      rtl ? await arabic(preShown, 40, 700, "#33333D", ar, by ? 40 : 0) : words(preShown, { marginTop: by ? 34 : 0, fontSize: 40, fontWeight: 500, color: "#33333D", fontFamily: font }),
      name ? (rtl && AR.test(name) ? await arabic(name, nameSize, 700, c.accent, ar, 22) : words(name, { fontSize: nameSize, fontWeight: 800, color: c.accent, lineHeight: 1.1, letterSpacing: -3, fontFamily: "F, A" })) : null,
      h("div", { display: "flex", flexDirection: "column", alignItems: align, marginTop: 18, fontSize: 30, color: "#4A4A55", fontFamily: font },
        rtl ? await arabic(t.sub, 30, 400, "#4A4A55", ar, 6) : words(t.sub, {}), rtl ? await arabic(t.zero, 30, 700, c.accent, ar, 14) : words(t.zero, { color: c.accent, fontWeight: 700, marginTop: 4 })),
    ].filter(Boolean));

  const SPOTS: [number, number, number, number][] = [[0, 20, 120, -8], [330, 0, 110, 8], [360, 330, 120, -6], [10, 360, 105, 6]];
  const art = h("div", { position: "absolute", [rtl ? "left" : "right"]: 50, top: 65, width: 500, height: 500, display: "flex" },
    img(dataUri(big), { position: "absolute", left: 105, top: 100, width: 290, height: 290 }),
    ...icons.map((buf, i) => {
      const [x, y, s, r] = SPOTS[i];
      return h("div", { position: "absolute", left: x, top: y, width: s, height: s, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(255,255,255,0.78)", borderRadius: 28, boxShadow: "0 10px 30px rgba(0,0,0,0.08)", transform: `rotate(${r}deg)` },
        img(dataUri(buf), { width: s - 20, height: s - 20 }));
    }));

  const logo = h("div", { position: "absolute", bottom: 42, [rtl ? "right" : "left"]: 80, display: "flex", alignItems: "center", fontFamily: "F", fontSize: 30, fontWeight: 700, color: "#0D0D0D" },
    img(`data:image/svg+xml;base64,${Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="8 -675.5 820 820"><path fill="#2f7bf5" d="M31 -547C31 -150 228 16 418 16S805 -150 805 -547H670C670 -312 548 -228 418 -228S166 -312 166 -547Z"/></svg>').toString("base64")}`, { width: 40, height: 40, marginRight: 10 }),
    "unkado.com");

  const root = h("div", { width: 1200, height: 630, display: "flex", position: "relative", color: "#0D0D0D", backgroundColor: c.bg, backgroundImage: `radial-gradient(circle at ${rtl ? "22%" : "78%"} 45%, ${c.glow} 0%, ${c.bg} 62%)` },
    text, art, logo);

  const svg = await satori(root as never, {
    width: 1200,
    height: 630,
    fonts: [
      { name: "F", data: f500, weight: 500, style: "normal" },
      { name: "F", data: f700, weight: 700, style: "normal" },
      { name: "F", data: f800, weight: 800, style: "normal" },
      { name: "A", data: a400, weight: 400, style: "normal" },
      { name: "A", data: a700, weight: 700, style: "normal" },
    ],
  });
  const png = new Resvg(svg, { fitTo: { mode: "width", value: 1200 } }).render().asPng();
  // JPEG : 3 à 4 fois plus léger que le PNG, WhatsApp l'affiche plus vite.
  return sharp(png).jpeg({ quality: 86, mozjpeg: true }).toBuffer();
}
