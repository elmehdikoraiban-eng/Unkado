import type { APIRoute } from "astro";
import { LOCALES, OCCASIONS, SALES } from "@mamanona/shared";
import { GUIDES, guideHref } from "@/lib/guides";
import { SITE_URL } from "@/lib/site";

export const prerender = true;

export const GET: APIRoute = () => {
  const pages = ["", ...OCCASIONS.map((o) => `/${o.slug}`), "/quiz", "/guides", "/idees-cadeaux", ...OCCASIONS.map((o) => `/idees-cadeaux/${o.id}`), ...(SALES ? ["/acheter"] : []), "/a-propos", "/presse", "/comment-ca-marche", "/faq", "/contact", ...(SALES ? ["/livraison-paiement"] : []), "/confidentialite", "/cgu", "/mentions-legales"].flatMap((p) =>
    LOCALES.map((l) => {
      const alt = LOCALES.map((x) => `<xhtml:link rel="alternate" hreflang="${x}" href="${SITE_URL}/${x}${p}"/>`).join("");
      return `<url><loc>${SITE_URL}/${l}${p}</loc>${alt}</url>`;
    }),
  );
  const guides = GUIDES.map((g) => `<url><loc>${SITE_URL}${guideHref(g)}</loc><lastmod>${g.updated}</lastmod></url>`);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${[...pages, ...guides].join("")}</urlset>\n`;
  return new Response(xml, { headers: { "content-type": "application/xml; charset=utf-8" } });
};
