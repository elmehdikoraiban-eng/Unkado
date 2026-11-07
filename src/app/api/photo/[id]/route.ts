import { productPhoto } from "@/lib/server/dossiers";

/** Photo d'un produit, envoyée depuis l'admin. L'adresse change à chaque nouvelle photo (?v=…), donc on peut la garder longtemps en cache. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-z0-9-]{2,60}$/.test(id)) return new Response(null, { status: 404 });
  const data = await productPhoto(id).catch(() => null);
  if (!data) return new Response(null, { status: 404 });
  const m = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(data);
  if (!m) return new Response(null, { status: 404 });
  return new Response(Buffer.from(m[2], "base64"), {
    headers: { "content-type": m[1], "cache-control": "public, max-age=31536000, immutable" },
  });
}
