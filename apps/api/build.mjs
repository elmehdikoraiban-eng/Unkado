// Construit l'API pour Vercel (Build Output API v3) : une seule fonction qui sert les 5 services.
// Une fonction par service voulait dire jusqu'à 3 démarrages à froid par page (session, catalogue, réglages) :
// avec une seule, elle reste chaude bien plus souvent et chaque page n'en réveille qu'une.
import { mkdir, rm, writeFile } from "node:fs/promises";
import { build } from "esbuild";

const SERVICES = ["auth", "catalogue", "dossiers", "paiements", "admin"];
const FUNCTION = "all";
const OUT = ".vercel/output";

// Modules facultatifs que Nest charge seulement s'ils sont installés : on ne les embarque pas.
const OPTIONAL = [
  "@nestjs/microservices",
  "@nestjs/websockets",
  "@nestjs/websockets/socket-module",
  "@nestjs/microservices/microservices-module",
  "class-validator",
  "class-transformer",
  "class-transformer/storage",
  "@fastify/static",
  "pg",
];

await rm(OUT, { recursive: true, force: true });

{
  const dir = `${OUT}/functions/api/${FUNCTION}.func`;
  await mkdir(dir, { recursive: true });
  await build({
    entryPoints: ["src/functions/api.ts"],
    outfile: `${dir}/index.js`,
    bundle: true,
    platform: "node",
    target: "node24",
    format: "cjs",
    minify: true,
    keepNames: true,
    sourcemap: false,
    external: OPTIONAL,
    tsconfig: "tsconfig.json",
    footer: { js: "module.exports = module.exports.default ?? module.exports;" },
    logLevel: "warning",
  });
  await writeFile(
    `${dir}/.vc-config.json`,
    JSON.stringify({ runtime: "nodejs24.x", handler: "index.js", launcherType: "Nodejs", shouldAddHelpers: false, maxDuration: 15 }, null, 2),
  );
}

const routes = [
  ...SERVICES.map((s) => ({ src: `^/api/${s}(?:/.*)?$`, dest: `/api/${FUNCTION}` })),
  // Photos de produits envoyées avant la migration.
  { src: "^/api/photo/.*$", dest: `/api/${FUNCTION}` },
  // Page Contact : servie par le service admin, qui range les messages.
  { src: "^/api/contact/?$", dest: `/api/${FUNCTION}` },
  // Suivi des visites (pages vues, clics) : servi par le service admin, mais à l'adresse /api/track.
  { src: "^/api/track/?$", dest: `/api/${FUNCTION}` },
  { handle: "filesystem" },
];
await mkdir(`${OUT}/static`, { recursive: true });
await writeFile(`${OUT}/static/index.html`, "<!doctype html><title>API Mamanona</title><p>API Mamanona : /api/auth, /api/catalogue, /api/dossiers, /api/paiements, /api/admin</p>\n");
await writeFile(`${OUT}/config.json`, JSON.stringify({ version: 3, routes }, null, 2));
console.log(`API construite : ${SERVICES.length} services dans une fonction (${OUT}/functions/api/${FUNCTION}.func)`);
