import type React from "react";
import { useDialogFocus } from "@/lib/useDialogFocus";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { formatMad, type Locale, type ShopProduct } from "@mamanona/shared";
import { Icon } from "@/components/Icon";
import { ShareSheet } from "@/components/ShareSheet";
import { v2 } from "@/lib/i18n/v2";
import { useTween } from "@/components/useTween";
import { addSelfAction, addToListAction, cancelClaimAction, removeOneSelfAction } from "@/lib/actions";
import { openCart, refreshCart, useCart } from "@/lib/cart";
import { fill } from "@/lib/i18n/messages";
import { matches, searchWords } from "@/lib/searchText";

/**
 * Boutique « Acheter pour moi » : on achète pour soi, sans liste ni partage. « Ajouter » met l'article dans le panier
 * (partie « Pour moi »), le panier se paie en un seul virement avec les cadeaux réservés sur des listes.
 * Arabe au masculin, comme dans l'espace connecté.
 */
const T = {
  title: { fr: "Achète pour toi, on te livre", en: "Buy for yourself, we deliver", ar: "اشترِ لنفسك، ونحن نوصل إليك" },
  intro: { fr: "Sans liste et sans partage.", en: "No list, no sharing.", ar: "دون قائمة ودون مشاركة." },
  all: { fr: "Tout", en: "All", ar: "الكل" },
  theme: { fr: "Thème", en: "Theme", ar: "الموضوع" },
  allThemes: { fr: "Tous les thèmes", en: "All themes", ar: "كل المواضيع" },
  sort: { fr: "Trier", en: "Sort", ar: "ترتيب" },
  sorts: {
    must: { fr: "Essentiels d’abord", en: "Essentials first", ar: "الضروري أولًا" },
    asc: { fr: "Prix croissant", en: "Price: low to high", ar: "السعر من الأرخص" },
    desc: { fr: "Prix décroissant", en: "Price: high to low", ar: "السعر من الأغلى" },
  },
  must: { fr: "Essentiel", en: "Essential", ar: "ضروري" },
  search: { fr: "Chercher un article", en: "Search an item", ar: "ابحث عن شيء" },
  clear: { fr: "Effacer", en: "Clear", ar: "مسح" },
  onPromo: { fr: "En promo", en: "On sale", ar: "في التخفيضات" },
  sortBy: { fr: "Trier :", en: "Sort:", ar: "ترتيب:" },
  themeBy: { fr: "Thème :", en: "Theme:", ar: "الموضوع:" },
  noMatch: { fr: "Aucun article ne correspond à « {q} ».", en: "No item matches “{q}”.", ar: "لم نجد أي شيء يحتوي على « {q} »." },
  products: { fr: "articles", en: "items", ar: "منتجات" },
  product: { fr: "article", en: "item", ar: "منتج" },
  add: { fr: "Ajouter", en: "Add", ar: "أضف" },
  less: { fr: "Un de moins", en: "One less", ar: "واحدة أقل" },
  more: { fr: "Un de plus", en: "One more", ar: "واحدة إضافية" },
  added: { fr: "Ajouté", en: "Added", ar: "أُضيف" },
  inCart: { fr: "{n} dans le panier", en: "{n} in cart", ar: "{n} في السلة" },
  soon: { fr: "Bientôt disponible", en: "Coming soon", ar: "قريبًا" },
  none: { fr: "Aucun article ici. Essaie un autre thème.", en: "No item here. Try another theme.", ar: "لا يوجد شيء هنا. جرّب موضوعًا آخر." },
  reset: { fr: "Tout afficher", en: "Show all", ar: "عرض الكل" },
  errUnavailable: { fr: "Il n’en reste plus pour le moment.", en: "None left for now.", ar: "غير متوفر حاليًا." },
  errLimit: { fr: "Tu as déjà beaucoup d’articles en attente : paie ton panier d’abord.", en: "You already have many items waiting: pay your cart first.", ar: "لديك منتجات كثيرة في الانتظار: ادفع ثمن السلة أولًا." },
  errGeneric: { fr: "Ça n’a pas marché. Réessaie.", en: "That didn’t work. Try again.", ar: "لم ينجح ذلك. أعد المحاولة." },
  addCart: { fr: "Ajouter au panier", en: "Add to cart", ar: "أضف إلى السلة" },
  promoUntil: { fr: "-{p} % jusqu’au {d}", en: "-{p}% until {d}", ar: "-{p}% حتى {d}" },
  promoEnds: { fr: "Promo jusqu’au {d}", en: "Sale until {d}", ar: "التخفيض حتى {d}" },
  promo: { fr: "-{p} %", en: "-{p}%", ar: "-{p}%" },
  ship: { fr: "Livraison gratuite partout au Maroc à partir de 399 DH", en: "Free delivery across Morocco from 399 DH", ar: "التوصيل مجاني في كل المغرب ابتداءً من 399 درهم" },
  share: { fr: "Partager ce produit", en: "Share this product", ar: "شاركي هذا المنتج" },
  shareText: { fr: "Choisis où envoyer ce produit.", en: "Choose where to send this product.", ar: "اختر أين ترسل هذا المنتج." },
  copied: { fr: "Lien copié", en: "Link copied", ar: "تم نسخ الرابط" },
  close: { fr: "Fermer", en: "Close", ar: "إغلاق" },
  open: { fr: "Voir {name}", en: "See {name}", ar: "عرض {name}" },
  listTitle: { fr: "Dépense le crédit de ta liste", en: "Spend your list credit", ar: "استعمل رصيد قائمتك" },
  listIntro: { fr: "Pour « {name} » : livré avec ta liste, payé avec ton crédit.", en: "For “{name}”: delivered with your list, paid with your credit.", ar: "لـ« {name} »: يصل مع القائمة، وتدفع ثمنه بالرصيد." },
  listCredit: { fr: "Crédit disponible", en: "Credit available", ar: "الرصيد المتبقي" },
  listOver: { fr: "Au-delà, tu paies seulement la différence.", en: "Beyond that, you only pay the difference.", ar: "إذا تجاوزته، تدفع الفرق فقط." },
  listBack: { fr: "Retour à la liste", en: "Back to the list", ar: "العودة إلى القائمة" },
  listCart: { fr: "Voir le panier", en: "See cart", ar: "عرض السلة" },
  errTaken: { fr: "Un proche a déjà offert cet article.", en: "Someone already gave this item.", ar: "قدّم أحدهم هذا المنتج بالفعل." },
} as const;

/** Pourcentage de la promo, arrondi. */
const off = (p: ShopProduct) => (p.oldPrice ? Math.round((1 - p.price / p.oldPrice) * 100) : 0);

type Sort = "must" | "asc" | "desc";
export type ShopOccasion = { id: string; name: string; icon: string; topics: string[] };

export function Shop({ lang, products, occasions, cats, signedIn, initialProduct = null, autoAdd = false, forList = null }: {
  lang: Locale; products: ShopProduct[]; occasions: ShopOccasion[]; cats: { id: string; name: string }[]; signedIn: boolean;
  /** Lien partagé « ?produit=… » : la fenêtre du produit s'ouvre tout de suite. */
  initialProduct?: string | null;
  /** Retour de la connexion après « Ajouter » : on ajoute le produit sans redemander. */
  autoAdd?: boolean;
  /** Liste finalisée de la personne (?liste=…) : les articles vont dans la liste, payés avec le crédit de la cagnotte. */
  forList?: { code: string; title: string; creditLeft: number } | null;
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
  const self = cart?.groups.find((g) => (forList ? g.code === forList.code : g.kind === "self"));
  const qtyOf = (id: string) => self?.items.find((i) => i.productId === id)?.qty ?? 0;

  const occasion = occasions.find((o) => o.id === occ);
  const inOcc = useMemo(() => (occasion ? products.filter((p) => occasion.topics.includes(p.category)) : products), [products, occasion]);
  const occCats = useMemo(() => cats.filter((c) => inOcc.some((p) => p.category === c.id)), [cats, inOcc]);
  // Recherche sans accents, majuscules ni pluriel, dans le nom (toutes langues) et le thème.
  const found = useMemo(() => {
    const words = searchWords(q);
    if (!words.length) return inOcc;
    return inOcc.filter((p) => matches(words, p.name.fr, p.name.ar, p.name.en, cats.find((c) => c.id === p.category)?.name));
  }, [inOcc, q, cats]);
  // Lien « Voir tout dans la boutique » de la barre de recherche du site : /acheter?q=…
  useEffect(() => {
    const asked = new URLSearchParams(window.location.search).get("q");
    if (asked) setQ(asked.slice(0, 60));
  }, []);
  // Taper une recherche cherche dans tous les thèmes : sinon « biberon » dans « Sommeil » ne trouve rien.
  const typeQuery = (v: string) => { if (!q.trim() && v.trim()) setCat("all"); setQ(v); };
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
      const r = forList ? await addToListAction({ code: forList.code, productId: p.id }) : await addSelfAction({ productId: p.id, lang });
      if (r.ok) {
        await refreshCart();
        setFlash({ id: p.id, text: T.added[lang], ok: true });
      } else {
        setFlash({ id: p.id, text: r.reason === "unavailable" ? T.errUnavailable[lang] : r.reason === "limit" ? T.errLimit[lang] : r.reason === "taken" ? T.errTaken[lang] : T.errGeneric[lang], ok: false });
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
      <h1 className="page-title mt-2 text-center">{forList ? T.listTitle[lang] : T.title[lang]}</h1>
      <p className="page-sub text-center">{forList ? fill(T.listIntro[lang], { name: forList.title }) : T.intro[lang]}</p>
      {forList && (() => {
        // Crédit encore libre une fois ce qui est déjà dans le panier pour cette liste compté.
        const used = self?.finalized?.credit ?? 0;
        const left = Math.max(0, (self?.finalized?.creditLeft ?? forList.creditLeft) - used);
        return (
          <div className="mx-auto mt-5 flex max-w-md flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface px-4 py-3">
            <div>
              <p className="text-xs font-semibold text-muted">{T.listCredit[lang]}</p>
              <p className="text-xl font-bold tabular-nums">{formatMad(left, lang)}</p>
              <p className="text-xs text-muted">{T.listOver[lang]}</p>
            </div>
            <div className="flex flex-col items-end gap-1.5">
              {!!self?.items.length && <button type="button" onClick={openCart} className="btn btn-primary btn-sm !font-semibold">{T.listCart[lang]}</button>}
              <a href={`/${lang}/d/${forList.code}`} className="text-sm font-semibold text-ink-soft underline-offset-4 hover:underline">{T.listBack[lang]}</a>
            </div>
          </div>
        );
      })()}


      {/* Même pilule de recherche que sur l'accueil. */}
      <label className="mx-auto mt-8 flex h-12 w-full max-w-md items-center gap-3 rounded-full border border-line bg-surface px-4 shadow-sm focus-within:border-pistache focus-within:ring-2 focus-within:ring-pistache/20">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="size-[18px] shrink-0 text-muted"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
        <span className="sr-only">{T.search[lang]}</span>
        {/* 16 px : sous cette taille, l'iPhone zoome la page quand on touche le champ. Entrée ferme le clavier, les résultats sont déjà là. */}
        <input type="search" data-bare value={q} onChange={(e) => typeQuery(e.target.value)} placeholder={T.search[lang]} maxLength={60}
          enterKeyHint="search" autoComplete="off" onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
          className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted [&::-webkit-search-cancel-button]:hidden" />
        {q && <button type="button" onClick={() => setQ("")} className="shrink-0 text-sm font-semibold text-ink-soft hover:text-ink">{T.clear[lang]}</button>}
      </label>

      {/* Occasions en icônes sous la recherche. Une seule occasion (les autres cachées dans l'admin) : pas de choix à faire. */}
      {occasions.length > 1 && <div className="mt-4">
        <OccasionTiles label={T.title[lang]} value={occ} onChange={(v) => { setOcc(v); setCat("all"); }}
          options={[{ id: "all", label: T.all[lang], icon: "/illus/perso.webp" }, ...occasions.map((o) => ({ id: o.id, label: o.name, icon: o.icon }))]} />
      </div>}

      {/* Thème et tri : deux menus discrets sur la ligne du nombre d'articles (choix d'El Mehdi, à la place des pastilles). */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm">
        <p className="font-semibold text-muted" aria-live="polite">
          <span className="tabular-nums text-ink">{count}</span> {items.length === 1 || (lang === "fr" && items.length === 0) ? T.product[lang] : T.products[lang]}
        </p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {(promoCount > 0 || chipCats.length > 1) && <label className="relative flex cursor-pointer items-center gap-1 font-semibold text-ink-soft">
            <span>{T.themeBy[lang]}</span>
            {/* Le menu natif est posé, invisible, sur le texte : la ligne garde la largeur du thème choisi. */}
            <span className="max-w-[10rem] truncate text-ink">{cat === "all" ? T.all[lang] : cat === "promo" ? `% ${T.onPromo[lang]}` : chipCats.find((c) => c.id === cat)?.name ?? T.all[lang]}</span>
            <span aria-hidden="true" className="text-xs text-ink">▾</span>
            <select data-bare value={cat} onChange={(e) => setCat(e.target.value)} className="absolute inset-0 cursor-pointer appearance-none opacity-0">
              <option value="all">{T.all[lang]} ({found.length})</option>
              {promoCount > 0 && <option value="promo">% {T.onPromo[lang]} ({promoCount})</option>}
              {chipCats.length > 1 && chipCats.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.n})</option>)}
            </select>
          </label>}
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
  const [sharing, setSharing] = useState(false);
  const sharingRef = useRef(false);
  sharingRef.current = sharing;
  const why = p.why[lang] || p.why.fr || "";
  // Pendant le partage, la fenêtre de partage prend le clavier (Tab, Échap) à sa place.
  const box = useDialogFocus<HTMLDivElement>(!sharing);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !sharingRef.current) onClose(); };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [onClose]);
  const shareUrl = typeof window === "undefined" ? "" : `${window.location.origin}/${lang}/acheter?produit=${p.id}`;
  const shareMsg = `${p.name[lang]} · ${formatMad(p.price, lang)}\n${shareUrl}`;
  const shareT = { ...v2(lang), shareSheetTitle: T.share[lang], shareSheetText: T.shareText[lang] };
  // Portail dans <body> : la fenêtre couvre tout l'écran, barre de gauche comprise.
  return createPortal(
    <>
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
            <button type="button" onClick={() => setSharing(true)} className="mx-auto mt-1.5 flex items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-ink"><Icon name="share" className="size-4" />{T.share[lang]}</button>
          </div>
        </div>
      </div>
    </div>
    {/* À côté de la fenêtre produit, pas dedans : un clic sur son voile ne doit pas fermer le produit. */}
    <ShareSheet open={sharing} onClose={() => setSharing(false)} t={shareT} url={shareUrl} message={shareMsg} publicText={shareMsg} hasCode={false} />
    </>,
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
            className="anim-press group grid size-10 shrink-0 place-items-center rounded-full sm:size-12">
            {o.icon ? (
              <img src={o.icon} alt="" width={48} height={48} className={`size-7 transition duration-300 sm:size-9 ${on ? "scale-110" : "opacity-60 grayscale group-hover:opacity-100 group-hover:grayscale-0"}`} />
            ) : (
              <span aria-hidden="true" className={`grid size-7 grid-cols-2 place-content-center gap-1 transition ${on ? "" : "opacity-60 grayscale"}`}>
                <i className="size-2 rounded-full bg-logo-blue" /><i className="size-2 rounded-full bg-logo-pink" />
                <i className="size-2 rounded-full bg-logo-yellow" /><i className="size-2 rounded-full bg-logo-green" />
              </span>
            )}
          </button>
        );
      })}
      </div>
    </div>
  );
}

