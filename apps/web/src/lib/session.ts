import { useEffect, useState } from "react";
import type { DossierSummary, Me } from "@mamanona/shared";

/**
 * Qui regarde la page, vu depuis le navigateur. Sert aux pages préparées à l'avance (accueil, quiz, guides) :
 * le HTML est le même pour tous, puis on demande à l'API qui est connecté et ses listes, une seule fois par page.
 */
export type Session = { me: Me; lists: DossierSummary[] };

let pending: Promise<Session> | null = null;

async function getJson<T>(path: string, fallback: T): Promise<T> {
  try {
    const res = await fetch(`/api/${path}`, { credentials: "same-origin", headers: { accept: "application/json" } });
    return res.ok ? ((await res.json()) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function loadSession(fresh = false): Promise<Session> {
  // Le cookie lisible « mn_in=1 » dit si quelqu'un est connecté : sans lui, aucun appel réseau.
  if (!document.cookie.split("; ").includes("mn_in=1")) return Promise.resolve({ me: { signedIn: false }, lists: [] });
  if (!pending || fresh) {
    // Les deux demandes partent ensemble (le cookie dit déjà qu'on est connecté) : une attente au lieu de deux.
    pending = Promise.all([
      getJson<Me>("auth/me", { signedIn: false }),
      getJson<DossierSummary[]>("dossiers/mine", []),
    ]).then(([me, lists]) => ({ me, lists: me.signedIn && Array.isArray(lists) ? lists : [] }));
  }
  return pending;
}

/** null tant que la réponse n'est pas là ; recharge après une connexion (événement « mn-auth »). */
export function useSession(enabled: boolean): Session | null {
  const [session, setSession] = useState<Session | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    const load = (fresh: boolean) => loadSession(fresh).then((s) => alive && setSession(s));
    load(false);
    const onAuth = () => load(true);
    window.addEventListener("mn-auth", onAuth);
    return () => {
      alive = false;
      window.removeEventListener("mn-auth", onAuth);
    };
  }, [enabled]);
  return session;
}
