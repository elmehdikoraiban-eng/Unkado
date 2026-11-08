/**
 * Petite pluie de confettis aux quatre couleurs de la charte (bleu, rose, jaune, vert),
 * pour les moments de joie : liste créée, cadeau payé. Sans bibliothèque, ~40 éléments, retirés après 2,5 s.
 * Rien ne se passe si la personne préfère moins d'animations.
 */
const COLORS = ["var(--color-logo-blue)", "var(--color-logo-pink)", "var(--color-logo-yellow)", "var(--color-logo-green)"];

export function confetti(count = 40) {
  if (typeof window === "undefined") return;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  const layer = document.createElement("div");
  layer.setAttribute("aria-hidden", "true");
  layer.className = "confetti-layer";
  for (let i = 0; i < count; i++) {
    const p = document.createElement("span");
    p.className = "confetti-piece";
    p.style.setProperty("--x", `${Math.random() * 100}vw`);
    p.style.setProperty("--dx", `${(Math.random() - 0.5) * 160}px`);
    p.style.setProperty("--r", `${(Math.random() - 0.5) * 720}deg`);
    p.style.setProperty("--d", `${1.4 + Math.random() * 0.9}s`);
    p.style.setProperty("--delay", `${Math.random() * 0.25}s`);
    p.style.background = COLORS[i % COLORS.length];
    if (i % 3 === 0) p.style.borderRadius = "50%";
    layer.appendChild(p);
  }
  document.body.appendChild(layer);
  window.setTimeout(() => layer.remove(), 2600);
}

/** Clé posée juste avant d'ouvrir une liste qui vient d'être créée. */
export const NEW_LIST_KEY = "mn_new_list";
