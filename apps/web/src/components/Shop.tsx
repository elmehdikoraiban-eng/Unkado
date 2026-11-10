import type React from "react";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { formatMad, type Locale, type SelfOrder, type ShopProduct } from "@mamanona/shared";
import { Icon } from "@/components/Icon";
import { useTween } from "@/components/GiftIdeas";
import { addSelfAction } from "@/lib/actions";
import { refreshCart, useCart } from "@/lib/cart";
import { fill } from "@/lib/i18n/messages";

/**
 * Boutique « Acheter pour moi » : on achète pour soi, sans liste ni partage. « Ajouter » met l'article dans le panier
 * (partie « Pour moi »), le panier se paie en un seul virement avec les cadeaux réservés sur des listes.
 * Darija au masculin, comme dans l'espace connecté.
 */
const T = {
  title: { fr: "Achète pour toi, on te livre", en: "Buy for yourself, we deliver", ar: "شري لراسك، و حنا نوصلوك" },
  intro: { fr: "Sans liste et sans partage : tu choisis, tu paies, on livre.", en: "No list, no sharing: you choose, you pay, we deliver.", ar: "بلا ليستة و بلا بارطاج: كتختار، كتخلّص، ونوصلو ليك." },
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
  products: { fr: "articles", en: "items", ar: "حوايج" },
  product: { fr: "article", en: "item", ar: "حاجة" },
  add: { fr: "Ajouter", en: "Add", ar: "زيد" },
  added: { fr: "Ajouté", en: "Added", ar: "تزاد" },
  inCart: { fr: "{n} dans le panier", en: "{n} in cart", ar: "{n} فالسلة" },
  soon: { fr: "Bientôt disponible", en: "Coming soon", ar: "قريبا" },
  none: { fr: "Aucun article ici. Essaie un autre thème.", en: "No item here. Try another theme.", ar: "ما كاين حتى حاجة هنا. جرب موضوع آخر." },
  reset: { fr: "Tout afficher", en: "Show all", ar: "بيّن كلشي" },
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

type Sort = "must" | "asc" | "desc";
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
  const [cat, setCat] = useState("all");
  const [sort, setSort] = useState<Sort>("must");
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState<string | null>(null);
  const [flash, setFlash] = useState<{ id: string; text: string; ok: boolean } | null>(null);
  const cart = useCart();
  const self = cart?.groups.find((g) => g.kind === "self");
  const qtyOf = (id: string) => self?.items.find((i) => i.productId === id)?.qty ?? 0;

  const occasion = occasions.find((o) => o.id === occ);
  const inOcc = useMemo(() => (occasion ? products.filter((p) => occasion.topics.includes(p.category)) : products), [products, occasion]);
  const occCats = useMemo(() => cats.filter((c) => inOcc.some((p) => p.category === c.id)), [cats, inOcc]);
  const items = useMemo(() => {
    const list = inOcc.filter((p) => (cat === "all" || p.category === cat));
    // Ce qu'on peut acheter tout de suite passe avant « Bientôt disponible ».
    return [...list].sort((a, b) => Number(b.available) - Number(a.available)
      || (sort === "asc" ? a.price - b.price : sort === "desc" ? b.price - a.price : Number(b.must) - Number(a.must) || a.price - b.price));
  }, [inOcc, cat, sort]);
  const count = useTween(items.length);
  const animKey = `${occ}|${cat}|${sort}`;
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
        <OccasionTiles label={T.title[lang]} value={occ} onChange={(v) => { setOcc(v); setCat("all"); }}
          options={[{ id: "all", label: T.all[lang] }, ...occasions.map((o) => ({ id: o.id, label: o.name, icon: o.icon }))]} />
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-3">
        <p className="text-sm font-semibold text-muted" aria-live="polite">
          <span className="tabular-nums text-ink">{count}</span> {items.length === 1 ? T.product[lang] : T.products[lang]}
        </p>
        <div className="ms-auto flex items-center gap-2">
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


      {items.length === 0 ? (
        <div key={animKey} className="anim-rise mt-4 rounded-[var(--radius-card)] border border-dashed border-line-strong bg-surface p-8 text-center">
          <p className="text-ink-soft">{T.none[lang]}</p>
          <button type="button" onClick={() => { setCat("all"); setOcc("all"); }} className="btn btn-secondary btn-sm mt-4">{T.reset[lang]}</button>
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

      {/* Bandeau qui suit le défilement : livraison et moyens de paiement (le panier est en haut à droite). */}
      <div className="sticky bottom-0 z-20 -mx-4 mt-6 border-t border-line bg-canvas/90 px-4 py-3 backdrop-blur">
        <p className="flex items-center gap-2 text-sm text-ink-soft"><Icon name="truck" className="size-[1.1rem] shrink-0 text-muted" />{T.barEmpty[lang]}</p>
      </div>
    </div>
  );
}

/** Occasions en tuiles : grande icône dans un carré doux, nom en dessous ; la tuile choisie est cerclée de bleu. */
function OccasionTiles<V extends string>({ value, options, onChange, label }: { value: V; options: { id: V; label: string; icon?: string }[]; onChange: (v: V) => void; label: string }) {
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    row.current?.querySelector<HTMLElement>(`[data-id="${value}"]`)?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  }, [value]);
  return (
    <div role="radiogroup" aria-label={label} ref={row} className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-1 pt-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {options.map((o) => {
        const on = o.id === value;
        return (
          <button key={o.id} data-id={o.id} type="button" role="radio" aria-checked={on} onClick={() => onChange(o.id)}
            className="anim-press group flex w-[5.25rem] shrink-0 flex-col items-center gap-1.5 rounded-2xl pb-1 text-center">
            <span className={`flex size-16 items-center justify-center rounded-2xl transition ${on ? "bg-brand-soft ring-2 ring-brand" : "bg-surface ring-1 ring-line group-hover:ring-line-strong"}`}>
              {o.icon ? (
                <img src={o.icon} alt="" width={40} height={40} className={`size-10 transition-transform duration-300 ${on ? "scale-110" : "group-hover:scale-105"}`} />
              ) : (
                <span aria-hidden="true" className="grid grid-cols-2 gap-1">
                  <i className="size-3 rounded-full bg-logo-blue" /><i className="size-3 rounded-full bg-logo-pink" />
                  <i className="size-3 rounded-full bg-logo-yellow" /><i className="size-3 rounded-full bg-logo-green" />
                </span>
              )}
            </span>
            <span className={`line-clamp-2 text-xs leading-tight ${on ? "font-semibold text-ink" : "text-ink-soft"}`}>{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}
