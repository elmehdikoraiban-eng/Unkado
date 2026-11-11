import { useEffect, useRef } from "react";

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Clavier et lecteur d'écran dans une fenêtre : à l'ouverture le focus entre dans la fenêtre,
 * Tab tourne dedans, Échap la ferme (si onEscape est donné), et à la fermeture le focus revient
 * au bouton qui l'avait ouverte. À poser sur l'élément role="dialog".
 */
export function useDialogFocus<T extends HTMLElement>(active: boolean, onEscape?: () => void) {
  const ref = useRef<T>(null);
  const esc = useRef(onEscape);
  esc.current = onEscape;
  useEffect(() => {
    if (!active) return;
    const from = document.activeElement as HTMLElement | null;
    const box = ref.current;
    if (box && !box.contains(document.activeElement)) {
      if (!box.hasAttribute("tabindex")) box.setAttribute("tabindex", "-1");
      box.focus({ preventScroll: true });
    }
    const onKey = (e: KeyboardEvent) => {
      const el = ref.current;
      if (!el) return;
      if (e.key === "Escape" && esc.current) { esc.current(); return; }
      if (e.key !== "Tab") return;
      const items = [...el.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((x) => x.offsetParent !== null);
      if (!items.length) { e.preventDefault(); return; }
      const first = items[0], last = items[items.length - 1];
      const at = document.activeElement;
      if (!el.contains(at)) { e.preventDefault(); first.focus(); }
      else if (e.shiftKey && (at === first || at === el)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && at === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      // Le bouton d'origine existe encore : on y revient, pour ne pas renvoyer le clavier en haut de la page.
      if (from && document.contains(from)) from.focus({ preventScroll: true });
    };
  }, [active]);
  return ref;
}
