import type React from "react";
import { useDialogFocus } from "@/lib/useDialogFocus";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { formatMad, type Locale, type ShopProduct } from "@mamanona/shared";
import { Icon } from "@/components/Icon";
import { useTween } from "@/components/useTween";
import { addSelfAction, cancelClaimAction, removeOneSelfAction } from "@/lib/actions";
import { refreshCart, useCart } from "@/lib/cart";
import { fill } from "@/lib/i18n/messages";

/**
 * Boutique « Acheter pour moi » : on achète pour soi, sans liste ni partage. « Ajouter » met l'article dans le panier
 * (partie « Pour moi »), le panier se paie en un seul virement avec les cadeaux réservés sur des listes.
 * Darija au masculin, comme dans l'espace connecté.
 */
const T = {
  title: { fr: "Achète pour toi, on te livre", en: "Buy for yourself, we deliver", ar: "شري لراسك، و حنا نوصلوك" },
  intro: { fr: "Sans liste et sans partage.", en: "No list, no sharing.", ar: "بلا ليستة و بلا بارطاج." },
  all: { fr: "Tout", en: "All", ar: "كلشي" },
  theme: { fr: "Thème", en: "Theme", ar: "الموضوع" },
  allThemes: { fr: "Tous les thèmes", en: "All themes", ar: "كل المواضيع" },
  sort: { fr: "Trier", en: "Sort", ar: "رتّب" },
  sorts: {
    must: { fr: "Essentiels d’abord", en: "Essentials first", ar: "الضروري هو الأول" },
    asc: { fr: "Prix croissant", en: "Price: low to high", ar: "الثمن من الرخيص" },
    desc: { fr: "Prix décroissant", en: "Price: high to low", ar: "الثمن من الغالي" },
  },
  must: { fr: "Essentiel", en: "Essential", ar: "ضروري" },
  search: { fr: "Chercher un article", en: "Search an item", ar: "قلّب على شي حاجة" },
  seeMore: { fr: "Voir plus", en: "See more", ar: "شوف كثر" },
  seeLess: { fr: "Voir moins", en: "See less", ar: "شوف قل" },
  clear: { fr: "Effacer", en: "Clear", ar: "مسح" },
  onPromo: { fr: "En promo", en: "On sale", ar: "فالبروموسيون" },
  sortBy: { fr: "Trier :", en: "Sort:", ar: "رتّب:" },
  noMatch: { fr: "Aucun article ne correspond à « {q} ».", en: "No item matches “{q}”.", ar: "ما لقينا حتى حاجة فيها « {q} »." },
  products: { fr: "articles", en: "items", ar: "حوايج" },
  product: { fr: "article", en: "item", ar: "حاجة" },
  add: { fr: "Ajouter", en: "Add", ar: "زيد" },
  less: { fr: "Un de moins", en: "One less", ar: "وحدة قل" },
  more: { fr: "Un de plus", en: "One more", ar: "وحدة زايدة" },
  added: { fr: "Ajouté", en: "Added", ar: "تزاد" },
  inCart: { fr: "{n} dans le panier", en: "{n} in cart", ar: "{n} فالسلة" },
  soon: { fr: "Bientôt disponible", en: "Coming soon", ar: "قريبا" },
  none: { fr: "Aucun article ici. Essaie un autre thème.", en: "No item here. Try another theme.", ar: "ما كاين حتى حاجة هنا. جرب موضوع آخر." },
  reset: { fr: "Tout afficher", en: "Show all", ar: "بيّن كلشي" },
  errUnavailable: { fr: "Il n’en reste plus pour le moment.", en: "None left for now.", ar: "ما بقاش دابا." },
  errLimit: { fr: "Tu as déjà beaucoup d’articles en attente : paie ton panier d’abord.", en: "You already have many items waiting: pay your cart first.", ar: "عندك بزاف ديال الحوايج كتسنا: خلّص السلة الأول." },
  errGeneric: { fr: "Ça n’a pas marché. Réessaie.", en: "That didn’t work. Try again.", ar: "ما خدماتش. عاود جرب." },
  addCart: { fr: "Ajouter au panier", en: "Add to cart", ar: "زيد للسلة" },
  promoUntil: { fr: "-{p} % jusqu’au {d}", en: "-{p}% until {d}", ar: "-{p}% حتى {d}" },
  promoEnds: { fr: "Promo jusqu’au {d}", en: "Sale until {d}", ar: "البروموسيون حتى {d}" },
  promo: { fr: "-{p} %", en: "-{p}%", ar: "-{p}%" },
  ship: { fr: "Livraison gratuite partout au Maroc à partir de 399 DH", en: "Free delivery across Morocco from 399 DH", ar: "التوصيل فابور فكل المغرب من 399 درهم" },
  share: { fr: "Partager ce produit", en: "Share this product", ar: "بارطاجي هاد المنتوج" },
  copied: { fr: "Lien copié", en: "Link copied", ar: "تنسخ الرابط" },
  close: { fr: "Fermer", en: "Close", ar: "سدّ" },
  open: { fr: "Voir {name}", en: "See {name}", ar: "شوف {name}" },
} as const;

/** Pourcentage de la promo, arrondi. */
const off = (p: ShopProduct) => (p.oldPrice ? Math.round((1 - p.price / p.oldPrice) * 100) : 0);

type Sort = "must" | "asc" | "desc";
export type ShopOccasion = { id: string; name: string; icon: string; topics: string[] };

export function Shop({ lang, products, occasions, cats, signedIn, initialProduct = null, autoAdd = false }: {
  lang: Locale; products: ShopProduct[]; occasions: ShopOccasion[]; cats: { id: string; name: string }[]; signedIn: boolean;
  /** Lien partagé « ?produit=… » : la fenêtre du produit s'ouvre tout de suite. */
  initialProduct?: string | null;
  /** Retour de la connexion après « Ajouter » : on ajoute le produit sans redemander. */
  autoAdd?: boolean;
}) {
  const [openId, setOpenId] = useState<string | null>(initialProduct && products.some((p) => p.id === initialProduct) ? initialProduct : null);
  const [occ, setOcc] = useState("all");
  const [cat, setCat] = useState("all");
  const [sort, setSort] = useState<Sort>("must");
  const [q, setQ] = useState("");
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState<string | null>(null);
  const [flash, setFlash] = useState<{ id: string; text: string; ok: boolean } | null>(null);
  const cart = useCart();
  const self = cart?.groups.find((g) => g.kind === "self");
  const qtyOf = (id: string) => self?.items.find((i) => i.productId === id)?.qty ?? 0;

  const occasion = occasions.find((o) => o.id === occ);
  const inOcc = useMemo(() => (occasion ? products.filter((p) => occasion.topics.includes(p.category)) : products), [products, occasion]);
  const occCats = useMemo(() => cats.filter((c) => inOcc.some((p) => p.category === c.id)), [cats, inOcc]);
  // Recherche sans accents ni majuscules, dans le nom (toutes langues) et le thème.
  const norm = (v: string) => v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const found = useMemo(() => {
    const words = norm(q).split(/\s+/).filter(Boolean);
    if (!words.length) return inOcc;
    return inOcc.filter((p) => {
      const hay = norm([p.name.fr, p.name.ar, p.name.en, cats.find((c) => c.id === p.category)?.name ?? ""].join(" "));
      return words.every((w) => hay.includes(w));
    });
  }, [inOcc, q, cats]);
  const promoCount = found.filter((p) => p.oldPrice).length;
  const chipCats = useMemo(() => occCats.map((c) => ({ ...c, n: found.filter((p) => p.category === c.id).length })).filter((c) => c.n > 0), [occCats, found]);
  const items = useMemo(() => {
    const list = found.filter((p) => (cat === "all" || (cat === "promo" ? !!p.oldPrice : p.category === cat)));
    // Ce qu'on peut acheter tout de suite passe avant « Bientôt disponible ».
    return [...list].sort((a, b) => Number(b.available) - Number(a.available)
      || (sort === "asc" ? a.price - b.price : sort === "desc" ? b.price - a.price : Number(b.must) - Number(a.must) || a.price - b.price));
  }, [found, cat, sort]);
  const count = useTween(items.length);
  const animKey = `${occ}|${cat}|${sort}|${q.trim() ? "q" : ""}`;
  const dateFmt = (iso: string) => new Intl.DateTimeFormat(lang === "ar" ? "ar-MA" : lang === "en" ? "en-GB" : "fr-FR", { day: "numeric", month: "long" }).format(new Date(iso));

  function add(p: ShopProduct) {
    if (!signedIn && !cart) {
      // Il faut un compte pour la livraison : on revient ici après la connexion.
      window.location.href = `/${lang}/connexion?retour=${encodeURIComponent(`/${lang}/acheter?produit=${p.id}&ajouter=1`)}`;
      return;
    }
    setBusy(p.id);
    start(async () => {
      const r = await addSelfAction({ productId: p.id, lang });
      if (r.ok) {
        await refreshCart();
        setFlash({ id: p.id, text: T.added[lang], ok: true });
      } else {
        setFlash({ id: p.id, text: r.reason === "unavailable" ? T.errUnavailable[lang] : r.reason === "limit" ? T.errLimit[lang] : T.errGeneric[lang], ok: false });
      }
      setBusy(null);
      window.setTimeout(() => setFlash((f) => (f?.id === p.id ? null : f)), 2200);
    });
  }

  /** Un de moins ; à 1, l'article sort du panier. */
  function remove(p: ShopProduct) {
    const line = self?.items.find((i) => i.productId === p.id);
    if (!line || !self) return;
    setBusy(p.id);
    start(async () => {
      const r = line.qty > 1 ? await removeOneSelfAction(line.itemId) : await cancelClaimAction({ code: self.code, itemId: line.itemId });
      if (!r.ok) setFlash({ id: p.id, text: T.errGeneric[lang], ok: false });
      await refreshCart();
      setBusy(null);
    });
  }

  /** Fenêtre d'un produit : l'adresse change (?produit=…) pour pouvoir partager le lien. */
  function openProduct(id: string | null) {
    setOpenId(id);
    const url = new URL(window.location.href);
    url.searchParams.delete("ajouter");
    if (id) url.searchParams.set("produit", id);
    else url.searchParams.delete("produit");
    history.replaceState(null, "", url.pathname + url.search);
  }
  const autoDone = useRef(false);
  useEffect(() => {
    if (!autoAdd || autoDone.current || !cart) return;
    autoDone.current = true;
    const p = products.find((x) => x.id === openId);
    if (p?.available && !qtyOf(p.id)) add(p);
    openProduct(openId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoAdd, cart]);

  /** « Ajouter », ou le compteur − ×N + quand le produit est déjà dans le panier. */
  const buy = (p: ShopProduct, big = false) => {
    const q = qtyOf(p.id);
    const f = flash?.id === p.id ? flash : null;
    const h = big ? "h-12" : "h-9";
    return (
      <>
        {p.available && q > 0 ? (
          <span className={`flex w-full items-center justify-between rounded-full bg-pistache/10 p-1 ${h}`} dir="ltr">
            <button type="button" aria-label={T.less[lang]} disabled={pending && busy === p.id} onClick={() => remove(p)} className="anim-press relative grid aspect-square h-full place-items-center rounded-full after:absolute after:-inset-2 bg-surface text-lg font-semibold leading-none text-pistache shadow-sm disabled:opacity-50">−</button>
            <span className={`font-semibold tabular-nums text-pistache ${big ? "text-base" : "text-sm"}`}>{busy === p.id ? "…" : big ? fill(T.inCart[lang], { n: q }) : q}</span>
            <button type="button" aria-label={T.more[lang]} disabled={pending && busy === p.id} onClick={() => add(p)} className="anim-press relative grid aspect-square h-full place-items-center rounded-full after:absolute after:-inset-2 bg-pistache text-lg font-semibold leading-none text-on-pistache shadow-sm disabled:opacity-50">+</button>
          </span>
        ) : p.available ? (
          <button type="button" disabled={pending && busy === p.id} onClick={() => add(p)}
            className={`btn btn-primary anim-press w-full !gap-1.5 !py-0 ${h} ${big ? "text-base" : "!px-3 text-sm"}`}>
            <Icon name={f?.ok ? "check" : "bag"} className="size-4" />{busy === p.id ? "…" : f?.ok ? f.text : big ? T.addCart[lang] : T.add[lang]}
          </button>
        ) : (
          <span className={`flex w-full items-center justify-center rounded-full bg-sand px-3 text-sm font-medium text-muted ${h}`}>{T.soon[lang]}</span>
        )}
        {f && !f.ok && <span role="alert" className="mt-1.5 block text-xs font-semibold text-danger">{f.text}</span>}
      </>
    );
  };
  const opened = products.find((p) => p.id === openId) ?? null;
  // La fenêtre passe par un portail dans <body> : seulement dans le navigateur, après le premier rendu.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    <div className="pb-6">
      <h1 className="page-title mt-2 text-center">{T.title[lang]}</h1>
      <p className="page-sub text-center">{T.intro[lang]}</p>


      {/* Une seule occasion (les autres cachées dans l'admin) : pas de choix à faire, on montre directement ses articles. */}
      {occasions.length > 1 && <div className="mt-8">
        <OccasionTiles label={T.title[lang]} value={occ} onChange={(v) => { setOcc(v); setCat("all"); }}
          options={[{ id: "all", label: T.all[lang], icon: "/illus/perso.webp" }, ...occasions.map((o) => ({ id: o.id, label: o.name, icon: o.icon }))]} />
      </div>}

      <div className="mt-8">
        {/* Même pilule de recherche que sur l'accueil. */}
        <label className="mx-auto flex h-12 w-full max-w-md items-center gap-3 rounded-full border border-line bg-surface px-4 shadow-sm focus-within:border-ink focus-within:ring-2 focus-within:ring-ink/10">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="size-[18px] shrink-0 text-muted"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          <span className="sr-only">{T.search[lang]}</span>
          <input type="search" data-bare value={q} onChange={(e) => setQ(e.target.value)} placeholder={T.search[lang]} maxLength={60}
            className="h-full min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted [&::-webkit-search-cancel-button]:hidden" />
          {q && <button type="button" onClick={() => setQ("")} className="shrink-0 text-sm font-semibold text-ink-soft hover:text-ink">{T.clear[lang]}</button>}
        </label>
        {(promoCount > 0 || chipCats.length > 1) && <ThemeChips label={T.theme[lang]} value={cat} onChange={setCat} moreLabel={T.seeMore[lang]} lessLabel={T.seeLess[lang]} chips={[
          { id: "all", label: T.all[lang], n: found.length },
          ...(promoCount ? [{ id: "promo", label: `% ${T.onPromo[lang]}`, n: promoCount }] : []),
          ...(chipCats.length > 1 ? chipCats.map((c) => ({ id: c.id, label: c.name, n: c.n, icon: `/illus/${c.id}.webp` })) : []),
        ]} />}
        <div className="mt-3 flex items-center justify-between gap-3 text-sm">
          <p className="font-semibold text-muted" aria-live="polite">
            <span className="tabular-nums text-ink">{count}</span> {items.length === 1 ? T.product[lang] : T.products[lang]}
          </p>
          <label className="relative flex items-center gap-1 font-semibold text-ink-soft">
            <span>{T.sortBy[lang]}</span>
            <select data-bare value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="appearance-none bg-transparent pe-4 font-semibold text-ink outline-none">
              {(Object.keys(T.sorts) as Sort[]).map((s) => <option key={s} value={s}>{T.sorts[s][lang]}</option>)}
            </select>
            <span aria-hidden="true" className="pointer-events-none absolute end-0 top-1/2 -translate-y-1/2 text-xs text-ink">▾</span>
          </label>
        </div>
      </div>


      {items.length === 0 ? (
        <div key={animKey} className="anim-rise mt-4 rounded-[var(--radius-card)] border border-dashed border-line-strong bg-surface p-8 text-center">
          <p className="text-ink-soft">{q.trim() ? fill(T.noMatch[lang], { q: q.trim() }) : T.none[lang]}</p>
          <button type="button" onClick={() => { setCat("all"); setOcc("all"); setQ(""); }} className="btn btn-secondary btn-sm mt-4">{T.reset[lang]}</button>
        </div>
      ) : (
        <ul key={animKey} className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((p, k) => {
            const q = qtyOf(p.id);
            return (
              <li key={p.id} className="anim-rise" style={{ "--i": Math.min(k, 12) } as React.CSSProperties}>
                <div className={`flex h-full flex-col overflow-hidden rounded-[var(--radius-card)] border bg-surface transition ${q ? "border-pistache" : "border-line"}`}>
                  <button type="button" onClick={() => openProduct(p.id)} aria-label={fill(T.open[lang], { name: p.name[lang] })} className="group relative flex aspect-square items-center justify-center overflow-hidden bg-sand">
                    {p.image ? <img src={p.image} alt="" loading="lazy" className={`size-full object-cover ${p.available ? "" : "opacity-60"}`} />
                      : <span aria-hidden="true" className={`text-6xl ${p.available ? "" : "opacity-60"}`}>{p.emoji}</span>}
                    {p.must && <span className="absolute start-2 top-2 rounded-full bg-surface/95 px-2 py-0.5 text-xs font-semibold text-brand shadow-sm">★ {T.must[lang]}</span>}
                    <span className="absolute end-2 top-2 flex flex-col items-end gap-1">
                      {p.oldPrice && <span className="rounded-full bg-brand px-2 py-0.5 text-xs font-bold text-white shadow-sm">{fill(T.promo[lang], { p: off(p) })}</span>}
                    </span>
                    <span className="absolute bottom-2 end-2 flex items-baseline gap-1.5 rounded-full bg-ink/85 px-2.5 py-1 text-sm font-semibold tabular-nums text-white backdrop-blur">
                      {p.oldPrice && <s className="text-xs font-normal opacity-75">{formatMad(p.oldPrice, lang)}</s>}{formatMad(p.price, lang)}
                    </span>
                  </button>
                  <span className="flex flex-1 flex-col p-3">
                    <button type="button" onClick={() => openProduct(p.id)} title={p.name[lang]} className="line-clamp-2 text-start font-semibold leading-snug hover:underline">{p.name[lang]}</button>
                    {p.oldPrice && p.promoUntil && <span className="mt-0.5 text-xs font-semibold text-brand">{fill(T.promoEnds[lang], { d: dateFmt(p.promoUntil) })}</span>}
                    <span className="mt-0.5 text-xs text-muted">{cats.find((c) => c.id === p.category)?.name}</span>
                    <span className="mt-auto pt-3">{buy(p)}
                    </span>
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {mounted && opened && <ProductSheet lang={lang} p={opened} cat={cats.find((c) => c.id === opened.category)?.name ?? ""} buy={buy(opened, true)} dateFmt={dateFmt} onClose={() => openProduct(null)} />}
    </div>
  );
}

/**
 * Fenêtre d'un produit, par-dessus La boutique (en bas de l'écran sur mobile) : photos, prix, description,
 * « Ajouter au panier » et le lien à partager. Sobre : noir et gris, le vert du site pour la promo et le bouton.
 */
function ProductSheet({ lang, p, cat, buy, dateFmt, onClose }: { lang: Locale; p: ShopProduct; cat: string; buy: React.ReactNode; dateFmt: (iso: string) => string; onClose: () => void }) {
  const photos = [p.image, ...p.gallery].filter((x): x is string => !!x);
  const [shot, setShot] = useState(0);
  const [copied, setCopied] = useState(false);
  const why = p.why[lang] || p.why.fr || "";
  const box = useDialogFocus<HTMLDivElement>(true);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [onClose]);
  async function share() {
    const url = `${window.location.origin}/${lang}/acheter?produit=${p.id}`;
    try {
      if (navigator.share) { await navigator.share({ title: p.name[lang], url }); return; }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch { /* partage annulé */ }
  }
  // Portail dans <body> : la fenêtre couvre tout l'écran, barre de gauche comprise.
  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-ink/45 md:items-center md:p-6" onClick={onClose}>
      <div ref={box} role="dialog" aria-modal="true" aria-label={p.name[lang]} onClick={(e) => e.stopPropagation()}
        className="outline-none anim-rise relative max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl bg-surface shadow-2xl md:grid md:max-w-3xl md:grid-cols-2 md:overflow-hidden md:rounded-3xl">
        <span aria-hidden="true" className="mx-auto mt-2.5 block h-1 w-10 rounded-full bg-line-strong md:hidden" />
        <button type="button" onClick={onClose} aria-label={T.close[lang]} className="absolute end-3 top-3 z-10 grid size-9 place-items-center rounded-full bg-surface/95 text-ink shadow-sm hover:bg-sand">
          <Icon name="close" className="size-4" />
        </button>
        <div className="relative mx-4 mt-2.5 aspect-[4/3] overflow-hidden rounded-2xl bg-sand md:m-0 md:aspect-auto md:h-full md:min-h-[26rem] md:rounded-none">
          {photos.length ? <img src={photos[shot]} alt="" className="size-full object-cover" /> : <span aria-hidden="true" className="grid size-full place-items-center text-7xl">{p.emoji}</span>}
          {photos.length > 1 && (
            <span className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5">
              {photos.map((_, i) => <button key={i} type="button" aria-label={`${i + 1}`} onClick={() => setShot(i)} className={`h-1.5 rounded-full transition-all ${i === shot ? "w-5 bg-surface" : "w-1.5 bg-surface/60"}`} />)}
            </span>
          )}
        </div>
        <div className="flex flex-col px-5 pb-6 pt-4 md:px-7 md:py-8">
          <div className="flex items-start justify-between gap-4 md:pe-8">
            <div className="min-w-0">
              <h2 className="text-xl font-semibold leading-snug tracking-tight md:text-2xl">{p.name[lang]}</h2>
              <p className="mt-0.5 text-sm text-muted">{cat}</p>
            </div>
            <p className="shrink-0 text-end tabular-nums">
              <span className="block text-xl font-bold">{formatMad(p.price, lang)}</span>
              {p.oldPrice && <s className="text-sm text-muted">{formatMad(p.oldPrice, lang)}</s>}
            </p>
          </div>
          {p.oldPrice && (
            <p className="mt-2 self-start rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand-strong">
              {p.promoUntil ? fill(T.promoUntil[lang], { p: off(p), d: dateFmt(p.promoUntil) }) : fill(T.promo[lang], { p: off(p) })}
            </p>
          )}
          {why && <p className="mt-3 leading-relaxed text-ink-soft">{why}</p>}
          <div className="mt-5 md:mt-auto md:pt-6">
            {buy}
            <p className="mt-3 text-center text-xs text-muted">{T.ship[lang]}</p>
            <button type="button" onClick={share} className="mx-auto mt-1.5 block text-sm font-semibold text-ink-soft hover:text-ink">{copied ? T.copied[lang] : T.share[lang]}</button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/** Occasions : petite icône sans cadre, nom en dessous ; celle choisie est sur fond blanc, nom en gras. */
function OccasionTiles<V extends string>({ value, options, onChange, label }: { value: V; options: { id: V; label: string; icon?: string }[]; onChange: (v: V) => void; label: string }) {
  const row = useRef<HTMLDivElement>(null);
  // Bord estompé du côté où il reste des occasions à faire défiler : on voit que la rangée continue.
  const [fade, setFade] = useState<{ start: boolean; end: boolean }>({ start: false, end: false });
  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const check = () => {
      const x = Math.abs(el.scrollLeft), max = el.scrollWidth - el.clientWidth;
      setFade((f) => { const n = { start: x > 4, end: x < max - 4 }; return n.start === f.start && n.end === f.end ? f : n; });
    };
    check();
    el.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => { el.removeEventListener("scroll", check); window.removeEventListener("resize", check); };
  }, [options.length]);
  const mask = fade.start || fade.end
    ? `linear-gradient(to var(--fade-dir, right), ${fade.start ? "transparent, #000 2rem" : "#000, #000"}, ${fade.end ? "#000 calc(100% - 2rem), transparent" : "#000"})`
    : undefined;
  useEffect(() => {
    row.current?.querySelector<HTMLElement>(`[data-id="${value}"]`)?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  }, [value]);
  return (
    <div ref={row} style={mask ? { maskImage: mask, WebkitMaskImage: mask } : undefined} className="-mx-4 overflow-x-auto px-4 pb-1 pt-1 [scrollbar-width:none] rtl:[--fade-dir:left] [&::-webkit-scrollbar]:hidden">
      {/* w-max + mx-auto : centrées quand elles tiennent, défilement quand elles débordent. */}
      <div role="radiogroup" aria-label={label} className="mx-auto flex w-max gap-1 sm:gap-2">
      {options.map((o) => {
        const on = o.id === value;
        return (
          <button key={o.id} data-id={o.id} type="button" role="radio" aria-checked={on} aria-label={o.label} title={o.label} onClick={() => onChange(o.id)}
            className={`anim-press group grid size-10 shrink-0 place-items-center rounded-full transition sm:size-12 ${on ? "bg-surface shadow-sm ring-2 ring-pistache" : "hover:bg-surface/70"}`}>
            {o.icon ? (
              <img src={o.icon} alt="" width={48} height={48} className={`size-7 transition-transform duration-300 sm:size-9 ${on ? "scale-110" : "group-hover:scale-105"}`} />
            ) : (
              <span aria-hidden="true" className="grid size-7 grid-cols-2 place-content-center gap-1">
                <i className="size-2 rounded-full bg-logo-blue" /><i className="size-2 rounded-full bg-logo-pink" />
                <i className="size-2 rounded-full bg-logo-yellow" /><i className="size-2 rounded-full bg-logo-green" />
              </span>
            )}
          </button>
        );
      })}
      </div>
      {/* Icônes seules (choix d'El Mehdi) : le nom de l'occasion choisie s'affiche dessous. */}
      <p aria-hidden="true" className="mt-1.5 text-center text-sm font-semibold text-ink">{options.find((o) => o.id === value)?.label}</p>
    </div>
  );
}

type Chip = { id: string; label: string; n: number; icon?: string };

/**
 * Pastilles des thèmes : petites, toutes de la même hauteur. Fermées, seules celles qui tiennent sur une ligne
 * s'affichent, suivies de « Voir plus » ; ouvertes, toutes passent à la ligne, suivies de « Voir moins ».
 */
function ThemeChips({ label, chips, value, onChange, moreLabel, lessLabel }: {
  label: string; chips: Chip[]; value: string; onChange: (id: string) => void; moreLabel: string; lessLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const [fit, setFit] = useState(chips.length);
  const row = useRef<HTMLDivElement>(null);
  const probe = useRef<HTMLDivElement>(null);
  const key = chips.map((c) => `${c.id}:${c.label}:${c.n}`).join("|");

  // Mesure, dans une rangée invisible, combien de pastilles tiennent sur une ligne avec le bouton « Voir plus ».
  useLayoutEffect(() => {
    const measure = () => {
      const r = row.current, p = probe.current;
      if (!r || !p) return;
      const width = r.clientWidth;
      const kids = Array.from(p.children) as HTMLElement[];
      const gap = 6;
      const widths = kids.slice(0, chips.length).map((k) => k.offsetWidth);
      const more = kids[chips.length]?.offsetWidth ?? 0;
      const all = widths.reduce((a, w) => a + w, 0) + gap * (widths.length - 1);
      if (all <= width) return setFit(chips.length);
      let used = more, n = 0;
      for (const w of widths) {
        if (used + gap + w > width) break;
        used += gap + w;
        n++;
      }
      setFit(Math.max(1, n));
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (row.current) ro.observe(row.current);
    return () => ro.disconnect();
  }, [key]);

  const hasMore = fit < chips.length;
  const shown = open || !hasMore ? chips : chips.slice(0, fit);
  const chip = (on: boolean, promo: boolean) =>
    `anim-press flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-3 text-[13px] font-semibold ${on ? "border-ink bg-ink text-canvas" : promo ? "border-brand/30 bg-surface text-brand hover:border-brand" : "border-line-strong bg-surface text-ink-soft hover:text-ink"}`;
  const toggle = "anim-press flex h-8 shrink-0 items-center whitespace-nowrap rounded-full px-3 text-[13px] font-semibold text-pistache-strong hover:underline";

  return (
    <nav aria-label={label} className="relative mx-auto mt-3.5 max-w-md">
      <div ref={probe} aria-hidden="true" className="pointer-events-none invisible absolute start-0 top-0 flex gap-1.5">
        {chips.map((c) => <span key={c.id} className={chip(false, false)}>{c.icon && <span className="size-5 shrink-0" />}{c.label}<span className="font-medium">{c.n}</span></span>)}
        <span className={toggle}>{moreLabel}</span>
      </div>
      <div ref={row} className={`flex justify-center gap-1.5 ${open ? "flex-wrap" : "overflow-hidden"}`}>
        {shown.map((c) => {
          const on = value === c.id;
          return (
            <button key={c.id} type="button" aria-pressed={on} onClick={() => onChange(c.id)} className={chip(on, c.id === "promo")}>
              {c.icon && <img src={c.icon} alt="" width={40} height={40} className="-ms-1 size-5 shrink-0 object-contain" />}{c.label}<span className={`font-medium tabular-nums ${on ? "opacity-70" : "text-muted"}`}>{c.n}</span>
            </button>
          );
        })}
        {hasMore && <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className={toggle}>{open ? lessLabel : moreLabel}</button>}
      </div>
    </nav>
  );
}
