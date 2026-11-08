/**
 * Icônes de l'interface : au trait, même épaisseur partout.
 * Règle du design system : icônes au trait pour l'interface, illustrations 3D pour le contenu,
 * emojis seulement dans les messages WhatsApp.
 */
export const ICON_PATHS = {
  lock: "M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3",
  mail: "M4 6h16v12H4zM4 7l8 6 8-6",
  whatsapp: "M4 20l1.3-3.9A8 8 0 1 1 8 19zM9 8.5c0 3.5 2.5 6.5 6.5 6.5l1-1.5-2-1-1 .8c-1-.5-2-1.5-2.4-2.5l.8-1-1-2z",
  trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6",
  gift: "M4 10h16v10H4zM3 7h18v3H3zM12 7v13M12 7c-1.5-3-5-3-5-1s3 1 5 1zm0 0c1.5-3 5-3 5-1s-3 1-5 1z",
  box: "M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8",
  truck: "M3 6h11v10H3zM14 10h4l3 3v3h-7M7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
  check: "M5 12.5l4.5 4.5L19 7.5",
  refresh: "M20 11a8 8 0 0 0-14.6-4.5M4 4v4h4M4 13a8 8 0 0 0 14.6 4.5M20 20v-4h-4",
  clip: "M15.5 7.5l-6.4 6.4a2 2 0 1 0 2.8 2.8l7-7a4 4 0 0 0-5.7-5.6l-7 7a6 6 0 0 0 8.5 8.4l5.3-5.3",
  share: "M8 12h8M12 8l4 4-4 4M4 5v14",
  users: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c0-3.3 2.9-5.5 6.5-5.5s6.5 2.2 6.5 5.5M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14.8c2 .7 3.5 2.4 3.5 5.2",
  wave: "M7 13l-2-2.5a1.5 1.5 0 0 1 2.3-1.9L9 10.5V5.5a1.5 1.5 0 0 1 3 0V10m0-4a1.5 1.5 0 0 1 3 0v4m0-2.5a1.5 1.5 0 0 1 3 0V14a6 6 0 0 1-6 6h-1a6 6 0 0 1-4.5-2",
  dot: "M12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2",
  chart: "M4 20h16M7 16v-5M12 16V6M17 16v-8",
  list: "M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01",
  settings: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z",
  // Réseaux sociaux (pied de page), au trait comme le reste.
  instagram: "M4 8a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM17 7h.01",
  facebook: "M17.5 3H15a4.5 4.5 0 0 0-4.5 4.5V10H8v3.5h2.5V21H14v-7.5h2.7l.8-3.5H14V7.5a1 1 0 0 1 1-1h2.5z",
  linkedin: "M4 9.5h3.5V20H4zM5.75 6.5a1.75 1.75 0 1 0 0-3.5 1.75 1.75 0 0 0 0 3.5zM11 20V9.5h3.3v1.6c.6-1.1 1.9-1.9 3.4-1.9 2.4 0 3.8 1.5 3.8 4.4V20H18v-5.6c0-1.4-.6-2.2-1.8-2.2s-1.9.9-1.9 2.2V20z",
  substack: "M5 4h14M5 8h14M5 12h14v8l-7-4-7 4z",
  tiktok: "M14.5 2.5v12.5a4.5 4.5 0 1 1-4.5-4.5M14.5 2.5c.4 3 2.6 5.2 6 5.5",
  google: "M20.5 12a8.5 8.5 0 1 1-2.5-6M20.5 12H12.5",
} as const;

export type IconName = keyof typeof ICON_PATHS;

export function Icon({ name, className = "", fill = false }: { name: IconName; className?: string; fill?: boolean }) {
  // Taille par défaut : celle du texte autour, sauf si une taille est donnée.
  const size = /(^|\s)size-/.test(className) ? "" : "size-[1.1em]";
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill={fill ? "currentColor" : "none"} stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" className={`inline-block shrink-0 align-[-0.15em] ${size} ${className}`}>
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}
