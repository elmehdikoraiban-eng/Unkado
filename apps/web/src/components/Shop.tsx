import type React from "react";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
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
} as const;

type Sort = "must" | "asc" | "desc";
export type ShopOccasion = { id: string; name: string; icon: string; topics: string[] };

export function Shop({ lang, products, occasions, cats, signedIn }: { lang: Locale; products: ShopProduct[]; occasions: ShopOccasion[]; cats: { id: string; name: string }[]; signedIn: boolean }) {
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

  return (
    <div className="pb-6">
      <h1 className="page-title mt-2 text-center">{T.title[lang]}</h1>
      <p className="page-sub text-center">{T.intro[lang]}</p>


      <div className="mt-8">
        <OccasionTiles label={T.title[lang]} value={occ} onChange={(v) => { setOcc(v); setCat("all"); }}
          options={[{ id: "all", label: T.all[lang], icon: "/illus/perso.webp" }, ...occasions.map((o) => ({ id: o.id, label: o.name, icon: o.icon }))]} />
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-3">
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
                      {p.available && q > 0 ? (
                        // Déjà dans le panier : le bouton devient un compteur (−  ×2  +).
                        <span className="flex w-full items-center justify-between rounded-[var(--radius-control)] border-2 border-brand bg-brand-soft" dir="ltr">
                          <button type="button" aria-label={T.less[lang]} disabled={pending && busy === p.id} onClick={() => remove(p)} className="anim-press grid h-9 w-11 place-items-center text-xl font-bold leading-none text-brand disabled:opacity-50">−</button>
                          <span className="text-sm font-bold tabular-nums text-brand">{busy === p.id ? "…" : `×${q}`}</span>
                          <button type="button" aria-label={T.more[lang]} disabled={pending && busy === p.id} onClick={() => add(p)} className="anim-press grid h-9 w-11 place-items-center text-xl font-bold leading-none text-brand disabled:opacity-50">+</button>
                        </span>
                      ) : p.available ? (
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

    </div>
  );
}

/** Occasions : petite icône sans cadre, nom en dessous ; celle choisie est sur fond blanc, nom en gras. */
function OccasionTiles<V extends string>({ value, options, onChange, label }: { value: V; options: { id: V; label: string; icon?: string }[]; onChange: (v: V) => void; label: string }) {
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    row.current?.querySelector<HTMLElement>(`[data-id="${value}"]`)?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  }, [value]);
  return (
    <div ref={row} className="-mx-4 overflow-x-auto px-4 pb-1 pt-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {/* w-max + mx-auto : centrées quand elles tiennent, défilement quand elles débordent. */}
      <div role="radiogroup" aria-label={label} className="mx-auto flex w-max gap-1.5">
      {options.map((o) => {
        const on = o.id === value;
        return (
          <button key={o.id} data-id={o.id} type="button" role="radio" aria-checked={on} onClick={() => onChange(o.id)}
            className={`anim-press group flex min-w-[5rem] shrink-0 flex-col items-center gap-1.5 rounded-2xl px-3 py-2 text-center transition ${on ? "bg-surface shadow-sm" : "hover:bg-surface/70"}`}>
            {o.icon ? (
              <img src={o.icon} alt="" width={48} height={48} className={`size-12 transition-transform duration-300 ${on ? "scale-110" : "group-hover:scale-105"}`} />
            ) : (
              <span aria-hidden="true" className="grid size-9 grid-cols-2 place-content-center gap-1">
                <i className="size-2.5 rounded-full bg-logo-blue" /><i className="size-2.5 rounded-full bg-logo-pink" />
                <i className="size-2.5 rounded-full bg-logo-yellow" /><i className="size-2.5 rounded-full bg-logo-green" />
              </span>
            )}
            <span className={`whitespace-nowrap text-sm leading-tight ${on ? "font-bold text-ink" : "font-medium text-ink-soft"}`}>{o.label}</span>
          </button>
        );
      })}
      </div>
    </div>
  );
}
