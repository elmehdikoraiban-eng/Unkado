import { createHash, randomUUID } from "node:crypto";
import type { Request } from "express";
import { META_PIXEL_ID } from "@mamanona/shared";
import { readCookie } from "./http";

/**
 * API Conversions de Meta : le serveur envoie le même évènement que le pixel du navigateur
 * (même nom, même event_id), pour que Meta compte les leads même quand le pixel est bloqué.
 * Sans le jeton META_CAPI_TOKEN (variable Vercel), rien n'est envoyé.
 */

export type MetaEventName = "Lead" | "CompleteRegistration";

/** event_id envoyé par le navigateur (en-tête x-meta-event-id), le même que celui du pixel. */
const EVENT_ID_RE = /^[a-z0-9-]{8,64}$/i;

const sha256 = (v: string) => createHash("sha256").update(v).digest("hex");

/** Téléphone marocain au format attendu par Meta : chiffres seuls avec l'indicatif (212…). */
export function normalizePhone(phone: string): string {
  let d = phone.replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("0")) d = `212${d.slice(1)}`;
  return d;
}

export function metaEventId(req: Request): string | null {
  const v = req.headers["x-meta-event-id"];
  return typeof v === "string" && EVENT_ID_RE.test(v) ? v : null;
}

export function buildMetaEvent(
  req: Request,
  name: MetaEventName,
  user: { id: string; email: string | null; phone: string | null },
  eventId: string,
  now = Date.now(),
) {
  const ip = String(req.headers["x-forwarded-for"] ?? req.socket?.remoteAddress ?? "").split(",")[0].trim();
  const ua = req.headers["user-agent"];
  const fbp = readCookie(req, "_fbp");
  const fbc = readCookie(req, "_fbc");
  const referer = req.headers.referer;
  const user_data: Record<string, unknown> = { external_id: [sha256(user.id)] };
  if (user.email) user_data.em = [sha256(user.email.trim().toLowerCase())];
  if (user.phone) user_data.ph = [sha256(normalizePhone(user.phone))];
  if (ip) user_data.client_ip_address = ip;
  if (typeof ua === "string") user_data.client_user_agent = ua;
  if (fbp) user_data.fbp = fbp;
  if (fbc) user_data.fbc = fbc;
  return {
    event_name: name,
    event_time: Math.floor(now / 1000),
    event_id: eventId,
    action_source: "website",
    ...(typeof referer === "string" ? { event_source_url: referer } : {}),
    user_data,
  };
}

/** Envoie l'évènement ; ne bloque jamais la réponse plus de 1,5 s et n'échoue jamais. */
export async function sendMetaEvent(
  req: Request,
  name: MetaEventName,
  user: { id: string; email: string | null; phone: string | null },
  env: NodeJS.ProcessEnv = process.env,
): Promise<void> {
  const pixel = env.META_PIXEL_ID || META_PIXEL_ID;
  const token = env.META_CAPI_TOKEN;
  if (!pixel || !token) return;
  // Bannière cookies : rien ne part chez Meta sans « Accepter » (cookie un_consent=yes).
  if (readCookie(req, "un_consent") !== "yes") return;
  // Sans event_id du navigateur (ancienne page en cache) : un nouveau, rien à dédoublonner.
  const eventId = metaEventId(req) ?? randomUUID();
  const body: Record<string, unknown> = { data: [buildMetaEvent(req, name, user, eventId)] };
  if (env.META_TEST_EVENT_CODE) body.test_event_code = env.META_TEST_EVENT_CODE;
  try {
    const res = await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(pixel)}/events?access_token=${encodeURIComponent(token)}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(1500),
    });
    if (!res.ok) console.warn("meta capi", res.status, (await res.text().catch(() => "")).slice(0, 300));
  } catch (e) {
    console.warn("meta capi", (e as Error).message);
  }
}
