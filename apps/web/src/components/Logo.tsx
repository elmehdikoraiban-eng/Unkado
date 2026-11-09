import { BRAND } from "@mamanona/shared";

/** Logo texte (le nom vient de BRAND) : cœur rose, puis les lettres alternent les quatre couleurs de la charte (bleu, rose, jaune, vert). */
const LETTER_COLORS = ["text-logo-blue", "text-logo-pink", "text-logo-yellow", "text-logo-green"];

export function Logo({ className = "text-[1.4rem]" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 font-semibold tracking-tight text-ink ${className}`} dir="ltr">
      <svg viewBox="0 0 100 90" aria-hidden="true" className="anim-beat h-[0.9em] w-[0.9em] text-lilac">
        <path fill="currentColor" d="M50 86C10 58 0 40 0 25A25 25 0 0 1 50 18 25 25 0 0 1 100 25c0 15-10 33-50 61z" />
      </svg>
      <span aria-label={BRAND}>
        {[...BRAND.toLowerCase()].map((ch, i) => (
          <span key={i} aria-hidden="true" className={LETTER_COLORS[i % 4]}>{ch}</span>
        ))}
      </span>
    </span>
  );
}
