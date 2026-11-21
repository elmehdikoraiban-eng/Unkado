import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ProductCard, ProductSheet } from "@/components/ProductCards";
import { searchShops } from "@/lib/actions";
import type { Locale, ShopProduct } from "@mamanona/shared";

const T = {
  choose: { fr: "Choisir ce modèle", en: "Choose this model", ar: "ختار هاد الموديل" },
  chosen: { fr: "Modèle choisi", en: "Chosen model", ar: "الموديل اللي ختاريتي" },
  more: { fr: "Voir plus", en: "See more", ar: "شوف كثر" },
  close: { fr: "Fermer", en: "Close", ar: "سد" },
  none: { fr: "Pas encore de modèle pour cette idée.", en: "No model yet for this idea.", ar: "مازال ما كاين حتى موديل لهاد الفكرة." },
  sub: { fr: "Les modèles des boutiques au Maroc. Choisis celui que tu veux dans ta liste.", en: "Models from shops in Morocco. Pick the one you want on your list.", ar: "الموديلات ديال المحلات فالمغرب. ختار اللي بغيتي فاللائحة ديالك." },
};

/** « Voir les modèles » du quiz : tous les vrais produits d'une idée, avec les mêmes cartes que la page Produits. */
export function ModelPicker({ locale, type, title, selected, onPick, onClose }: {
  locale: Locale; type: string; title: string; selected: string | null; onPick: (p: ShopProduct) => void; onClose: () => void;
}) {
  const [items, setItems] = useState<ShopProduct[] | null>(null);
  const [page, setPage] = useState(0);
  const [end, setEnd] = useState(false);
  const [open, setOpen] = useState<ShopProduct | null>(null);

  useEffect(() => {
    searchShops("", undefined, 0, type).then((r) => { setItems(r ?? []); setEnd((r ?? []).length < 48); });
  }, [type]);
  useEffect(() => {
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = before; };
  }, []);

  function more() {
    searchShops("", undefined, page + 1, type).then((r) => {
      if (!r) return;
      setItems((old) => [...(old ?? []), ...r]); setPage(page + 1); setEnd(r.length < 48);
    });
  }

  // Par-dessus toute la page (l'étape du quiz est animée, ce qui piégerait la fenêtre sous l'en-tête).
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={title} className="fixed inset-0 z-[85] overflow-y-auto bg-canvas">
      <div className="sticky top-0 z-10 border-b border-line bg-canvas/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3">
          <h2 className="min-w-0 flex-1 truncate text-lg font-bold">{title}</h2>
          <button type="button" onClick={onClose} aria-label={T.close[locale]} className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sand text-lg">×</button>
        </div>
      </div>
      <div className="mx-auto max-w-5xl px-4 pb-10 pt-4">
        <p className="text-sm text-ink-soft">{T.sub[locale]}</p>
        {!items ? (
          <ul aria-busy="true" className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <li key={i} className="aspect-[3/4] animate-pulse rounded-[var(--radius-card)] bg-sand" />)}
          </ul>
        ) : !items.length ? (
          <p className="mt-10 text-center text-sm text-muted">{T.none[locale]}</p>
        ) : (
          <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {items.map((p) => <li key={p.id}><ProductCard p={p} locale={locale} selected={p.id === selected} onOpen={() => setOpen(p)} /></li>)}
          </ul>
        )}
        {!!items?.length && !end && <div className="mt-6 text-center"><button type="button" onClick={more} className="btn btn-secondary">{T.more[locale]}</button></div>}
      </div>
      {open && (
        <ProductSheet p={open} locale={locale} onClose={() => setOpen(null)} closeLabel={T.close[locale]} z="z-[90]">
          <button type="button" disabled={open.id === selected} onClick={() => onPick(open)} className="btn btn-primary w-full disabled:opacity-60">
            {open.id === selected ? `✓ ${T.chosen[locale]}` : T.choose[locale]}
          </button>
        </ProductSheet>
      )}
    </div>,
    document.body,
  );
}
