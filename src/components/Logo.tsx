/** Logo texte « mamanona » : le deuxième « o » est remplacé par un cœur. */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 text-[1.4rem] font-extrabold tracking-tight text-ink ${className}`} dir="ltr">
      <svg viewBox="0 0 100 90" aria-hidden="true" className="h-[0.9em] w-[0.9em] text-blush">
        <path fill="currentColor" d="M50 86C10 58 0 40 0 25A25 25 0 0 1 50 18 25 25 0 0 1 100 25c0 15-10 33-50 61z" />
      </svg>
      <span>
        maman<span className="text-brand">ona</span>
      </span>
    </span>
  );
}
