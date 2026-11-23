import type { ReactNode } from "react";
import { PhotoCarousel } from "@/components/PhotoCarousel";
import { formatMad, type Locale, type ShopProduct } from "@mamanona/shared";

/** Carte produit des boutiques (page Produits et « Voir les modèles » du quiz) : photo, marque, nom, prix, boutique. */
/** « action » : texte d'un bouton en bas de la carte (un clic sur la carte fait l'action, sans fenêtre). */
/** `dark` : bouton noir (questionnaire, choix d'El Mehdi 2026-11-22) ; `guide` : il s'anime pour montrer où toucher. */
export function ProductCard({ p, locale, onOpen, selected = false, action, hidePrice = false, dark = false, guide = false }: { p: ShopProduct; locale: Locale; onOpen: () => void; selected?: boolean; action?: string; hidePrice?: boolean; dark?: boolean; guide?: boolean }) {
  return (
    <button type="button" onClick={onOpen} className={`relative flex h-full w-full flex-col overflow-hidden rounded-[var(--radius-card)] border bg-surface text-start hover:border-pistache ${selected ? "border-pistache ring-2 ring-pistache/40" : "border-line"}`}>
      <img src={p.image ?? ""} alt="" loading="lazy" width="320" height="320" className="aspect-square w-full bg-white object-contain" />
      {selected && <span aria-hidden="true" className="absolute end-2 top-2 flex size-7 items-center justify-center rounded-full bg-pistache text-sm font-bold text-white">✓</span>}
      <span className="flex flex-1 flex-col gap-0.5 p-3">
        {p.brand && <span className="text-xs font-semibold uppercase tracking-wide text-muted">{p.brand}</span>}
        <span className="mb-1.5 line-clamp-2 text-sm font-semibold leading-snug">{p.name[locale]}</span>
        {!hidePrice && <span className="mt-auto pt-1 text-sm"><b>{formatMad(p.price, locale)}</b></span>}
        {action && <span className={`${hidePrice ? "mt-auto" : "mt-2"} rounded-full py-1.5 text-center text-sm font-semibold ${selected ? "bg-pistache text-white" : dark ? "bg-ink text-white" : "border border-pistache text-pistache"} ${guide && !selected ? "anim-cta anim-cta-ink" : ""}`}>{action}</span>}
      </span>
    </button>
  );
}

/** Fiche d'un produit par-dessus la page : photos, marque, nom, prix et un bouton d'action. */
export function ProductSheet({ p, locale, onClose, closeLabel, children, z = "z-[70]" }: { p: ShopProduct; locale: Locale; onClose: () => void; closeLabel: string; children: ReactNode; z?: string }) {
  return (
    <div className={`fixed inset-0 ${z} flex items-end justify-center bg-black/50 sm:items-center sm:p-4`} onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={p.name[locale]} onClick={(e) => e.stopPropagation()} className="max-h-[92vh] w-full overflow-y-auto rounded-t-[var(--radius-card)] bg-surface sm:max-w-md sm:rounded-[var(--radius-card)]">
        <div className="relative bg-white">
          <PhotoCarousel photos={[p.image ?? "", ...p.gallery]} className="aspect-square w-full" />
          <button type="button" onClick={onClose} aria-label={closeLabel} className="absolute end-3 top-3 flex size-9 items-center justify-center rounded-full bg-sand text-lg">×</button>
        </div>
        <div className="grid gap-3 p-5">
          {p.brand && <p className="text-xs font-semibold uppercase tracking-wide text-muted">{p.brand}</p>}
          <h2 className="text-lg font-bold leading-snug">{p.name[locale]}</h2>
          <p className="text-lg"><b>{formatMad(p.price, locale)}</b></p>
          {children}
        </div>
      </div>
    </div>
  );
}
