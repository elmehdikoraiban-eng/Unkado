import { useEffect, useRef, useState } from "react";
import { addProductAction, browseAction, previewProductsAction, removeItemAction, searchShops } from "@/lib/actions";
import { ProductCard } from "@/components/ProductCards";
import { Icon } from "@/components/Icon";
import { Skel } from "@/components/Skel";
import { fill } from "@/lib/i18n/messages";
import { shortName } from "../lib/shortName";
import { CATEGORIES, type DossierBrowse, type Locale, type PreviewProduct, type ShopProduct } from "@mamanona/shared";

const T = {
  help: { fr: "Coche pour ajouter un cadeau à ta liste, décoche pour l'enlever. « Voir les modèles » pour choisir le produit exact.", en: "Tick to add a gift to your list, untick to remove it. “See the models” to pick the exact product.", ar: "حدّد لإضافة هدية إلى قائمتك، وألغِ التحديد لإزالتها. « عرض الطرازات » لاختيار المنتج بالضبط." },
  models: { fr: "Voir les {n} modèles", en: "See the {n} models", ar: "عرض {n} طراز" },
  change: { fr: "Changer de modèle", en: "Change model", ar: "تغيير الطراز" },
  qty: { fr: "{n} conseillés", en: "{n} recommended", ar: "{n} موصى بها" },
  must: { fr: "Indispensable", en: "Essential", ar: "ضروري" },
  added: { fr: "Ajouté à ta liste", en: "Added to your list", ar: "أُضيف إلى قائمتك" },
  removed: { fr: "Enlevé de ta liste", en: "Removed from your list", ar: "أُزيل من قائمتك" },
  changed: { fr: "Modèle changé", en: "Model changed", ar: "تم تغيير الطراز" },
  taken: { fr: "Déjà offert : il reste dans ta liste", en: "Already given: it stays on your list", ar: "تم إهداؤه: يبقى في قائمتك" },
  error: { fr: "Ça n'a pas marché, réessaie.", en: "That didn't work, try again.", ar: "لم ينجح ذلك، حاول مرة أخرى." },
  own: { fr: "Ajouter mon propre cadeau", en: "Add my own gift", ar: "أضف هديتي الخاصة" },
  all: { fr: "Tout", en: "All", ar: "الكل" },
  help2: { fr: "Touche un produit pour l'ajouter à ta liste, ou coche une idée sans choisir de modèle.", en: "Tap a product to add it to your list, or tick an idea without picking a model.", ar: "المس منتجاً لإضافته إلى قائمتك، أو حدّد فكرة دون اختيار طراز." },
  add: { fr: "Ajouter", en: "Add", ar: "أضف" },
  inList: { fr: "Dans ma liste", en: "On my list", ar: "في قائمتي" },
  more: { fr: "Voir plus", en: "See more", ar: "عرض المزيد" },
  nModels: { fr: "{n} modèles choisis", en: "{n} models chosen", ar: "{n} طرازات مختارة" },
} as const;

type Link = DossierBrowse["links"][number];

/**
 * Onglet « Parcourir » de la créatrice (choix d'El Mehdi, 2026-11-23) : l'ancien écran « Ta liste est prête » du questionnaire,
 * mais sur sa liste. Cocher ajoute tout de suite, décocher enlève, « Voir les modèles » remplace l'idée par le vrai produit.
 */
export function BrowseList({ locale, code, items, onChange }: { locale: Locale; code: string; items: { productId: string | null; name: { fr: string; en: string; ar: string }; imageUrl: string | null }[]; onChange: (delta: number) => void }) {
  // Pas de rechargement de page pendant qu'elle parcourt : on garde ici les modèles choisis (nom + photo) et l'écart de nombre d'articles.
  const [known, setKnown] = useState(() => items.filter((i) => i.productId).map((i) => ({ productId: i.productId, name: i.name, imageUrl: i.imageUrl })));
  const start = useRef<number | null>(null);
  const [products, setProducts] = useState<PreviewProduct[] | null>(null);
  const [links, setLinks] = useState<Link[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [idea, setIdea] = useState<string>("all");
  const [toast, setToast] = useState<{ text: string; ok: boolean } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [topicsOrder, setTopicsOrder] = useState<string[]>([]);

  const say = (text: string, ok = true) => {
    setToast({ text, ok });
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 2200);
  };
  const reload = async () => {
    const b = await browseAction(code);
    if (b.ok) {
      setLinks(b.links);
      if (start.current === null) start.current = b.links.length;
    }
    return b;
  };
  useEffect(() => {
    let alive = true;
    (async () => {
      const b = await reload();
      if (!b.ok || !alive) return;
      setTopicsOrder(b.topics);
      const r = await previewProductsAction({ topics: b.topics, answers: b.answers });
      if (!alive) return;
      // Comme dans le questionnaire : seulement les idées qui ont de vrais modèles en boutique (sinon tout, pour ne jamais rester vide).
      const list = r.ok ? r.products : [];
      const withModels = list.some((p) => p.models) ? list.filter((p) => p.models) : list;
      setProducts(withModels.some((p) => p.available) ? withModels.filter((p) => p.available) : withModels);
    })();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  const linksOf = (p: PreviewProduct) => links.filter((l) => l.idea === p.id);
  const run = async (key: string, job: () => Promise<boolean>, message: string) => {
    setBusy(key);
    const ok = await job().catch(() => false);
    const b = await reload();
    setBusy(null);
    say(ok ? message : T.error[locale], ok);
    if (ok && b.ok) onChange(b.links.length - (start.current ?? b.links.length));
  };

  const toggle = (p: PreviewProduct) => {
    const mine = linksOf(p);
    if (!mine.length) return run(p.id, async () => (await addProductAction({ code, productId: p.id, qty: p.qty })).ok, T.added[locale]);
    const free = mine.filter((l) => !l.claimed);
    if (!free.length) return say(T.taken[locale], false);
    return run(p.id, async () => { for (const l of free) await removeItemAction({ code, itemId: l.itemId }); return true; }, T.removed[locale]);
  };

  // Un modèle choisi remplace l'idée générale (« Couches » devient « Pampers Premium ») ; un 2e toucher l'enlève.
  const pickModel = (p: PreviewProduct, m: ShopProduct) => {
    const mine = linksOf(p);
    const has = mine.find((l) => l.productId === m.id);
    if (has) {
      if (has.claimed) return say(T.taken[locale], false);
      return run(p.id, async () => (await removeItemAction({ code, itemId: has.itemId })).ok, T.removed[locale]);
    }
    const generic = mine.find((l) => l.productId === p.id && !l.claimed);
    setKnown((k) => [...k, { productId: m.id, name: m.name, imageUrl: m.image }]);
    return run(p.id, async () => {
      const r = await addProductAction({ code, productId: m.id });
      if (r.ok && generic) await removeItemAction({ code, itemId: generic.itemId });
      return r.ok;
    }, generic ? T.changed[locale] : T.added[locale]);
  };

  if (!products) {
    return (
      <ul aria-busy="true" className="mt-4 grid divide-y divide-line">
        {[0, 1, 2, 3, 4].map((i) => (
          <li key={i} aria-hidden="true" className="flex items-center gap-3 py-4">
            <Skel className="size-16 shrink-0 rounded-xl" />
            <span className="grid min-w-0 flex-1 gap-2"><Skel className="h-4 w-2/3" /><Skel className="h-3 w-24" /></span>
            <Skel className="size-6 shrink-0" />
          </li>
        ))}
      </ul>
    );
  }

  const cats = CATEGORIES.filter((c) => products.some((p) => p.category === c.id))
    .sort((a, b) => (topicsOrder.indexOf(a.id) + 99) % 99 - (topicsOrder.indexOf(b.id) + 99) % 99);
  const ordered = cats.flatMap((c) => products.filter((p) => p.category === c.id));
  const current = idea === "all" ? null : ordered.find((p) => p.id === idea) ?? null;
  const pick = (id: string) => { setIdea(id); window.scrollTo({ top: 0, behavior: "smooth" }); };

  // En-tête d'une idée : nom, conseils, case pour mettre l'idée sans modèle précis.
  const head = (p: PreviewProduct, big = false) => {
    const mine = linksOf(p);
    const on = mine.length > 0;
    const models = mine.filter((l) => l.productId !== p.id);
    const loading = busy === p.id;
    return (
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <h3 className={`font-bold leading-snug ${big ? "text-lg" : ""}`}>{shortName(p, locale)}</h3>
          <p className="mt-0.5 flex flex-wrap gap-x-3 text-sm">
            {models.length > 0 && <span className="font-semibold text-pistache">{fill(T.nModels[locale], { n: models.length })}</span>}
            {p.qty > 1 && <span className="text-muted">{fill(T.qty[locale], { n: p.qty })}</span>}
            {p.must && <span className="font-medium text-sun">★ {T.must[locale]}</span>}
          </p>
        </div>
        <button type="button" role="checkbox" aria-checked={on} aria-label={shortName(p, locale)} disabled={loading} onClick={() => toggle(p)}
          className={`flex size-7 shrink-0 items-center justify-center rounded-lg border-2 transition ${on ? "border-pistache bg-pistache text-white" : "border-line-strong bg-surface"}`}>
          {loading ? <span className="size-3 animate-spin rounded-full border-2 border-current border-t-transparent" /> : on ? <Icon name="check" className="size-4" /> : null}
        </button>
      </div>
    );
  };
  const selectedOf = (p: PreviewProduct) => linksOf(p).map((l) => l.productId).filter((id) => id !== p.id);

  return (
    <div className="mt-4">
      {/* Sections : Tout, puis une par idée (Pyjamas, Serviettes…), le chiffre = modèles déjà dans la liste. */}
      <nav className="no-scrollbar sticky top-14 z-20 -mx-4 flex gap-2 overflow-x-auto border-b border-line bg-canvas/95 px-4 py-2.5 backdrop-blur lg:top-16">
        {[{ id: "all", label: T.all[locale], n: 0 }, ...ordered.map((p) => ({ id: p.id, label: shortName(p, locale), n: linksOf(p).length }))].map((c) => (
          <button key={c.id} type="button" onClick={() => pick(c.id)} aria-pressed={idea === c.id}
            className={`anim-press shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-semibold transition ${idea === c.id ? "border-ink bg-ink text-white" : "border-line bg-surface text-ink-soft hover:border-pistache"}`}>
            {c.label}{c.n ? <span className={`ms-1.5 rounded-full px-1.5 text-xs ${idea === c.id ? "bg-white text-ink" : "bg-pistache text-white"}`}>{c.n}</span> : null}
          </button>
        ))}
      </nav>
      {current ? (
        <section className="mt-5">
          {head(current, true)}
          <ModelGrid locale={locale} type={current.id} selected={selectedOf(current)} onPick={(m) => pickModel(current, m)} />
        </section>
      ) : cats.map((c) => (
        <section key={c.id} className="mt-6">
          <h2 className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">{c.emoji} {c.name[locale]}</h2>
          <div className="grid gap-7">
            {products.filter((p) => p.category === c.id).map((p) => (
              <div key={p.id}>
                {head(p)}
                {p.models ? (
                  <>
                    <ModelGrid locale={locale} type={p.id} limit={4} selected={selectedOf(p)} onPick={(m) => pickModel(p, m)} />
                    {p.models > 4 && <button type="button" onClick={() => pick(p.id)} className="mt-2 text-sm font-semibold text-pistache hover:underline">{fill(T.models[locale], { n: p.models })} {locale === "ar" ? "‹" : "›"}</button>}
                  </>
                ) : null}
              </div>
            ))}
          </div>
        </section>
      ))}
      {toast && (
        <p role="status" className={`fixed inset-x-0 bottom-24 z-50 mx-auto w-fit rounded-full px-4 py-2.5 text-sm font-semibold text-white shadow-lg ${toast.ok ? "bg-ink" : "bg-danger"}`}>
          {toast.ok ? "✓ " : ""}{toast.text}
        </p>
      )}
    </div>
  );
}

/** Les vrais produits d'une idée en grille : toucher une carte l'ajoute à la liste (ou l'enlève). */
function ModelGrid({ locale, type, limit, selected, onPick }: { locale: Locale; type: string; limit?: number; selected: string[]; onPick: (m: ShopProduct) => void }) {
  const [items, setItems] = useState<ShopProduct[] | null>(null);
  const [page, setPage] = useState(0);
  const [end, setEnd] = useState(false);
  useEffect(() => {
    setItems(null); setPage(0);
    searchShops("", undefined, 0, type).then((r) => { setItems(r ?? []); setEnd((r ?? []).length < 48); });
  }, [type]);
  const more = () => searchShops("", undefined, page + 1, type).then((r) => {
    if (!r) return;
    setItems((old) => [...(old ?? []), ...r]); setPage(page + 1); setEnd(r.length < 48);
  });
  const list = items && limit ? items.slice(0, limit) : items;
  return (
    <>
      <ul aria-busy={!items} className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {!list ? [0, 1, 2, 3].map((i) => <li key={i} className="aspect-[3/4] animate-pulse rounded-[var(--radius-card)] bg-sand" />)
          : list.map((m) => {
            const on = selected.includes(m.id);
            return <li key={m.id}><ProductCard p={m} locale={locale} hidePrice selected={on} onOpen={() => onPick(m)} action={on ? `✓ ${T.inList[locale]}` : `+ ${T.add[locale]}`} /></li>;
          })}
      </ul>
      {!limit && items && !end && <div className="mt-5 text-center"><button type="button" onClick={more} className="btn btn-ghost">{T.more[locale]}</button></div>}
    </>
  );
}
