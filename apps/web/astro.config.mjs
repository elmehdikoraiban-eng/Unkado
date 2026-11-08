// @ts-check
import react from "@astrojs/react";
import vercel from "@astrojs/vercel";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, passthroughImageService } from "astro/config";

/**
 * Site Mamanona : pages rendues sur Vercel, îlots React seulement là où il faut de l'interaction.
 * L'API NestJS est servie dans le même déploiement (/api/*, voir scripts/vercel-build.mjs à la racine).
 * En local, /api/* est relayé vers l'API (npm run dev -w @mamanona/api, port 4000).
 */
export default defineConfig({
  site: process.env.PUBLIC_SITE_URL || "https://mamanona.vercel.app",
  output: "server",
  adapter: vercel({ maxDuration: 15 }),
  integrations: [react()],
  trailingSlash: "never",
  build: { inlineStylesheets: "auto" },
  // Pas de retouche d'images côté serveur : fonction plus légère, démarrage plus rapide.
  image: { service: passthroughImageService() },
  // Anciennes pages de la v1, retirées : on renvoie vers le nouveau parcours.
  redirects: {
    "/[lang]/ma-liste": "/[lang]/moi",
    "/[lang]/liste/[code]": "/[lang]",
  },
  vite: {
    plugins: [tailwindcss()],
    server: { proxy: { "/api": process.env.API_URL || "http://localhost:4000" } },
  },
});
