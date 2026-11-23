import type { APIRoute } from "astro";
import type { Locale } from "@mamanona/shared";
import { renderListImage } from "@/lib/og/listImage";

/**
 * Image d'aperçu du lien d'une liste : /og/l/<code>.jpg (voir lib/og/listImage.ts).
 * Gardée 1 h par le CDN de Vercel ; liste absente ou non partagée : l'image générale du site.
 */
export const prerender = false;

export const GET: APIRoute = async ({ params, locals, url, redirect }) => {
  // /og/l/<code>.jpg ou /og/l/<code>-ar.jpg : la langue du lien partagé (/ar/d/…) passe avant celle de la liste.
  const m = /^(.+?)(?:-(fr|ar|en))?$/.exec(params.code ?? "");
  const code = m?.[1] ?? "";
  const found = await locals.api.preview(code);
  const p = found && m?.[2] ? { ...found, lang: m[2] as Locale } : found;
  if (!p) return redirect("/og-unkado.jpg", 302);
  try {
    const body = await renderListImage(p, url.origin);
    return new Response(new Uint8Array(body), {
      headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=600, s-maxage=3600, stale-while-revalidate=86400" },
    });
  } catch (e) {
    console.error("[og] image de liste", code, e);
    return redirect("/og-unkado.jpg", 302);
  }
};
