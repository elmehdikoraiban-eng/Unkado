import type { APIRoute } from "astro";
import type { DossierPreview } from "@mamanona/shared";
import { renderListImage } from "@/lib/og/listImage";

/**
 * Image d'aperçu du lien d'une liste : /og/l/<code>.jpg (voir lib/og/listImage.ts).
 * Gardée 1 h par le CDN de Vercel ; liste absente ou non partagée : l'image générale du site.
 */
export const prerender = false;

export const GET: APIRoute = async ({ params, locals, url, redirect }) => {
  const code = params.code ?? "";
  const p = await locals.api.preview(code);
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
