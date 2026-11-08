// Après « astro build » : ajoute en tête de dist/_redirects le relais /api/* → API NestJS sur Vercel.
// Le navigateur ne parle qu'à Netlify, donc le cookie de connexion reste sur l'adresse du site (Safari ne le bloque pas).
// L'adresse de l'API vient de la variable API_URL du site Netlify.
import { readFile, writeFile } from "node:fs/promises";

const api = (process.env.API_URL || "https://mamanona-api.vercel.app").replace(/\/$/, "");
const file = new URL("../dist/_redirects", import.meta.url);
const current = await readFile(file, "utf8").catch(() => "");
await writeFile(file, `/api/*  ${api}/api/:splat  200!\n${current}`);
console.log(`Relais /api/* → ${api}/api/*`);
