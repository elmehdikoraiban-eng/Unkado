/**
 * Logos des réseaux sociaux (pied de page) : les vrais logos, pleins, en une seule couleur.
 * Tracés tirés de Bootstrap Icons 1.11.3 (licence MIT), grille 16 × 16, sauf Instagram et TikTok.
 */
const PATHS = {
  facebook: "M16 8.049c0-4.446-3.582-8.05-8-8.05C3.58 0-.002 3.603-.002 8.05c0 4.017 2.926 7.347 6.75 7.951v-5.625h-2.03V8.05H6.75V6.275c0-2.017 1.195-3.131 3.022-3.131.876 0 1.791.157 1.791.157v1.98h-1.009c-.993 0-1.303.621-1.303 1.258v1.51h2.218l-.354 2.326H9.25V16c3.824-.604 6.75-3.934 6.75-7.951",
  linkedin: "M0 1.146C0 .513.526 0 1.175 0h13.65C15.474 0 16 .513 16 1.146v13.708c0 .633-.526 1.146-1.175 1.146H1.175C.526 16 0 15.487 0 14.854zm4.943 12.248V6.169H2.542v7.225zm-1.2-8.212c.837 0 1.358-.554 1.358-1.248-.015-.709-.52-1.248-1.342-1.248S2.4 3.226 2.4 3.934c0 .694.521 1.248 1.327 1.248zm4.908 8.212V9.359c0-.216.016-.432.08-.586.173-.431.568-.878 1.232-.878.869 0 1.216.662 1.216 1.634v3.865h2.401V9.25c0-2.22-1.184-3.252-2.764-3.252-1.274 0-1.845.7-2.165 1.193v.025h-.016l.016-.025V6.169h-2.4c.03.678 0 7.225 0 7.225z",
  substack: "M15 3.604H1v1.891h14v-1.89ZM1 7.208V16l7-3.926L15 16V7.208zM15 0H1v1.89h14z",
  google: "M15.545 6.558a9.4 9.4 0 0 1 .139 1.626c0 2.434-.87 4.492-2.384 5.885h.002C11.978 15.292 10.158 16 8 16A8 8 0 1 1 8 0a7.7 7.7 0 0 1 5.352 2.082l-2.284 2.284A4.35 4.35 0 0 0 8 3.166c-2.087 0-3.86 1.408-4.492 3.304a4.8 4.8 0 0 0 0 3.063h.003c.635 1.893 2.405 3.301 4.492 3.301 1.078 0 2.004-.276 2.722-.764h-.003a3.7 3.7 0 0 0 1.599-2.431H8v-3.08z",
} as const;

/** Instagram et TikTok : dessinés ici au trait épais, pour le même poids que le « G » de Google. */
const STROKES = {
  instagram: "M5.5 1.6h5a3.9 3.9 0 0 1 3.9 3.9v5a3.9 3.9 0 0 1-3.9 3.9h-5a3.9 3.9 0 0 1-3.9-3.9v-5a3.9 3.9 0 0 1 3.9-3.9zM8 5.3a2.7 2.7 0 1 0 0 5.4 2.7 2.7 0 0 0 0-5.4zM11.9 4.1h.01",
  tiktok: "M9.7 1.3v9.3a3.7 3.7 0 1 1-3.7-3.7M9.7 1.3c.3 2.4 2.1 4.1 4.8 4.3",
} as const;

export type SocialName = keyof typeof PATHS | keyof typeof STROKES;

export function SocialIcon({ name, className = "" }: { name: SocialName; className?: string }) {
  const cls = `inline-block shrink-0 ${className}`;
  if (name in STROKES) {
    return (
      <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={2.3} strokeLinecap="round" strokeLinejoin="round" className={cls}>
        <path d={STROKES[name as keyof typeof STROKES]} />
      </svg>
    );
  }
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor" className={cls}>
      <path d={PATHS[name as keyof typeof PATHS]} />
    </svg>
  );
}
