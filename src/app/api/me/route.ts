import { NextResponse } from "next/server";
import { dossiersOf } from "@/lib/server/dossiers";
import { currentUser, SIGNED_IN_COOKIE } from "@/lib/server/session";

/** Donne au menu du haut qui est connecté, et remet le repère « mn_in » pour les sessions ouvertes avant qu'il existe. */
export async function GET() {
  const user = await currentUser().catch(() => null);
  const latest = user ? (await dossiersOf(user.id).catch(() => []))[0]?.code ?? null : null;
  const body = user
    ? { signedIn: true, id: user.id, name: user.name, role: user.role, avatarUrl: user.avatarUrl, latest }
    : { signedIn: false };
  const res = NextResponse.json(body, { headers: { "cache-control": "no-store" } });
  if (user) res.cookies.set(SIGNED_IN_COOKIE, "1", { sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 365 * 2 });
  else res.cookies.delete(SIGNED_IN_COOKIE);
  return res;
}
