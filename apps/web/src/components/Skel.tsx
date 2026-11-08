/** Squelette : bloc gris à la forme du contenu, affiché le temps qu'il se charge. */
export function Skel({ className = "" }: { className?: string }) {
  const round = /\brounded/.test(className) ? "" : "rounded-md";
  return <span aria-hidden="true" className={`block animate-pulse bg-sand motion-reduce:animate-none ${round} ${className}`} />;
}
