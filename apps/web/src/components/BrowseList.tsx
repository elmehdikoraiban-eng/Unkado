import { useEffect, useRef, useState } from "react";
import { addProductAction, browseAction, previewProductsAction, removeItemAction } from "@/lib/actions";
import { ModelPicker } from "@/components/ModelPicker";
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
  nModels: { fr: "{n} modèles choisis", en: "{n} models chosen", ar: "{n} طرازات مختارة" },
} as const;

type Link = DossierBrowse["links"][number];

/**
 * Onglet « Parcourir » de la créatrice (choix d'El Mehdi, 2026-11-23) : l'ancien écran « Ta liste est prête » du questionnaire,
 * mais sur sa liste. Cocher ajoute tout de suite, décocher enlève, « Voir les modèles » remplace l'idée par le vrai produit.
 */
export function BrowseList({ locale, code, items, onChange, onAddOwn }: { locale: Locale; code: string; items: { productId: string | null; name: { fr: string; en: string; ar: string }; imageUrl: string | null }[]; onChange: (delta: number) => void; onAddOwn: () => void }) {
  // Pas de rechargement de page pendant qu'elle parcourt : on garde ici les modèles choisis (nom + photo) et l'écart de nombre d'articles.
  const [known, setKnown] = useState(() => items.filter((i) => i.productId).map((i) => ({ productId: i.productId, name: i.name, imageUrl: i.imageUrl })));
  const start = useRef<number | null>(null);
  const [products, setProducts] = useState<PreviewProduct[] | null>(null);
  const [links, setLinks] = useState<Link[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [picking, setPicking] = useState<PreviewProduct | null>(null);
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
  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className="text-sm text-ink-soft">{T.help[locale]}</p>
        <button type="button" onClick={onAddOwn} className="anim-press inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 py-1.5 text-sm font-semibold text-pistache hover:border-pistache"><span className="text-lg leading-none">+</span>{T.own[locale]}</button>
      </div>
      {cats.length > 1 && (
        <nav className="sticky top-14 z-20 -mx-4 mt-3 flex gap-2 overflow-x-auto border-b border-line bg-canvas/95 px-4 py-2.5 backdrop-blur lg:top-16">
          {cats.map((c) => {
            const n = products.filter((p) => p.category === c.id && linksOf(p).length).length;
            return (
              <a key={c.id} href={`#parcourir-${c.id}`} onClick={(e) => { e.preventDefault(); document.getElementById(`parcourir-${c.id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }); }}
                className="anim-press shrink-0 rounded-full border border-line bg-surface px-3.5 py-1.5 text-sm font-semibold text-ink-soft hover:border-pistache">
                {c.emoji} {c.name[locale]}{n ? <span className="ms-1.5 rounded-full bg-pistache px-1.5 text-xs text-white">{n}</span> : null}
              </a>
            );
          })}
        </nav>
      )}
      {cats.map((c) => (
        <section key={c.id} id={`parcourir-${c.id}`} className="mt-5 scroll-mt-32">
          <h2 className="mb-1 text-xs font-bold uppercase tracking-wide text-muted">{c.name[locale]}</h2>
          <ul className="grid grid-cols-[minmax(0,1fr)] divide-y divide-line">
            {products.filter((p) => p.category === c.id).map((p) => {
              const mine = linksOf(p);
              const on = mine.length > 0;
              const models = mine.filter((l) => l.productId !== p.id);
              const chosen = models.map((l) => known.find((i) => i.productId === l.productId)).filter((x): x is (typeof known)[number] => !!x);
              const img = chosen[0]?.imageUrl ?? p.samples?.[0]?.image ?? p.image;
              const loading = busy === p.id;
              return (
                <li key={p.id} className={`py-3.5 transition-opacity ${loading ? "opacity-60" : ""}`}>
                  <div className="flex items-center gap-3">
                    <button type="button" disabled={loading} onClick={() => toggle(p)} className="flex min-w-0 flex-1 items-center gap-3 text-start">
                      <span className={`size-16 shrink-0 overflow-hidden rounded-xl border border-line bg-white transition-opacity ${on ? "" : "opacity-60"}`}>
                        {img ? <img src={img} alt="" loading="lazy" className="size-full object-contain" /> : <span className="flex size-full items-center justify-center text-2xl">{p.emoji}</span>}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold leading-snug">{shortName(p, locale)}</span>
                        {models.length > 0 && (
                          <span className="line-clamp-1 text-xs text-muted">{models.length > 1 ? fill(T.nModels[locale], { n: models.length }) : chosen[0]?.name[locale] ?? ""}</span>
                        )}
                        {(p.must || p.qty > 1) && (
                          <span className="mt-0.5 flex flex-wrap gap-x-3 text-sm">
                            {p.qty > 1 && <span className="text-muted">{fill(T.qty[locale], { n: p.qty })}</span>}
                            {p.must && <span className="font-medium text-sun">★ {T.must[locale]}</span>}
                          </span>
                        )}
                      </span>
                    </button>
                    <button type="button" role="checkbox" aria-checked={on} aria-label={shortName(p, locale)} disabled={loading} onClick={() => toggle(p)}
                      className={`flex size-7 shrink-0 items-center justify-center rounded-lg border-2 transition ${on ? "border-pistache bg-pistache text-white" : "border-line-strong bg-surface"}`}>
                      {loading ? <span className="size-3 animate-spin rounded-full border-2 border-current border-t-transparent" /> : on ? <Icon name="check" className="size-4" /> : null}
                    </button>
                  </div>
                  {!!p.models && (
                    <button type="button" onClick={() => setPicking(p)} className="ms-[4.75rem] mt-1 inline-flex items-center gap-1 text-sm font-semibold text-pistache hover:underline">
                      {models.length ? <><Icon name="refresh" className="size-3.5" />{T.change[locale]}</> : <>{fill(T.models[locale], { n: p.models })} {locale === "ar" ? "‹" : "›"}</>}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {picking && (
        <ModelPicker locale={locale} type={picking.id} title={shortName(picking, locale)} selected={linksOf(picking).map((l) => l.productId).filter((id) => id !== picking.id)} onClose={() => setPicking(null)}
          onPick={(m) => pickModel(picking, m)} />
      )}
      {toast && (
        <p role="status" className={`fixed inset-x-0 bottom-24 z-50 mx-auto w-fit rounded-full px-4 py-2.5 text-sm font-semibold text-white shadow-lg ${toast.ok ? "bg-ink" : "bg-danger"}`}>
          {toast.ok ? "✓ " : ""}{toast.text}
        </p>
      )}
    </div>
  );
}
