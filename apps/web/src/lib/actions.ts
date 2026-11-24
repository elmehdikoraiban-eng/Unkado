import { newMetaEventId, trackMeta, type MetaEvent } from "./meta";
import type { CartView, DossierBrowse, PotContribution, PreviewProduct, PublicSettings, Result, SelfOrder, ShopProduct } from "@mamanona/shared";

/**
 * Appels à l'API depuis le navigateur. Le site et l'API sont servis à la même adresse sur Vercel, donc le cookie de session part tout seul avec chaque appel.
 */

type Body = Record<string, unknown> | undefined;

async function call<T = object>(method: "GET" | "POST" | "PUT" | "DELETE", path: string, body?: Body, extra?: Record<string, string>): Promise<Result<T>> {
  try {
    const res = await fetch(`/api/${path}`, {
      method,
      credentials: "same-origin",
      headers: body || extra ? { ...(body ? { "content-type": "application/json" } : {}), ...extra } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = (await res.json().catch(() => null)) as (Result<T> & { field?: string }) | null;
    if (data && typeof data === "object" && "ok" in data) return data;
    return { ok: false, reason: "error" };
  } catch {
    return { ok: false, reason: "error" };
  }
}

/** Une saisie refusée par l'API devient la raison que les formulaires savent déjà afficher. */
function fieldReason<T>(r: Result<T> & { field?: string }): Result<T> {
  if (r.ok || r.reason !== "invalid") return r;
  const f = r.field;
  return { ok: false, reason: f === "email" ? "email" : f === "phone" ? "phone" : f === "password" ? "short" : "invalid" };
}

const enc = encodeURIComponent;

/** Appel qui compte pour la pub Meta : pixel et API Conversions avec le même event_id. */
async function tracked<T>(event: MetaEvent, method: "POST", path: string, body: Body): Promise<Result<T>> {
  const eventId = newMetaEventId();
  const r = await call<T>(method, path, body, { "x-meta-event-id": eventId });
  if (r.ok) trackMeta(event, eventId);
  return r;
}

// ——— Compte ———

export const signupAction = async (input: Body) => fieldReason(await tracked("CompleteRegistration", "POST", "auth/signup", input));
export const loginAction = async (input: Body) => {
  const r = await call("POST", "auth/login", input);
  return !r.ok && r.reason === "invalid" ? ({ ok: false, reason: "wrong" } as const) : r;
};
/** L'e-mail a-t-il déjà un compte (avec mot de passe) ? Création de compte en deux temps : l'e-mail d'abord. */
export const emailCheckAction = (email: string) => call<{ exists: boolean }>("POST", "auth/email", { email });
export const logoutAction = () => call("POST", "auth/logout");
/** Mot de passe oublié : envoi du lien, vérification du lien, nouveau mot de passe (connecte la personne). */
export const forgotAction = (email: string, lang: string) => call("POST", "auth/forgot", { email, lang });
export const resetCheckAction = (token: string) => call("POST", "auth/reset/check", { token });
export const resetAction = (token: string, password: string) => call("POST", "auth/reset", { token, password });
export const updateAccountAction = async (input: Body) => fieldReason(await call("PUT", "auth/account", input));
export const avatarAction = (input: { photo: string | null }) => call<{ url: string | null }>("PUT", "auth/avatar", input);

// ——— Liste ———

export const previewProductsAction = (input: Body) => call<{ products: PreviewProduct[] }>("POST", "catalogue/preview", input);
export const createDossierAction = (input: Body) => tracked<{ code: string }>("Lead", "POST", "dossiers", input);
export const unlockAction = async ({ code, password }: { code: string; password: string }) => {
  const r = await call("POST", `dossiers/${enc(code)}/unlock`, { password });
  return !r.ok && r.reason === "invalid" ? ({ ok: false, reason: "wrong" } as const) : r;
};
export const resetAccessAction = ({ code }: { code: string }) => call<{ password: string }>("POST", `dossiers/${enc(code)}/access/reset`);
export const setSharedAction = ({ code, shared }: { code: string; shared: boolean }) => call("PUT", `dossiers/${enc(code)}/shared`, { shared });
export const setDeliveryAction = ({ code, ...v }: { code: string; city: string; address: string; phone: string }) => call("PUT", `dossiers/${enc(code)}/delivery`, v);
export const pinDossierAction = ({ code, pin }: { code: string; pin: boolean }) => call("PUT", `dossiers/${enc(code)}/pin`, { pin });
export const deleteDossierAction = ({ code }: { code: string }) => call("DELETE", `dossiers/${enc(code)}`);
export const removeItemAction = ({ code, itemId }: { code: string; itemId: string }) => call("DELETE", `dossiers/${enc(code)}/items/${enc(itemId)}`);
export const setRestPotAction = ({ code, on }: { code: string; on: boolean }) => call("PUT", `dossiers/${enc(code)}/rest-pot`, { on });
export const finalizeAction = ({ code }: { code: string }) => call("POST", `dossiers/${enc(code)}/finalize`);

// ——— Cadeaux ———

/** MVP sans vente : « Je l'offre », cadeaux libres et idées du catalogue. */
export const offerAction = (input: { code: string; itemId: string; note?: string }) => call("POST", "dossiers/offer", input);
export const unofferAction = ({ itemId }: { itemId: string }) => call("DELETE", `dossiers/offer/${enc(itemId)}`);
export const addGiftAction = ({ code, ...v }: { code: string; name: string; price?: number; url?: string; note?: string; photo?: string | null }) => call("POST", `dossiers/${enc(code)}/gifts`, v);
export const addProductAction = ({ code, productId, qty }: { code: string; productId: string; qty?: number }) => call("POST", `dossiers/${enc(code)}/products`, qty && qty > 1 ? { productId, qty } : { productId });
/** Onglet « Parcourir » de la créatrice : sujets, réponses et idée de chaque article. */
export const browseAction = (code: string) => call<DossierBrowse>("GET", `dossiers/${enc(code)}/browse`);

export const claimAction = (input: { code: string; itemId: string }) => call("POST", "paiements/claims", input);
export const receiptAction = ({ itemId, receipt, note }: { code: string; itemId: string; receipt: string; note?: string }) => call("PUT", `paiements/claims/${enc(itemId)}/receipt`, { receipt, note });
export const batchAction = (input: { code: string }) => call<{ reference: string }>("POST", "paiements/batch", input);
export const batchReceiptAction = (input: { code: string; reference: string; receipt: string; note?: string }) => call("PUT", "paiements/batch/receipt", input);
export const contributeAction = (input: { code: string; amount: number }) => call<PotContribution>("POST", "paiements/contributions", input);
export const contributionReceiptAction = ({ id, receipt, note }: { id: string; receipt: string; note?: string }) => call("PUT", `paiements/contributions/${enc(id)}/receipt`, { receipt, note });
export const cancelContributionAction = ({ id }: { id: string }) => call("DELETE", `paiements/contributions/${enc(id)}`);
export const cancelClaimAction = ({ itemId }: { code: string; itemId: string }) => call("DELETE", `paiements/claims/${enc(itemId)}`);

// ——— « Acheter pour moi » et panier ———

export const addSelfAction = (input: { productId: string; lang: string }) => call("POST", "paiements/self", input);
export const addToListAction = (input: { code: string; productId: string }) => call("POST", "paiements/list", input);
export const removeOneSelfAction = (itemId: string) => call("DELETE", `paiements/self/${enc(itemId)}/one`);
export const cartBatchAction = () => call<{ reference: string; total: number; shipping: number; paid: boolean }>("POST", "paiements/cart/batch");
export const cartReceiptAction = (input: { reference: string; receipt: string; note?: string }) => call("PUT", "paiements/cart/receipt", input);

/** Lectures simples (sans enveloppe { ok }) : le panier, les commandes pour soi. */
async function getJson<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`/api/${path}`, { credentials: "same-origin", headers: { accept: "application/json" } });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}
export const fetchCart = () => getJson<CartView>("paiements/cart");
export const fetchOrders = () => getJson<SelfOrder[]>("paiements/orders");
export const fetchShop = () => getJson<ShopProduct[]>("catalogue/shop");
/** Catalogue des boutiques marocaines : recherche côté serveur (des milliers de produits). */
export const searchShops = (q: string, cat?: string, page = 0, type?: string) =>
  getJson<ShopProduct[]>(`catalogue/search?q=${encodeURIComponent(q)}${cat ? `&cat=${encodeURIComponent(cat)}` : ""}${type ? `&type=${encodeURIComponent(type)}` : ""}&page=${page}`);
export const fetchBank = () => getJson<PublicSettings>("catalogue/settings");

// ——— Admin ———

export const productPhotoAction = (input: { id: string; photo: string | null }) => call<{ url: string | null }>("PUT", `catalogue/products/${enc(input.id)}/photo`, { photo: input.photo });
