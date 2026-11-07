import { NextResponse } from "next/server";
import { currentUser, SIGNED_IN_COOKIE } from "@/lib/server/session";

/** Dit au menu si quelqu'un est connecté, et remet le repère « mn_in » pour les sessions ouvertes avant qu'il existe. */
export async function GET() {
  const user = await currentUser().catch(() => null);
  const res = NextResponse.json({ signedIn: !!user }, { headers: { "cache-control": "no-store" } });
  if (user) res.cookies.set(SIGNED_IN_COOKIE, "1", { sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 365 * 2 });
  else res.cookies.delete(SIGNED_IN_COOKIE);
  return res;
}
