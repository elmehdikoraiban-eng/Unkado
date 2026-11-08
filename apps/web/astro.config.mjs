// @ts-check
import netlify from "@astrojs/netlify";
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";

/**
 * Site Mamanona : pages rendues sur Netlify, îlots React seulement là où il faut de l'interaction.
 * En local, /api/* est relayé vers l'API NestJS (npm run dev -w @mamanona/api, port 4000).
 */
export default defineConfig({
  site: process.env.PUBLIC_SITE_URL || "https://mamanona.netlify.app",
  output: "server",
  adapter: netlify(),
  integrations: [react()],
  trailingSlash: "never",
  build: { inlineStylesheets: "auto" },
  vite: {
    plugins: [tailwindcss()],
    server: { proxy: { "/api": process.env.API_URL || "http://localhost:4000" } },
  },
});
