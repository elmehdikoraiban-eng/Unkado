import { NextResponse, type NextRequest } from "next/server";
import { isLocale } from "@/lib/i18n/locales";
import { signInWithToken } from "@/lib/server/session";

/** Lien perso : ouvre la session sur ce téléphone, puis renvoie vers « Mes dossiers ». */
export async function GET(request: NextRequest, { params }: { params: Promise<{ lang: string; token: string }> }) {
  const { lang, token } = await params;
  const locale = isLocale(lang) ? lang : "fr";
  const user = await signInWithToken(token).catch(() => null);
  const url = new URL(`/${locale}/moi${user ? "" : "?lien=invalide"}`, request.url);
  return NextResponse.redirect(url);
}
