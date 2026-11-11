import { useEffect, useState } from "react";
import type { CartView } from "@mamanona/shared";
import { fetchCart } from "@/lib/actions";

/**
 * Panier partagé par toute la page : l'icône 🛒 en haut, la boutique « Acheter pour moi » et sa barre du bas
 * lisent le même état. Un seul appel réseau, puis `refreshCart()` après chaque ajout, annulation ou paiement.
 */

let state: CartView | null = null;
let pending: Promise<void> | null = null;
const subs = new Set<(c: CartView | null) => void>();

const signedIn = () => typeof document !== "undefined" && document.cookie.split("; ").includes("mn_in=1");

export function refreshCart(): Promise<void> {
  if (!signedIn()) {
    state = null;
    subs.forEach((f) => f(state));
    return Promise.resolve();
  }
  pending = fetchCart().then((c) => {
    state = c;
    subs.forEach((f) => f(state));
  });
  return pending;
}

/** Ouvre le panneau du panier depuis n'importe quel îlot de la page. */
export const openCart = () => window.dispatchEvent(new Event("mn:cart-open"));

export function useCart(): CartView | null {
  const [cart, setCart] = useState<CartView | null>(state);
  useEffect(() => {
    subs.add(setCart);
    if (!state && !pending) void refreshCart();
    // Connexion ou déconnexion pendant la visite : on relit le panier.
    const onAuth = () => void refreshCart();
    window.addEventListener("mn-auth", onAuth);
    return () => {
      subs.delete(setCart);
      window.removeEventListener("mn-auth", onAuth);
    };
  }, []);
  return cart;
}

// Un cadeau d'une liste compte pour 1, même s'il contient plusieurs pièces (« × 3 ») ; un achat pour soi compte ses unités.
export const cartCount = (c: CartView | null) => c?.groups.reduce((n, g) => n + g.items.reduce((m, i) => m + (g.kind === "self" ? i.qty : 1), 0), 0) ?? 0;

export { FREE_SHIPPING } from "@mamanona/shared";
