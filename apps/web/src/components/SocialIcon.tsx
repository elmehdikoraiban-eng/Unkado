/**
 * Logos des réseaux sociaux (pied de page), dessinés ici dans un même style :
 * trait fin et arrondi, cadres ouverts en bas à gauche. Grille 24 × 24.
 */
const FRAME = "M3 14.5V8a5 5 0 0 1 5-5h8a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5H9.5";

const PATHS = {
  instagram: `${FRAME}M12 8.2a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6zM16.9 7.1h.01`,
  facebook: `${FRAME}M15.5 7.5h-1.6a2.9 2.9 0 0 0-2.9 2.9V21M8.8 12.5h5.7`,
  linkedin: `${FRAME}M8 11v6M8 7.8h.01M11.6 17v-6M11.6 13.6a2.6 2.6 0 0 1 5.2 0V17`,
  tiktok: "M13.2 3.5v11.3a3.7 3.7 0 1 1-3.7-3.7M13.2 3.5c.4 2.8 2.4 4.7 5.3 4.9",
  substack: "M5 4h14M5 8h14M5 12h14v8.5l-7-3.9-7 3.9z",
  google: "M18.2 6.2A8.5 8.5 0 1 0 20.5 12h-7.8",
  // Bulle ouverte avec sa pointe en bas à gauche, combiné au centre (dessin inspiré de Tabler Icons, MIT).
  whatsapp: "M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1",
} as const;

export type SocialName = keyof typeof PATHS;

export function SocialIcon({ name, className = "" }: { name: SocialName; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" className={`inline-block shrink-0 ${className}`}>
      <path d={PATHS[name]} />
    </svg>
  );
}
