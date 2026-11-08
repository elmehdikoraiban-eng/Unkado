import type { APIRoute } from "astro";
import { SITE_URL } from "@/lib/site";

export const prerender = true;

export const GET: APIRoute = () =>
  new Response(
    ["User-agent: *", "Allow: /", "Disallow: /fr/d/", "Disallow: /ar/d/", "Disallow: /en/d/", "Disallow: /fr/admin", `Sitemap: ${SITE_URL}/sitemap.xml`, ""].join("\n"),
    { headers: { "content-type": "text/plain; charset=utf-8" } },
  );
