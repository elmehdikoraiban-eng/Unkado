import type { DossierPage, DossierSummary, Me, Settings } from "@mamanona/shared";

/**
 * Appels à l'API depuis le serveur Netlify, au nom de la personne qui regarde la page :
 * on transmet son cookie, l'API reconnaît sa session. API_URL = adresse directe de l'API sur Vercel.
 */
const API_URL = (import.meta.env.API_URL || process.env.API_URL || "http://localhost:4000").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(readonly status: number, path: string) {
    super(`API ${status} sur ${path}`);
  }
}

export function serverApi(request: Request) {
  const cookie = request.headers.get("cookie") ?? "";

  async function send<T>(method: string, path: string, body?: unknown): Promise<T> {
    const res = await fetch(`${API_URL}/api/${path}`, {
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
  };
}

export type ServerApi = ReturnType<typeof serverApi>;
