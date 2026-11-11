import { useEffect, useState } from "react";
import { visibleOccasions, type Occasion } from "@mamanona/shared";

/**
 * Occasions cachées depuis l'admin, lues dans le navigateur (les pages préparées ne les connaissent pas).
 * Gardées dans le navigateur pour que la visite suivante soit tout de suite juste, puis relues à chaque page.
 */
export const OCC_KEY = "mn_occ_hidden";

export function cachedHidden(): string | null {
  try { return localStorage.getItem(OCC_KEY); } catch { return null; }
}

let pending: Promise<string | null> | null = null;
export function loadHidden(): Promise<string | null> {
  pending ??= fetch("/api/catalogue/settings", { headers: { accept: "application/json" } })
    .then((r) => (r.ok ? (r.json() as Promise<{ occasions_hidden?: string }>) : null))
    .then((s) => {
      if (!s) return null;
      const v = s.occasions_hidden ?? "";
      try { localStorage.setItem(OCC_KEY, v); } catch { /* navigation privée */ }
      return v;
    })
    .catch(() => null);
  return pending;
}

/** Occasions visibles ; `ready` : on sait (cache du navigateur ou serveur) ; `fresh` : la réponse vient du serveur. */
export function useVisibleOccasions(): { list: Occasion[]; ready: boolean; fresh: boolean } {
  const [hidden, setHidden] = useState<string | null>(null);
  const [fresh, setFresh] = useState(false);
  useEffect(() => {
    const c = cachedHidden();
    if (c !== null) setHidden(c);
    let live = true;
    void loadHidden().then((v) => { if (live) { setHidden(v ?? c ?? ""); setFresh(v !== null); } });
    return () => { live = false; };
  }, []);
  return { list: visibleOccasions(hidden), ready: hidden !== null, fresh };
}
