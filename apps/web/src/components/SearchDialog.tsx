import type React from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "@/components/Link";
import { CATEGORIES, SALES, formatMad, occasionHref, type DossierSummary, type Locale, type ShopProduct } from "@mamanona/shared";
import { useVisibleOccasions } from "@/lib/occasions";
import { matches, searchWords } from "@/lib/searchText";
import { addProductAction, searchShops } from "@/lib/actions";
import { ProductSheet } from "@/components/ProductCards";

/**
 * Recherche de la barre de gauche (comme « Rechercher » de ChatGPT) : une fenêtre en haut de l'écran,
 * qui cherche dans mes listes, les occasions, les articles de la boutique, les guides et les pages d'aide.
 */
export const SEARCH_PLACEHOLDER = {
  fr: "Rechercher une liste, un article, une page…", en: "Search a list, an item, a page…", ar: "ابحث عن قائمة، هدية أو صفحة…",
} as const;

const T = {
  placeholder: SEARCH_PLACEHOLDER,
  lists: { fr: "Mes listes", en: "My lists", ar: "قوائمي" },
  occasions: { fr: "Occasions", en: "Occasions", ar: "المناسبات" },
  shop: { fr: "La boutique", en: "The shop", ar: "المتجر" },
  guides: { fr: "Guides", en: "Guides", ar: "النصائح" },
  pages: { fr: "Pages", en: "Pages", ar: "الصفحات" },
  none: { fr: "Aucun résultat pour « {q} »", en: "No results for “{q}”", ar: "لم نجد أي نتيجة لـ « {q} »" },
  close: { fr: "Fermer", en: "Close", ar: "إغلاق" },
  clear: { fr: "Effacer", en: "Clear", ar: "مسح" },
  count: { fr: "{n} résultat(s)", en: "{n} result(s)", ar: "{n} نتيجة" },
  seeAll: { fr: "Voir les {n} articles dans la boutique", en: "See all {n} items in the shop", ar: "عرض {n} منتجات في المتجر" },
  noneHelp: { fr: "Essaie un autre mot, ou :", en: "Try another word, or:", ar: "جرّب كلمة أخرى، أو:" },
  browseShop: { fr: "Voir toute la boutique", en: "Browse the shop", ar: "عرض المتجر كاملًا" },
  products: { fr: "Produits", en: "Products", ar: "المنتجات" },
  addTo: { fr: "Ajouter à « {name} »", en: "Add to “{name}”", ar: "أضف إلى « {name} »" },
  added: { fr: "✓ Ajouté à « {name} »", en: "✓ Added to “{name}”", ar: "✓ أُضيف إلى « {name} »" },
  seeList: { fr: "Voir la liste", en: "See the list", ar: "عرض القائمة" },
  createList: { fr: "Créer une liste pour l'ajouter", en: "Create a list to add it", ar: "أنشئ قائمة لتضيفه" },
  askUs: { fr: "Nous écrire", en: "Write to us", ar: "راسلنا" },
} as const;

/** « k » : mots que les gens tapent pour trouver la page, même s'ils ne sont pas dans son titre. */
const ALL_PAGES: { href: string; label: Record<Locale, string>; k?: string }[] = [
  { href: "idees-cadeaux", label: { fr: "Idées de cadeaux", en: "Gift ideas", ar: "أفكار هدايا" }, k: "idee offrir quoi cadeau inspiration" },
  { href: "achats", label: { fr: "Historique d'achats", en: "Purchase history", ar: "تاريخ المشتريات" }, k: "commande commandes suivi historique achat" },
  { href: "compte", label: { fr: "Mon compte", en: "My account", ar: "حسابي" }, k: "profil mot de passe telephone email adresse" },
  { href: "comment-ca-marche", label: { fr: "Comment ça marche", en: "How it works", ar: "كيف يعمل" }, k: "code partager reserver inviter whatsapp aide etape" },
  { href: "livraison-paiement", label: { fr: "Livraison et paiement", en: "Delivery and payment", ar: "التوصيل والدفع" }, k: "payer paiement virement rib recu cash wafacash livrer frais delai" },
  { href: "faq", label: { fr: "Questions fréquentes", en: "FAQ", ar: "الأسئلة" }, k: "question aide probleme" },
  { href: "contact", label: { fr: "Contact", en: "Contact", ar: "اتصل بنا" }, k: "aide probleme message ecrire telephone whatsapp support" },
  { href: "a-propos", label: { fr: "À propos", en: "About", ar: "من نحن" }, k: "qui sommes nous equipe" },
  { href: "presse", label: { fr: "Presse", en: "Press", ar: "الصحافة" }, k: "journaliste media article" },
];
/** MVP sans vente : pas d'historique d'achats ni de page livraison et paiement. */
const PAGES = SALES ? ALL_PAGES : ALL_PAGES.filter((p) => p.href !== "achats" && p.href !== "livraison-paiement");

const match = matches;

let shopCache: Promise<ShopProduct[]> | null = null;
const loadShop = () => (shopCache ??= fetch("/api/catalogue/shop", { headers: { accept: "application/json" } }).then((r) => (r.ok ? r.json() : [])).catch(() => []));

type Hit = { key: string; href: string; label: string; sub?: string; img?: string | null; emoji?: string; more?: boolean; product?: ShopProduct };

export function SearchDialog({ locale, lists, guides, onClose }: { locale: Locale; lists: DossierSummary[]; guides: { slug: string; href?: string; title: string }[]; onClose: () => void }) {
  const [q, setQ] = useState("");
  const [products, setProducts] = useState<ShopProduct[]>([]);
  // Vrais produits des boutiques : cherchés sur le serveur dès 2 lettres, un peu après la frappe.
  const [found, setFound] = useState<{ q: string; items: ShopProduct[] } | null>(null);
  const [open, setOpen] = useState<ShopProduct | null>(null);
  const [addedTo, setAddedTo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const term = q.trim();
  useEffect(() => {
    if (term.length < 2) { setFound(null); return; }
    let live = true;
    const t = setTimeout(() => searchShops(term).then((r) => { if (live) setFound({ q: term, items: r ?? [] }); }), 250);
    return () => { live = false; clearTimeout(t); };
  }, [term]);
  const searching = term.length >= 2 && found?.q !== term;
  const myLists = lists.filter((d) => d.owner && d.status === "open").slice(0, 3);
  // Plusieurs listes du même nom : la date de création les distingue.
  const listLabel = (d: DossierSummary) => {
    const twin = myLists.some((o) => o.code !== d.code && o.babyName.toLowerCase() === d.babyName.toLowerCase());
    return twin ? `${d.babyName} · ${new Date(d.createdAt).toLocaleDateString(locale === "ar" ? "ar-MA" : locale, { day: "numeric", month: "short" })}` : d.babyName;
  };
  const occs = useVisibleOccasions();
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    input.current?.focus();
    if (SALES) void loadShop().then(setProducts);
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", esc); document.body.style.overflow = ""; };
  }, [onClose]);

  const groups = useMemo((): { title: string; hits: Hit[] }[] => {
    const words = searchWords(q);
    const empty = !words.length;
    const name = (d: DossierSummary) => d.babyName.charAt(0).toLocaleUpperCase(locale) + d.babyName.slice(1);
    const listHits: Hit[] = lists.filter((d) => empty || match(words, d.babyName)).slice(0, empty ? 5 : 8).map((d) => {
      const cat = CATEGORIES.find((c) => d.topics.includes(c.id));
      return { key: d.code, href: `/${locale}/d/${d.code}`, label: name(d), img: cat ? `/illus/${cat.id}.webp` : null, emoji: "🍼" };
    });
    if (empty) return [{ title: T.lists[locale], hits: listHits }, { title: T.pages[locale], hits: PAGES.slice(0, 4).map((p) => ({ key: p.href, href: `/${locale}/${p.href}`, label: p.label[locale] })) }];
    const occHits: Hit[] = occs.list.filter((o) => match(words, o.name[locale], o.hint[locale], o.name.fr)).map((o) => ({ key: o.id, href: occasionHref(o, locale), label: o.name[locale], sub: o.hint[locale], img: o.icon }));
    // Articles : nom dans les trois langues (une maman peut taper « حفاظات » sur le site en français).
    const shopAll = products.filter((p) => match(words, p.name.fr, p.name.ar, p.name.en, CATEGORIES.find((c) => c.id === p.category)?.name[locale]));
    // MVP sans vente : un article trouvé mène aux idées de cadeaux, pas à La boutique.
    const shopHits: Hit[] = !SALES ? [] : shopAll.slice(0, 6)
      .map((p) => ({ key: p.id, href: `/${locale}/acheter?produit=${encodeURIComponent(p.id)}`, label: p.name[locale] || p.name.fr, sub: formatMad(p.price, locale), img: p.image, emoji: p.emoji }));
    if (SALES && shopAll.length > 6) shopHits.push({ key: "all", href: `/${locale}/acheter?q=${encodeURIComponent(q.trim())}`, label: T.seeAll[locale].replace("{n}", String(shopAll.length)), more: true });
    const guideHits: Hit[] = guides.filter((g) => match(words, g.title)).slice(0, 4).map((g) => ({ key: g.slug, href: g.href ?? `/${locale}/guides/${g.slug}`, label: g.title }));
    const pageHits: Hit[] = PAGES.filter((p) => match(words, p.label[locale], p.label.fr, p.k)).map((p) => ({ key: p.href, href: `/${locale}/${p.href}`, label: p.label[locale] }));
    return [
      { title: T.lists[locale], hits: listHits },
      { title: T.occasions[locale], hits: occHits },
      { title: T.shop[locale], hits: shopHits },
      { title: T.products[locale], hits: (found?.items ?? []).slice(0, 8).map((p) => ({ key: p.id, href: "", label: p.name[locale] || p.name.fr, sub: p.brand ?? undefined, img: p.image, product: p })) },
      { title: T.guides[locale], hits: guideHits },
      { title: T.pages[locale], hits: pageHits },
    ];
  }, [q, lists, guides, products, occs.list, locale, found]);

  const shown = groups.filter((g) => g.hits.length);
  // Flèches haut/bas : passer de la recherche aux résultats, puis d'un résultat à l'autre (Entrée ouvre).
  const arrows = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const hits = [...e.currentTarget.querySelectorAll<HTMLElement>("[data-hit]")];
    if (!hits.length) return;
    e.preventDefault();
    const i = hits.indexOf(document.activeElement as HTMLElement);
    if (e.key === "ArrowDown") hits[i < 0 ? 0 : Math.min(i + 1, hits.length - 1)].focus();
    else if (i <= 0) input.current?.focus();
    else hits[i - 1].focus();
  };
  const first = shown[0]?.hits[0];

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center bg-ink/30 px-3 pt-[10vh] backdrop-blur-[2px]" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={T.placeholder[locale]} onClick={(e) => e.stopPropagation()} onKeyDown={arrows}
        className="anim-rise flex max-h-[75vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl bg-surface shadow-[0_16px_48px_rgb(0_0_0/0.2)]">
        <form className="flex items-center gap-3 border-b border-line px-4" onSubmit={(e) => { e.preventDefault(); if (first) window.location.href = first.href; }}>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" className="size-5 shrink-0 text-ink"><path d="M11 3a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM21 21l-4.3-4.3" /></svg>
          <input ref={input} type="search" data-bare value={q} onChange={(e) => setQ(e.target.value)} placeholder={T.placeholder[locale]} aria-label={T.placeholder[locale]}
            enterKeyHint="go" autoComplete="off" maxLength={60}
            className="min-w-0 flex-1 bg-transparent py-4 text-base text-ink outline-none placeholder:text-muted [&::-webkit-search-cancel-button]:hidden" />
          {/* La croix ferme la fenêtre : pour vider le champ, un « Effacer » à part, comme dans La boutique. */}
          {q && <button type="button" onClick={() => { setQ(""); input.current?.focus(); }} className="shrink-0 text-sm font-semibold text-ink-soft hover:text-ink">{T.clear[locale]}</button>}
          <button type="button" onClick={onClose} aria-label={T.close[locale]} className="flex size-8 items-center justify-center rounded-lg text-muted hover:bg-sand hover:text-ink">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" className="size-5"><path d="M18 6 6 18M6 6l12 12" /></svg>
          </button>
        </form>
        {/* Annonce discrète pour les lecteurs d'écran : combien de résultats. */}
        <p aria-live="polite" className="sr-only">{q.trim() ? T.count[locale].replace("{n}", String(shown.reduce((n, g) => n + g.hits.length, 0))) : ""}</p>
        <div className="min-h-0 flex-1 overflow-y-auto p-2">
          {shown.length === 0 && searching && <p className="px-3 py-6 text-center text-sm text-muted">…</p>}
          {shown.length === 0 && !searching && (
            <div className="px-3 py-6 text-center text-sm text-muted">
              <p className="font-medium text-ink">{T.none[locale].replace("{q}", q)}</p>
              <p className="mt-1">{T.noneHelp[locale]}</p>
              <p className="mt-3 flex flex-wrap justify-center gap-2">
                <Link href={`/${locale}/${SALES ? "acheter" : "idees-cadeaux"}`} onClick={onClose} className="btn btn-secondary btn-sm">{SALES ? T.browseShop[locale] : ALL_PAGES[0].label[locale]}</Link>
                <Link href={`/${locale}/contact`} onClick={onClose} className="btn btn-secondary btn-sm">{T.askUs[locale]}</Link>
              </p>
            </div>
          )}
          {shown.map((g) => (
            <div key={g.title} className="mb-1">
              <p className="px-3 pb-1 pt-2 text-xs font-semibold text-muted">{g.title}</p>
              {g.hits.map((h) => h.product ? (
                <button key={h.key} type="button" data-hit onClick={() => { setAddedTo(null); setOpen(h.product!); }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-start outline-none hover:bg-sand focus-visible:bg-sand">
                  <img src={h.img ?? ""} alt="" width={40} height={40} loading="lazy" className="size-10 shrink-0 rounded-md bg-white object-contain" />
                  <span className="min-w-0 flex-1 truncate text-[0.95rem] text-ink">{h.label}</span>
                  {h.sub && <span className="shrink-0 text-xs text-muted">{h.sub}</span>}
                </button>
              ) : (
                <Link key={h.key} href={h.href} onClick={onClose} data-hit className={`flex items-center gap-3 rounded-xl px-3 py-2 outline-none hover:bg-sand focus-visible:bg-sand ${h.more ? "font-semibold text-pistache-strong" : ""}`}>
                  {h.more ? <span aria-hidden="true" className="w-7 shrink-0 text-center">→</span>
                    : h.img ? <img src={h.img} alt="" width={28} height={28} className="size-7 shrink-0 rounded-md object-contain" />
                    : h.emoji ? <span aria-hidden="true" className="w-7 shrink-0 text-center">{h.emoji}</span>
                    : <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" className="mx-1 size-5 shrink-0 text-muted"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7zM14 2v4a2 2 0 0 0 2 2h4" /></svg>}
                  <span className={`min-w-0 flex-1 truncate text-[0.95rem] ${h.more ? "text-pistache-strong" : "text-ink"}`}>{h.label}</span>
                  {h.sub && <span className="shrink-0 text-xs text-muted">{h.sub}</span>}
                </Link>
              ))}
            </div>
          ))}
        </div>
      </div>
      {open && (
        <div onClick={(e) => e.stopPropagation()}>
          <ProductSheet p={open} locale={locale} onClose={() => setOpen(null)} closeLabel={T.close[locale]}>
            {myLists.length === 0 && <Link href={`/${locale}`} onClick={onClose} className="btn btn-primary w-full">{T.createList[locale]}</Link>}
            {myLists.map((d) => addedTo === d.code ? (
              <p key={d.code} className="flex flex-wrap items-center justify-between gap-2 text-sm font-semibold">
                {T.added[locale].replace("{name}", listLabel(d))}
                <Link href={`/${locale}/d/${d.code}`} onClick={onClose} className="text-pistache-strong underline-offset-4 hover:underline">{T.seeList[locale]}</Link>
              </p>
            ) : (
              <button key={d.code} type="button" disabled={busy} onClick={async () => { setBusy(true); const r = await addProductAction({ code: d.code, productId: open.id }); setBusy(false); if (r.ok) setAddedTo(d.code); }} className="btn btn-primary w-full disabled:opacity-50">
                {T.addTo[locale].replace("{name}", listLabel(d))}
              </button>
            ))}
          </ProductSheet>
        </div>
      )}
    </div>
  );
}
