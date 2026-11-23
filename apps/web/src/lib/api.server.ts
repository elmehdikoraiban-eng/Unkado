import type { DossierPage, DossierPreview, DossierSummary, Me, Settings } from "@mamanona/shared";

/**
 * Appels à l'API depuis le serveur, au nom de la personne qui regarde la page : on transmet son cookie,
 * l'API reconnaît sa session. Sur Vercel, l'API est servie à la même adresse que le site (/api/*).
 * API_URL permet de viser une autre API ; en local, c'est l'API NestJS sur le port 4000.
 */
const API_URL = (import.meta.env.API_URL || process.env.API_URL || (import.meta.env.DEV ? "http://localhost:4000" : "")).replace(/\/$/, "");

export class ApiError extends Error {
  constructor(readonly status: number, path: string) {
    super(`API ${status} sur ${path}`);
  }
}

export function serverApi(request: Request) {
  const cookie = request.headers.get("cookie") ?? "";
  const base = API_URL || new URL(request.url).origin;

  async function send<T>(method: string, path: string, body?: unknown): Promise<T> {
    const res = await fetch(`${base}/api/${path}`, {
      method,
      headers: { cookie, accept: "application/json", ...(body ? { "content-type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok && res.status !== 400) throw new ApiError(res.status, path);
    return (await res.json()) as T;
  }

  const get = <T>(path: string) => send<T>("GET", path);

  return {
    get,
    send,
    me: () => get<Me>("auth/me").catch((): Me => ({ signedIn: false })),
    myDossiers: () => get<DossierSummary[]>("dossiers/mine").catch((): DossierSummary[] => []),
    dossier: (code: string) => get<DossierPage>(`dossiers/${encodeURIComponent(code)}`),
    settings: () => get<Settings>("catalogue/settings"),
    /** Infos de l'image d'aperçu du lien d'une liste ; null si la liste n'existe pas ou n'est pas partagée. */
    preview: (code: string) =>
      get<DossierPreview | { missing: true }>(`dossiers/${encodeURIComponent(code)}/preview`)
        .then((r) => ("missing" in r ? null : r))
        .catch(() => null),
  };
}

export type ServerApi = ReturnType<typeof serverApi>;
