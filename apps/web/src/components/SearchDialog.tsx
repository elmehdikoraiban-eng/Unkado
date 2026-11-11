import { useEffect, useMemo, useRef, useState } from "react";
import Link from "@/components/Link";
import { CATEGORIES, formatMad, occasionHref, type DossierSummary, type Locale, type ShopProduct } from "@mamanona/shared";
import { useVisibleOccasions } from "@/lib/occasions";

/**
 * Recherche de la barre de gauche (comme « Rechercher » de ChatGPT) : une fenêtre en haut de l'écran,
 * qui cherche dans mes listes, les occasions, les articles de la boutique, les guides et les pages d'aide.
 */
export const SEARCH_PLACEHOLDER = {
  fr: "Rechercher une liste, un article, une page…", en: "Search a list, an item, a page…", ar: "قلّب على ليستة، هدية ولا صفحة…",
} as const;

const T = {
  placeholder: SEARCH_PLACEHOLDER,
  lists: { fr: "Mes listes", en: "My lists", ar: "الليستات ديالي" },
  occasions: { fr: "Occasions", en: "Occasions", ar: "المناسبات" },
  shop: { fr: "La boutique", en: "The shop", ar: "الحانوت" },
  guides: { fr: "Guides", en: "Guides", ar: "النصائح" },
  pages: { fr: "Pages", en: "Pages", ar: "الصفحات" },
  none: { fr: "Aucun résultat pour « {q} »", en: "No results for “{q}”", ar: "ما لقينا والو على « {q} »" },
  close: { fr: "Fermer", en: "Close", ar: "سدّ" },
} as const;

const PAGES: { href: string; label: Record<Locale, string> }[] = [
  { href: "idees-cadeaux", label: { fr: "Idées de cadeaux", en: "Gift ideas", ar: "أفكار ديال الهدايا" } },
  { href: "achats", label: { fr: "Historique d'achats", en: "Purchase history", ar: "تاريخ المشتريات" } },
  { href: "compte", label: { fr: "Mon compte", en: "My account", ar: "حسابي" } },
  { href: "comment-ca-marche", label: { fr: "Comment ça marche", en: "How it works", ar: "كيفاش كيخدم" } },
  { href: "livraison-paiement", label: { fr: "Livraison et paiement", en: "Delivery and payment", ar: "التوصيل والخلاص" } },
  { href: "faq", label: { fr: "Questions fréquentes", en: "FAQ", ar: "الأسئلة" } },
  { href: "contact", label: { fr: "Contact", en: "Contact", ar: "تواصل معانا" } },
  { href: "a-propos", label: { fr: "À propos", en: "About", ar: "علينا" } },
  { href: "presse", label: { fr: "Presse", en: "Press", ar: "الصحافة" } },
];

const norm = (v: string) => v.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const match = (words: string[], ...texts: (string | undefined)[]) => {
  const hay = norm(texts.filter(Boolean).join(" "));
  return words.every((w) => hay.includes(w));
};

let shopCache: Promise<ShopProduct[]> | null = null;
const loadShop = () => (shopCache ??= fetch("/api/catalogue/shop", { headers: { accept: "application/json" } }).then((r) => (r.ok ? r.json() : [])).catch(() => []));

type Hit = { key: string; href: string; label: string; sub?: string; img?: string | null; emoji?: string };

export function SearchDialog({ locale, lists, guides, onClose }: { locale: Locale; lists: DossierSummary[]; guides: { slug: string; title: string }[]; onClose: () => void }) {
  const [q, setQ] = useState("");
  const [products, setProducts] = useState<ShopProduct[]>([]);
  const occs = useVisibleOccasions();
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    input.current?.focus();
    void loadShop().then(setProducts);
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", esc); document.body.style.overflow = ""; };
  }, [onClose]);

  const groups = useMemo((): { title: string; hits: Hit[] }[] => {
    const words = norm(q).split(/\s+/).filter(Boolean);
    const empty = !words.length;
    const name = (d: DossierSummary) => d.babyName.charAt(0).toLocaleUpperCase(locale) + d.babyName.slice(1);
    const listHits: Hit[] = lists.filter((d) => empty || match(words, d.babyName)).slice(0, empty ? 5 : 8).map((d) => {
      const cat = CATEGORIES.find((c) => d.topics.includes(c.id));
      return { key: d.code, href: `/${locale}/d/${d.code}`, label: name(d), img: cat ? `/illus/${cat.id}.webp` : null, emoji: "🍼" };
    });
    if (empty) return [{ title: T.lists[locale], hits: listHits }, { title: T.pages[locale], hits: PAGES.slice(0, 4).map((p) => ({ key: p.href, href: `/${locale}/${p.href}`, label: p.label[locale] })) }];
    const occHits: Hit[] = occs.list.filter((o) => match(words, o.name[locale], o.hint[locale], o.name.fr)).map((o) => ({ key: o.id, href: occasionHref(o, locale), label: o.name[locale], sub: o.hint[locale], img: o.icon }));
    const shopHits: Hit[] = products.filter((p) => match(words, p.name[locale], p.name.fr, CATEGORIES.find((c) => c.id === p.category)?.name[locale])).slice(0, 6)
      .map((p) => ({ key: p.id, href: `/${locale}/acheter?produit=${encodeURIComponent(p.id)}`, label: p.name[locale] || p.name.fr, sub: formatMad(p.price, locale), img: p.image, emoji: p.emoji }));
    const guideHits: Hit[] = guides.filter((g) => match(words, g.title)).slice(0, 4).map((g) => ({ key: g.slug, href: `/${locale}/guides/${g.slug}`, label: g.title }));
    const pageHits: Hit[] = PAGES.filter((p) => match(words, p.label[locale], p.label.fr)).map((p) => ({ key: p.href, href: `/${locale}/${p.href}`, label: p.label[locale] }));
    return [
      { title: T.lists[locale], hits: listHits },
      { title: T.occasions[locale], hits: occHits },
      { title: T.shop[locale], hits: shopHits },
      { title: T.guides[locale], hits: guideHits },
      { title: T.pages[locale], hits: pageHits },
    ];
  }, [q, lists, guides, products, occs.list, locale]);

  const shown = groups.filter((g) => g.hits.length);
  const first = shown[0]?.hits[0];

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center bg-ink/30 px-3 pt-[10vh] backdrop-blur-[2px]" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={T.placeholder[locale]} onClick={(e) => e.stopPropagation()}
        className="anim-rise flex max-h-[75vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl bg-surface shadow-[0_16px_48px_rgb(0_0_0/0.2)]">
        <form className="flex items-center gap-3 border-b border-line px-4" onSubmit={(e) => { e.preventDefault(); if (first) window.location.href = first.href; }}>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" className="size-5 shrink-0 text-ink"><path d="M11 3a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM21 21l-4.3-4.3" /></svg>
          <input ref={input} data-bare value={q} onChange={(e) => setQ(e.target.value)} placeholder={T.placeholder[locale]} aria-label={T.placeholder[locale]}
            className="min-w-0 flex-1 bg-transparent py-4 text-base text-ink outline-none placeholder:text-muted" />
          <button type="button" onClick={onClose} aria-label={T.close[locale]} className="flex size-8 items-center justify-center rounded-lg text-muted hover:bg-sand hover:text-ink">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" className="size-5"><path d="M18 6 6 18M6 6l12 12" /></svg>
          </button>
        </form>
        <div className="min-h-0 flex-1 overflow-y-auto p-2">
          {shown.length === 0 && <p className="px-3 py-6 text-center text-sm text-muted">{T.none[locale].replace("{q}", q)}</p>}
          {shown.map((g) => (
            <div key={g.title} className="mb-1">
              <p className="px-3 pb-1 pt-2 text-xs font-semibold text-muted">{g.title}</p>
              {g.hits.map((h) => (
                <Link key={h.key} href={h.href} onClick={onClose} className="flex items-center gap-3 rounded-xl px-3 py-2 hover:bg-sand focus-visible:bg-sand">
                  {h.img ? <img src={h.img} alt="" width={28} height={28} className="size-7 shrink-0 rounded-md object-contain" />
                    : h.emoji ? <span aria-hidden="true" className="w-7 shrink-0 text-center">{h.emoji}</span>
                    : <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" className="mx-1 size-5 shrink-0 text-muted"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7zM14 2v4a2 2 0 0 0 2 2h4" /></svg>}
                  <span className="min-w-0 flex-1 truncate text-[0.95rem] text-ink">{h.label}</span>
                  {h.sub && <span className="shrink-0 text-xs text-muted">{h.sub}</span>}
                </Link>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
