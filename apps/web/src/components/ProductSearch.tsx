import { useEffect, useRef, useState, useTransition } from "react";
import { PhotoCarousel } from "@/components/PhotoCarousel";
import { addProductAction, searchShops } from "@/lib/actions";
import { useSession } from "@/lib/session";
import { CATEGORIES, formatMad, type Locale, type ShopProduct } from "@mamanona/shared";

/** Sujets proposés en filtre (ceux que les boutiques bébé remplissent). */
const TOPICS = ["sorties", "sommeil", "repas", "change", "soins", "vetements", "sante", "eveil", "maman"] as const;

const T = {
  placeholder: { fr: "Poussette, biberon, Cybex, Mammia…", en: "Stroller, bottle, Cybex, Mammia…", ar: "پوسيط، بيبرون، Cybex، Mammia…" },
  all: { fr: "Tout", en: "All", ar: "كلشي" },
  more: { fr: "Voir plus", en: "See more", ar: "شوف كثر" },
  none: { fr: "Aucun produit trouvé. Essaie un autre mot.", en: "No product found. Try another word.", ar: "ما لقينا حتى منتوج. جرب كلمة أخرى." },
  start: { fr: "Tape un nom de produit ou de marque, ou choisis un rayon.", en: "Type a product or brand name, or pick a section.", ar: "كتب سمية منتوج ولا ماركة، ولا ختار قسم." },
  at: { fr: "Voir chez {shop}", en: "See at {shop}", ar: "شوف عند {shop}" },
  add: { fr: "Ajouter à ma liste", en: "Add to my list", ar: "زيد للائحة ديالي" },
  added: { fr: "Dans ta liste", en: "In your list", ar: "فاللائحة ديالك" },
  also: { fr: "Aussi chez", en: "Also at", ar: "حتى عند" },
  close: { fr: "Fermer", en: "Close", ar: "سد" },
};

/** Catalogue des boutiques marocaines : recherche, rayons, fiche avec photos et lien vers la boutique. */
export function ProductSearch({ locale }: { locale: Locale }) {
  const [q, setQ] = useState(() => (typeof location === "undefined" ? "" : new URLSearchParams(location.search).get("q") ?? ""));
  const [cat, setCat] = useState<string | null>(null);
  const [items, setItems] = useState<ShopProduct[] | null>(null);
  const [page, setPage] = useState(0);
  const [end, setEnd] = useState(false);
  const [open, setOpen] = useState<ShopProduct | null>(null);
  const session = useSession(true);
  const myList = session?.lists.find((l) => l.owner && l.status === "open");
  const [added, setAdded] = useState<Set<string>>(new Set());
  const [pending, start] = useTransition();
  const seq = useRef(0);

  useEffect(() => {
    const term = q.trim();
    const url = new URL(location.href);
    if (term) url.searchParams.set("q", term); else url.searchParams.delete("q");
    history.replaceState(null, "", url);
    if (term.length < 2 && !cat) { setItems(null); return; }
    const n = ++seq.current;
    const t = setTimeout(() => searchShops(term, cat ?? undefined, 0).then((r) => {
      if (n !== seq.current) return;
      setItems(r ?? []); setPage(0); setEnd((r ?? []).length < 48);
    }), 250);
    return () => clearTimeout(t);
  }, [q, cat]);

  function more() {
    const n = seq.current;
    searchShops(q.trim(), cat ?? undefined, page + 1).then((r) => {
      if (n !== seq.current || !r) return;
      setItems((old) => [...(old ?? []), ...r]); setPage(page + 1); setEnd(r.length < 48);
    });
  }
  function add(p: ShopProduct) {
    if (!myList) { location.href = `/${locale}/quiz`; return; }
    start(async () => {
      const r = await addProductAction({ code: myList.code, productId: p.id });
      if (r.ok) setAdded((s) => new Set(s).add(p.id));
    });
  }

  return (
    <div>
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={T.placeholder[locale]} autoFocus
        className="w-full rounded-full border border-line bg-surface px-5 py-3 text-base outline-none focus:border-pistache" />
      <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1">
        {[null, ...TOPICS].map((id) => {
          const c = id && CATEGORIES.find((x) => x.id === id);
          return (
            <button key={id ?? "all"} type="button" onClick={() => setCat(id)}
              className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-semibold ${cat === id ? "border-pistache bg-pistache text-white" : "border-line bg-surface text-ink-soft hover:border-pistache"}`}>
              {c ? `${c.emoji} ${c.name[locale]}` : T.all[locale]}
            </button>
          );
        })}
      </div>

      {!items && <p className="mt-10 text-center text-sm text-muted">{T.start[locale]}</p>}
      {items && !items.length && <p className="mt-10 text-center text-sm text-muted">{T.none[locale]}</p>}
      {!!items?.length && (
        <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => setOpen(p)} className="flex h-full w-full flex-col overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface text-start hover:border-pistache">
                <img src={p.image ?? ""} alt="" loading="lazy" width="320" height="320" className="aspect-square w-full bg-white object-contain" />
                <span className="flex flex-1 flex-col gap-0.5 p-3">
                  {p.brand && <span className="text-xs font-semibold uppercase tracking-wide text-muted">{p.brand}</span>}
                  <span className="line-clamp-2 text-sm font-semibold leading-snug">{p.name[locale]}</span>
                  <span className="mt-auto pt-1 text-sm"><b>{formatMad(p.price, locale)}</b> <span className="text-muted">· {p.shop}</span></span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {!!items?.length && !end && <div className="mt-6 text-center"><button type="button" onClick={more} className="btn btn-secondary">{T.more[locale]}</button></div>}

      {open && (
        <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 sm:items-center sm:p-4" onClick={() => setOpen(null)}>
          <div role="dialog" aria-modal="true" aria-label={open.name[locale]} onClick={(e) => e.stopPropagation()} className="max-h-[92vh] w-full overflow-y-auto rounded-t-[var(--radius-card)] bg-surface sm:max-w-md sm:rounded-[var(--radius-card)]">
            <div className="relative bg-white">
              <PhotoCarousel photos={[open.image ?? "", ...open.gallery]} className="aspect-square w-full" />
              <button type="button" onClick={() => setOpen(null)} aria-label={T.close[locale]} className="absolute end-3 top-3 flex size-9 items-center justify-center rounded-full bg-sand text-lg">×</button>
            </div>
            <div className="grid gap-3 p-5">
              {open.brand && <p className="text-xs font-semibold uppercase tracking-wide text-muted">{open.brand}</p>}
              <h2 className="text-lg font-bold leading-snug">{open.name[locale]}</h2>
              <p className="text-lg"><b>{formatMad(open.price, locale)}</b> <span className="text-sm text-muted">· {open.shop}</span></p>
              <button type="button" disabled={pending || added.has(open.id)} onClick={() => add(open)} className="btn btn-primary w-full disabled:opacity-60">
                {added.has(open.id) ? `✓ ${T.added[locale]}` : `+ ${T.add[locale]}`}
              </button>
              {open.url && <a href={open.url} target="_blank" rel="noopener noreferrer nofollow" className="btn btn-secondary w-full">{T.at[locale].replace("{shop}", open.shop ?? "")} ↗</a>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
