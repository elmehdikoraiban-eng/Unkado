import type { AnchorHTMLAttributes } from "react";

/** Lien interne : un simple <a>, Astro sert chaque page déjà prête. */
export default function Link({ href, prefetch: _prefetch, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; prefetch?: boolean }) {
  return <a href={href} {...rest} />;
}
