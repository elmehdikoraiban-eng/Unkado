/**
 * Pixel Meta côté navigateur. Le même event_id part à l'API (en-tête x-meta-event-id) :
 * Meta voit l'évènement du pixel et celui du serveur, et n'en compte qu'un.
 */

declare global {
  interface Window { fbq?: (...args: unknown[]) => void; dataLayer?: unknown[] }
}

export type MetaEvent = "Lead" | "CompleteRegistration";

export function newMetaEventId(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
  }
}

/** Nom de l'évènement pour Google Tag Manager (noms standard de Google Analytics). */
const GTM_EVENT: Record<MetaEvent, string> = { Lead: "generate_lead", CompleteRegistration: "sign_up" };

export function trackMeta(name: MetaEvent, eventId: string) {
  try {
    window.dataLayer?.push({ event: GTM_EVENT[name], event_id: eventId });
  } catch {
    /* rien */
  }
  try {
    window.fbq?.("track", name, {}, { eventID: eventId });
  } catch {
    /* pixel bloqué : le serveur l'envoie quand même */
  }
}
