import { z } from "zod";

/**
 * Suivi des visites : d'où arrive une personne (pub Meta, Instagram, WhatsApp, Google…) et ce qu'elle fait sur le site.
 * Le navigateur envoie ses évènements à /api/track ; l'admin les lit dans la fiche d'un compte.
 */

/** Source d'une arrivée sur le site : paramètres utm, identifiants de clic des pubs, site d'où vient la personne. */
export const TrackSource = z.object({
  s: z.string().max(100).optional(), // utm_source
  m: z.string().max(100).optional(), // utm_medium
  c: z.string().max(150).optional(), // utm_campaign
  ct: z.string().max(150).optional(), // utm_content (la pub)
  fb: z.boolean().optional(), // fbclid : clic depuis Facebook ou Instagram
  g: z.boolean().optional(), // gclid : clic depuis une pub Google
  r: z.string().max(120).optional(), // site précédent (nom de domaine)
  ref: z.string().max(30).optional(), // code d'affilié (?ref=)
  l: z.string().max(200).optional(), // page d'arrivée
});
export type TrackSource = z.infer<typeof TrackSource>;

/** « step » : écran du questionnaire atteint (occasion, pour qui, question-1…, sujets, produits, compte). */
export const TRACK_KINDS = ["view", "click", "share", "step"] as const;
export type TrackKind = (typeof TRACK_KINDS)[number];

export const TrackInput = z.object({
  v: z.string().uuid(),
  /** Présente seulement quand la page a été ouverte depuis un autre site ou avec des paramètres de pub. */
  src: TrackSource.optional(),
  e: z.array(z.object({
    k: z.enum(TRACK_KINDS),
    p: z.string().max(200),
    l: z.string().max(80).optional(),
    h: z.string().max(300).optional(),
  })).min(1).max(40),
});

export type TrackEvent = { kind: TrackKind; path: string; label: string | null; href: string | null; source: TrackSource | null; created_at: string };

const has = (v: string | undefined, ...words: string[]) => !!v && words.some((w) => v.toLowerCase().includes(w));
/** Mots courts (« ig », « fb », « wa ») : seulement le mot entier, pour ne pas lire « ig » dans « origine ». */
const is = (v: string | undefined, ...words: string[]) => !!v && words.includes(v.toLowerCase().trim());

/** « Pub Meta », « Instagram », « WhatsApp », « Google », « Direct »… en une étiquette courte pour l'admin. */
export function sourceLabel(src: TrackSource | null | undefined): string {
  if (!src) return "Inconnu";
  const paid = has(src.m, "paid", "cpc", "sponsor", "ads") || is(src.m, "ad", "pub");
  const s = src.s ?? "";
  const r = src.r ?? "";
  if (src.ref) return `Affilié (${src.ref})`;
  if (has(s, "whatsapp") || is(s, "wa") || has(r, "whatsapp", "wa.me")) return "WhatsApp";
  if (has(s, "instagram") || is(s, "ig") || has(r, "instagram")) return paid ? "Pub Instagram" : "Instagram";
  if (has(s, "facebook", "meta") || is(s, "fb") || has(r, "facebook", "fb.com", "fb.me")) return paid ? "Pub Facebook" : "Facebook";
  if (src.fb) return paid || src.c ? "Pub Meta" : "Facebook / Instagram";
  if (src.g || has(s, "google") || has(r, "google.")) return src.g || paid ? "Pub Google" : "Google";
  if (has(s, "tiktok") || has(r, "tiktok")) return "TikTok";
  if (has(s, "linkedin") || has(r, "linkedin", "lnkd.in")) return "LinkedIn";
  if (has(s, "snapchat") || has(r, "snapchat")) return "Snapchat";
  if (has(r, "bing.", "yahoo.", "duckduckgo", "ecosia")) return "Moteur de recherche";
  if (s) return s;
  if (r) return r.replace(/^www\./, "");
  return "Direct";
}
