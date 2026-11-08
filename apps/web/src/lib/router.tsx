import { createContext, useContext, useMemo, useSyncExternalStore, type ReactNode } from "react";

/**
 * Navigation pour les îlots React. Dans le navigateur, l'adresse vient de window.location ;
 * pendant le rendu serveur, de la page Astro (voir <WithUrl>, utilisé dans islands.tsx).
 */

export type PageUrl = { pathname: string; search: string };

const UrlContext = createContext<PageUrl>({ pathname: "/", search: "" });
const noop = () => () => {};

export function WithUrl({ url, children }: { url: PageUrl; children: ReactNode }) {
  return <UrlContext.Provider value={url}>{children}</UrlContext.Provider>;
}

export function usePathname(): string {
  const server = useContext(UrlContext);
  return useSyncExternalStore(noop, () => window.location.pathname, () => server.pathname);
}

export function useSearchParams(): URLSearchParams {
  const server = useContext(UrlContext);
  const search = useSyncExternalStore(noop, () => window.location.search, () => server.search);
  return useMemo(() => new URLSearchParams(search), [search]);
}

/** push : aller à une page (chargement complet, pas besoin de refresh après). refresh : recharger la page actuelle. */
export function useRouter() {
  return useMemo(
    () => ({
      push: (href: string) => window.location.assign(href),
      replace: (href: string) => window.location.replace(href),
      refresh: () => window.location.reload(),
    }),
    [],
  );
}
