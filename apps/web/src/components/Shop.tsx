import type React from "react";
import { useMemo, useState, useTransition } from "react";
import { formatMad, type Locale, type SelfOrder, type ShopProduct } from "@mamanona/shared";
import { Icon } from "@/components/Icon";
import { Pills, useTween } from "@/components/GiftIdeas";
import { addSelfAction } from "@/lib/actions";
import { cartCount, openCart, refreshCart, useCart } from "@/lib/cart";
import { fill } from "@/lib/i18n/messages";

/**
 * Boutique « Acheter pour moi » : on achète pour soi, sans liste ni partage. « Ajouter » met l'article dans le panier
 * (partie « Pour moi »), le panier se paie en un seul virement avec les cadeaux réservés sur des listes.
 * Darija au masculin, comme dans l'espace connecté.
 */
const T = {
  title: { fr: "Achète pour toi, on te livre", en: "Buy for yourself, we deliver", ar: "شري لراسك، و حنا نوصلوك" },
  intro: { fr: "Sans liste et sans partage : tu choisis, tu paies comme tu veux (banque, agence, Western Union, Inwi Money…), on livre chez toi.", en: "No list, no sharing: you choose, pay your way (bank, agency, Western Union, Inwi Money…), and we deliver to you.", ar: "بلا ليستة و بلا بارطاج: كتختار، كتخلّص كيف بغيتي، و حنا نوصلوك لدارك." },
  all: { fr: "Tout", en: "All", ar: "كلشي" },
  budget: { fr: "Budget", en: "Budget", ar: "الميزانية" },
  budgets: {
    all: { fr: "Tous les prix", en: "All prices", ar: "كل الأثمنة" },
    low: { fr: "Moins de 300 DH", en: "Under 300 DH", ar: "أقل من 300 درهم" },
    mid: { fr: "300 à 700 DH", en: "300 to 700 DH", ar: "من 300 حتى 700 درهم" },
    high: { fr: "Plus de 700 DH", en: "Over 700 DH", ar: "أكثر من 700 درهم" },
  },
  theme: { fr: "Thème", en: "Theme", ar: "الموضوع" },
  allThemes: { fr: "Tous les thèmes", en: "All themes", ar: "كل المواضيع" },
  sort: { fr: "Trier", en: "Sort", ar: "رتّب" },
  sorts: {
    must: { fr: "Essentiels d’abord", en: "Essentials first", ar: "الضروري هو الأول" },
    asc: { fr: "Prix croissant", en: "Price: low to high", ar: "الثمن من الرخيص" },
    desc: { fr: "Prix décroissant", en: "Price: high to low", ar: "الثمن من الغالي" },
  },
  must: { fr: "Essentiel", en: "Essential", ar: "ضروري" },
  products: { fr: "articles", en: "items", ar: "حوايج" },
  product: { fr: "article", en: "item", ar: "حاجة" },
  add: { fr: "Ajouter", en: "Add", ar: "زيد" },
  added: { fr: "Ajouté", en: "Added", ar: "تزاد" },
  inCart: { fr: "{n} dans le panier", en: "{n} in cart", ar: "{n} فالسلة" },
  soon: { fr: "Bientôt disponible", en: "Coming soon", ar: "قريبا" },
  none: { fr: "Aucun article ici. Essaie un autre budget ou un autre thème.", en: "No item here. Try another budget or theme.", ar: "ما كاين حتى حاجة هنا. جرب ميزانية ولا موضوع آخر." },
  reset: { fr: "Tout afficher", en: "Show all", ar: "بيّن كلشي" },
  cart: { fr: "Panier", en: "Cart", ar: "السلة" },
  pay: { fr: "Payer", en: "Pay", ar: "خلّص" },
  barEmpty: { fr: "Livraison partout au Maroc · paiement en banque, en agence ou par mobile", en: "Delivery across Morocco · pay by bank, agency or mobile", ar: "التوصيل فكل المغرب · الخلاص فالبنكة، فالوكالة ولا بالتيليفون" },
  errUnavailable: { fr: "Il n’en reste plus pour le moment.", en: "None left for now.", ar: "ما بقاش دابا." },
  errLimit: { fr: "Tu as déjà beaucoup d’articles en attente : paie ton panier d’abord.", en: "You already have many items waiting: pay your cart first.", ar: "عندك بزاف ديال الحوايج كتسنا: خلّص السلة الأول." },
  errGeneric: { fr: "Ça n’a pas marché. Réessaie.", en: "That didn’t work. Try again.", ar: "ما خدماتش. عاود جرب." },
  orders: { fr: "Mes commandes", en: "My orders", ar: "الطلبيات ديالي" },
  orderOf: { fr: "Commande du {date}", en: "Order of {date}", ar: "طلبية {date}" },
  st: {
    review: { fr: "En vérification", en: "Being checked", ar: "كنتأكدو منها" },
    paid: { fr: "Payée", en: "Paid", ar: "مخلّصة" },
    preparing: { fr: "En préparation", en: "Being prepared", ar: "كتوجد" },
    shipped: { fr: "Expédiée", en: "Shipped", ar: "تصيفطات" },
    delivered: { fr: "Livrée", en: "Delivered", ar: "وصلات" },
  },
} as const;

type Budget = "all" | "low" | "mid" | "high";
type Sort = "must" | "asc" | "desc";
const BUDGETS: Record<Budget, (p: number) => boolean> = { all: () => true, low: (p) => p < 300, mid: (p) => p >= 300 && p <= 700, high: (p) => p > 700 };
export type ShopOccasion = { id: string; name: string; icon: string; topics: string[] };

function orderStatus(o: SelfOrder): keyof typeof T.st {
  if (o.pay === "review") return "review";
  return o.status === "open" ? "paid" : o.status;
}
const STATUS_STYLE: Record<keyof typeof T.st, string> = {
  review: "bg-blush-soft text-pistache", paid: "bg-brand-soft text-brand-strong", preparing: "bg-sun-soft text-sun", shipped: "bg-sun-soft text-sun", delivered: "bg-sand text-ink-soft",
};

export function Shop({ lang, products, occasions, cats, signedIn, orders }: { lang: Locale; products: ShopProduct[]; occasions: ShopOccasion[]; cats: { id: string; name: string }[]; signedIn: boolean; orders: SelfOrder[] }) {
  const [occ, setOcc] = useState("all");
  const [budget, setBudget] = useState<Budget>("all");
  const [cat, setCat] = useState("all");
  const [sort, setSort] = useState<Sort>("must");
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState<string | null>(null);
  const [flash, setFlash] = useState<{ id: string; text: string; ok: boolean } | null>(null);
  const cart = useCart();
  const self = cart?.groups.find((g) => g.kind === "self");
  const qtyOf = (id: string) => self?.items.find((i) => i.productId === id)?.qty ?? 0;
  const n = cartCount(cart);

  const occasion = occasions.find((o) => o.id === occ);
  const inOcc = useMemo(() => (occasion ? products.filter((p) => occasion.topics.includes(p.category)) : products), [products, occasion]);
  const occCats = useMemo(() => cats.filter((c) => inOcc.some((p) => p.category === c.id)), [cats, inOcc]);
  const items = useMemo(() => {
    const list = inOcc.filter((p) => BUDGETS[budget](p.price) && (cat === "all" || p.category === cat));
    // Ce qu'on peut acheter tout de suite passe avant « Bientôt disponible ».
    return [...list].sort((a, b) => Number(b.available) - Number(a.available)
      || (sort === "asc" ? a.price - b.price : sort === "desc" ? b.price - a.price : Number(b.must) - Number(a.must) || a.price - b.price));
  }, [inOcc, budget, cat, sort]);
  const count = useTween(items.length);
  const animKey = `${occ}|${budget}|${cat}|${sort}`;
  const select = "h-9 appearance-none rounded-full border border-line bg-surface ps-3.5 pe-8 text-sm font-semibold text-ink-soft hover:border-line-strong";
  const dateFmt = (iso: string) => new Intl.DateTimeFormat(lang === "ar" ? "ar-MA" : lang === "en" ? "en-GB" : "fr-FR", { day: "numeric", month: "long" }).format(new Date(iso));

  function add(p: ShopProduct) {
    if (!signedIn && !cart) {
      // Il faut un compte pour la livraison : on revient ici après la connexion.
      window.location.href = `/${lang}/connexion?retour=${encodeURIComponent(`/${lang}/acheter`)}`;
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

  return (
    <div className="pb-6">
      <h1 className="text-2xl font-semibold tracking-tight">{T.title[lang]}</h1>
      <p className="mt-1 text-ink-soft">{T.intro[lang]}</p>

      {orders.length > 0 && (
        <details className="group mt-4 rounded-xl border border-line bg-surface">
          <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 font-semibold">
            <Icon name="box" className="size-[1.1rem] text-muted" />{T.orders[lang]}
            <span className="rounded-full bg-sand px-2 text-xs leading-5 text-ink-soft">{orders.length}</span>
            <span aria-hidden="true" className="ms-auto text-muted transition group-open:rotate-180">▾</span>
          </summary>
          <ul className="divide-y divide-line border-t border-line">
            {orders.map((o) => {
              const s = orderStatus(o);
              return (
                <li key={o.code} className="flex items-center gap-3 px-4 py-3">
                  <span className="flex shrink-0 -space-x-1.5 rtl:space-x-reverse" aria-hidden="true">{o.items.slice(0, 3).map((i, k) => <span key={k} className="flex size-8 items-center justify-center rounded-full border-2 border-surface bg-sand text-sm">{i.emoji}</span>)}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">{fill(T.orderOf[lang], { date: dateFmt(o.createdAt) })}</p>
                    <p className="truncate text-xs text-muted">{o.items.map((i) => `${i.qty > 1 ? `${i.qty} × ` : ""}${i.name[lang]}`).join(", ")}{o.city ? ` · ${o.city}` : ""}</p>
                  </div>
                  <span className="shrink-0 text-sm font-semibold tabular-nums">{formatMad(o.amount, lang)}</span>
                  <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLE[s]}`}>{T.st[s][lang]}</span>
                </li>
              );
            })}
          </ul>
        </details>
      )}

      <div className="mt-5">
        <Pills big label={T.title[lang]} value={occ} onChange={(v) => { setOcc(v); setCat("all"); }}
          options={[{ id: "all", label: T.all[lang] }, ...occasions.map((o) => ({ id: o.id, label: o.name, icon: o.icon }))]} />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3">
        <div className="min-w-0 max-w-full">
          <Pills label={T.budget[lang]} value={budget} onChange={setBudget} options={(Object.keys(BUDGETS) as Budget[]).map((b) => ({ id: b, label: T.budgets[b][lang] }))} />
        </div>
        <div className="flex items-center gap-2 sm:ms-auto">
          {occCats.length > 1 && (
            <label className="relative">
              <span className="sr-only">{T.theme[lang]}</span>
              <select value={cat} onChange={(e) => setCat(e.target.value)} className={select}>
                <option value="all">{T.allThemes[lang]}</option>
                {occCats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <span aria-hidden="true" className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-xs text-muted">▾</span>
            </label>
          )}
          <label className="relative">
            <span className="sr-only">{T.sort[lang]}</span>
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className={select}>
              {(Object.keys(T.sorts) as Sort[]).map((s) => <option key={s} value={s}>{T.sorts[s][lang]}</option>)}
            </select>
            <span aria-hidden="true" className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-xs text-muted">▾</span>
          </label>
        </div>
      </div>

      <p className="mt-5 text-sm font-semibold text-muted" aria-live="polite">
        <span className="tabular-nums text-ink">{count}</span> {items.length === 1 ? T.product[lang] : T.products[lang]}
      </p>

      {items.length === 0 ? (
        <div key={animKey} className="anim-rise mt-4 rounded-[var(--radius-card)] border border-dashed border-line-strong bg-surface p-8 text-center">
          <p className="text-ink-soft">{T.none[lang]}</p>
          <button type="button" onClick={() => { setBudget("all"); setCat("all"); setOcc("all"); }} className="btn btn-secondary btn-sm mt-4">{T.reset[lang]}</button>
        </div>
      ) : (
        <ul key={animKey} className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((p, k) => {
            const q = qtyOf(p.id);
            const f = flash?.id === p.id ? flash : null;
            return (
              <li key={p.id} className="anim-rise" style={{ "--i": Math.min(k, 12) } as React.CSSProperties}>
                <div className={`flex h-full flex-col overflow-hidden rounded-[var(--radius-card)] border bg-surface transition ${q ? "border-brand" : "border-line"}`}>
                  <span className="relative flex aspect-square items-center justify-center overflow-hidden bg-sand">
                    {p.image ? <img src={p.image} alt="" loading="lazy" className={`size-full object-cover ${p.available ? "" : "opacity-60"}`} />
                      : <span aria-hidden="true" className={`text-6xl ${p.available ? "" : "opacity-60"}`}>{p.emoji}</span>}
                    {p.must && <span className="absolute start-2 top-2 rounded-full bg-surface/95 px-2 py-0.5 text-xs font-semibold text-brand shadow-sm">★ {T.must[lang]}</span>}
                    {q > 0 && <span className="absolute end-2 top-2 rounded-full bg-brand px-2 py-0.5 text-xs font-semibold text-white shadow-sm">{fill(T.inCart[lang], { n: q })}</span>}
                    <span className="absolute bottom-2 end-2 rounded-full bg-ink/85 px-2.5 py-1 text-sm font-semibold tabular-nums text-white backdrop-blur">{formatMad(p.price, lang)}</span>
                  </span>
                  <span className="flex flex-1 flex-col p-3">
                    <span className="font-semibold leading-snug">{p.name[lang]}</span>
                    <span className="mt-0.5 text-xs text-muted">{cats.find((c) => c.id === p.category)?.name}</span>
                    <span className="mt-auto pt-3">
                      {p.available ? (
                        <button type="button" disabled={pending && busy === p.id} onClick={() => add(p)}
                          className="anim-press flex w-full items-center justify-center gap-1.5 rounded-[var(--radius-control)] bg-brand px-3 py-2 text-sm font-bold text-white transition hover:bg-brand-strong disabled:opacity-60">
                          <Icon name={f?.ok ? "check" : "bag"} className="size-4" />{busy === p.id ? "…" : f?.ok ? f.text : T.add[lang]}
                        </button>
                      ) : (
                        <span className="flex w-full items-center justify-center rounded-[var(--radius-control)] bg-sand px-3 py-2 text-sm font-semibold text-muted">{T.soon[lang]}</span>
                      )}
                      {f && !f.ok && <span role="alert" className="mt-1.5 block text-xs font-semibold text-danger">{f.text}</span>}
                    </span>
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* Bandeau qui suit le défilement : le panier et « Payer ». */}
      <div className="sticky bottom-0 z-20 -mx-4 mt-6 border-t border-line bg-canvas/90 px-4 py-3 backdrop-blur">
        {n > 0 && cart ? (
          <div className="flex items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-logo-pink text-white"><Icon name="cart" className="size-5" /></span>
            <p className="min-w-0 flex-1 truncate text-sm text-ink-soft">
              <span className="font-semibold text-ink">{T.cart[lang]}</span> · <span className="tabular-nums">{n}</span> {n === 1 ? T.product[lang] : T.products[lang]} · <span className="font-semibold tabular-nums text-ink">{formatMad(cart.total, lang)}</span>
            </p>
            <button type="button" onClick={openCart} className="shrink-0 rounded-[var(--radius-control)] bg-brand px-6 py-2.5 font-bold text-white hover:bg-brand-strong">{T.pay[lang]}</button>
          </div>
        ) : (
          <p className="flex items-center gap-2 text-sm text-ink-soft"><Icon name="truck" className="size-[1.1rem] text-muted" />{T.barEmpty[lang]}</p>
        )}
      </div>
    </div>
  );
}
