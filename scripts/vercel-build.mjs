// Construit tout Mamanona pour un seul projet Vercel (Build Output API v3) :
// le site Astro (une fonction de rendu + fichiers statiques) et les 5 services de l'API NestJS
// (une fonction chacun), servis à la même adresse. Le navigateur appelle /api/* sans relais.
import { execSync } from "node:child_process";
import { cp, readFile, readdir, rm, writeFile } from "node:fs/promises";

const OUT = ".vercel/output";
const WEB = "apps/web/.vercel/output";
const API = "apps/api/.vercel/output";
const run = (cmd) => execSync(cmd, { stdio: "inherit" });

run("npm run build -w @mamanona/api");
run("npm run build -w @mamanona/web");

// Le site d'abord, puis on y ajoute les fonctions de l'API.
await rm(OUT, { recursive: true, force: true });
await cp(WEB, OUT, { recursive: true, verbatimSymlinks: true });
for (const fn of await readdir(`${API}/functions/api`)) {
  await cp(`${API}/functions/api/${fn}`, `${OUT}/functions/api/${fn}`, { recursive: true });
}

// Routes : en-têtes de sécurité partout, l'API avant toutes les pages, puis les routes d'Astro.
const api = JSON.parse(await readFile(`${API}/config.json`, "utf8")).routes.filter((r) => r.dest);
const web = JSON.parse(await readFile(`${WEB}/config.json`, "utf8"));
const security = {
  src: "^/(.*)$",
  headers: {
    "X-Frame-Options": "DENY",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
    // HTTPS obligatoire pendant 2 ans, même si quelqu'un tape « http:// ».
    "Strict-Transport-Security": "max-age=63072000; includeSubDomains",
    // Politique de contenu minimale, sans toucher aux scripts du site : pas d'intégration dans un autre site,
    // pas de <base> ni de plugin, et les formulaires ne repartent que vers le site lui-même.
    "Content-Security-Policy": "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'",
  },
  continue: true,
};
// Anciennes pages de la v1, retirées : on renvoie vers le nouveau parcours.
const legacy = [
  { src: "^/(fr|ar|en)/ma-liste$", headers: { Location: "/$1/moi" }, status: 301 },
  { src: "^/(fr|ar|en)/liste/[^/]+$", headers: { Location: "/$1" }, status: 301 },
];
// Adresse officielle : https://unkado.com. L'ancienne adresse Vercel et le « www » y renvoient (chemin et ?ref= gardés).
const host = (value) => ({ src: "^/(.*)$", has: [{ type: "host", value }], headers: { Location: "https://unkado.com/$1" }, status: 308 });
const canonicalHost = [host("mamanona.vercel.app"), host("www.unkado.com")];
// « unkado.com » tout court : Vercel sert directement l'accueil préparé dans la langue du visiteur (fr, ar ou en,
// français si le navigateur n'en dit rien), sans redirection : un aller-retour de moins avant le premier affichage
// (PageSpeed comptait ~0,75 s de redirection). Un petit script de Base.astro remet ensuite /fr dans la barre d'adresse.
// Autres langues de navigateur : la fonction décide comme avant (src/middleware.ts). ?ref= reste dans l'adresse.
const toLang = (lang, cond) => ({ src: "^/$", ...cond, dest: `/${lang}/index.html`, headers: { Vary: "Accept-Language" } });
const rootLang = [
  toLang("fr", { missing: [{ type: "header", key: "accept-language" }] }),
  ...["fr", "ar", "en"].map((l) => toLang(l, { has: [{ type: "header", key: "accept-language", value: `^${l}.*` }] })),
];
// Images, polices et icônes du dossier public (noms sans empreinte, contrairement à /_astro/) : gardées un jour par le
// navigateur au lieu d'être revérifiées une par une à chaque page ; après un changement, la visite suivante les met à jour.
const assets = {
  src: "^/(?:(?:avatars|b|fonts|guides|illus|logos|occasions|photos|produits|quiz|video)/.+|hero-bebe\\.webp|icon\\.svg)$",
  headers: { "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800" },
  continue: true,
};
web.routes = [security, assets, ...canonicalHost, ...rootLang, ...legacy, ...api, ...web.routes];
await writeFile(`${OUT}/config.json`, JSON.stringify(web, null, 2));

// Toutes les fonctions à Francfort, à côté de la base Neon (eu-central-1) : chaque requête à la base reste locale.
const REGIONS = ["fra1"];
for (const dir of [`${OUT}/functions/_render.func`, ...(await readdir(`${OUT}/functions/api`)).map((f) => `${OUT}/functions/api/${f}`)]) {
  const file = `${dir}/.vc-config.json`;
  await writeFile(file, JSON.stringify({ ...JSON.parse(await readFile(file, "utf8")), regions: REGIONS }, null, 2));
}

// Tables à jour avant la mise en ligne (rien à faire si elles le sont déjà).
// Seulement pour la production : un aperçu de branche ne touche jamais au schéma de la base.
const prod = !process.env.VERCEL_ENV || process.env.VERCEL_ENV === "production";
if (prod) run("npm run migrate -w @mamanona/api"); // sans base configurée, le script ne fait rien
else console.log("Aperçu : migrations sautées.");

console.log(`Prêt : site + ${api.length} routes d'API dans ${OUT}`);
