import type React from "react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { formatMad, type Locale } from "@mamanona/shared";

/** Données simples (sans fonctions) préparées par la page Astro pour chaque occasion. */
export type IdeaItem = { id: string; name: string; emoji: string; image: string | null; price: number; cat: string; must: boolean };
export type IdeaOccasion = { id: string; name: string; icon: string; items: IdeaItem[] };
type Cat = { id: string; name: string };

type Budget = "all" | "low" | "mid" | "high";
type Sort = "must" | "asc" | "desc";

const BUDGETS: Record<Budget, (p: number) => boolean> = { all: () => true, low: (p) => p < 300, mid: (p) => p >= 300 && p <= 700, high: (p) => p > 700 };

const T = {
  title: { fr: "Idées de cadeaux", en: "Gift ideas", ar: "أفكار ديال الهدايا" },
  budget: { fr: "Budget", en: "Budget", ar: "الميزانية" },
  budgets: {
    all: { fr: "Tous", en: "All", ar: "الكل" },
    low: { fr: "Moins de 300 DH", en: "Under 300 DH", ar: "أقل من 300 درهم" },
    mid: { fr: "300 à 700 DH", en: "300 to 700 DH", ar: "من 300 حتى 700 درهم" },
    high: { fr: "Plus de 700 DH", en: "Over 700 DH", ar: "أكثر من 700 درهم" },
  },
  theme: { fr: "Thème", en: "Theme", ar: "الموضوع" },
  allThemes: { fr: "Tous les thèmes", en: "All themes", ar: "كل المواضيع" },
  sort: { fr: "Trier", en: "Sort", ar: "رتبي" },
  sorts: {
    must: { fr: "Essentiels d’abord", en: "Essentials first", ar: "الضروري هو الأول" },
    asc: { fr: "Prix croissant", en: "Price: low to high", ar: "الثمن من الرخيص" },
    desc: { fr: "Prix décroissant", en: "Price: high to low", ar: "الثمن من الغالي" },
  },
  must: { fr: "Essentiel", en: "Essential", ar: "ضروري" },
  ideas: { fr: "idées", en: "ideas", ar: "أفكار" },
  idea: { fr: "idée", en: "idea", ar: "فكرة" },
  from: { fr: "à partir de", en: "from", ar: "ابتداءً من" },
  none: { fr: "Aucune idée dans ce budget. Essaie un autre budget ou un autre thème.", en: "No idea in this budget. Try another budget or theme.", ar: "ما كاين حتى فكرة فهاد الميزانية. جربي ميزانية ولا موضوع آخر." },
  reset: { fr: "Tout afficher", en: "Show all", ar: "بيني كلشي" },
  withThis: { fr: "Créer ma liste avec ce cadeau", en: "Start my list with this gift", ar: "ديري الليستة بهاد الهدية" },
  start: { fr: "Créer ma liste", en: "Create my list", ar: "ديري الليستة ديالك" },
  approx: { fr: "Prix indicatifs au Maroc, en dirhams.", en: "Indicative prices in Morocco, in dirhams.", ar: "أثمنة تقريبية فالمغرب، بالدرهم." },
} as const;

/** Nombre qui monte ou descend doucement jusqu'à sa nouvelle valeur. */
export function useTween(value: number, ms = 380) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const step = (t: number) => {
      const k = Math.min(1, (t - start) / ms);
      const v = Math.round(a + (value - a) * (1 - (1 - k) ** 3));
      setShown(v);
      from.current = v;
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, ms]);
  return shown;
}

/** Rangée de pastilles avec un fond qui glisse sous celle qui est choisie. */
export function Pills<V extends string>({ value, options, onChange, label, big = false }: { value: V; options: { id: V; label: string; icon?: string }[]; onChange: (v: V) => void; label: string; big?: boolean }) {
  const row = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState<{ left: number; width: number } | null>(null);
  useLayoutEffect(() => {
    const measure = () => {
      const el = row.current?.querySelector<HTMLElement>(`[data-id="${value}"]`);
      if (el) setPill({ left: el.offsetLeft, width: el.offsetWidth });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [value, options.length]);
  useEffect(() => {
    row.current?.querySelector<HTMLElement>(`[data-id="${value}"]`)?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  }, [value]);
  return (
    <div role="radiogroup" aria-label={label} ref={row} className="relative -mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {pill && (
        <span
          aria-hidden="true"
          className={`absolute top-0 rounded-full transition-[left,width] duration-300 ease-[var(--ease-out)] ${big ? "h-12 bg-ink" : "h-9 bg-blush-soft"}`}
          style={{ left: pill.left, width: pill.width }}
        />
      )}
      {options.map((o) => {
        const on = o.id === value;
        return (
          <button
            key={o.id}
            data-id={o.id}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.id)}
            className={`anim-press relative z-10 flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full font-semibold transition-colors ${big ? "h-12 ps-2 pe-4 text-[0.95rem]" : "h-9 px-3.5 text-sm"} ${
              on ? (big ? "text-white" : "text-blush") : big ? "bg-surface text-ink hover:bg-sand" : "text-ink-soft hover:bg-sand"
            }`}
          >
            {o.icon && <img src={o.icon} alt="" width={32} height={32} className={`size-8 transition-transform duration-300 ${on ? "scale-110" : ""}`} />}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function GiftIdeas({ lang, occasions, cats, initial }: { lang: Locale; occasions: IdeaOccasion[]; cats: Cat[]; initial: string }) {
  const [occId, setOccId] = useState(initial);
  const [budget, setBudget] = useState<Budget>("all");
  const [cat, setCat] = useState("all");
  const [sort, setSort] = useState<Sort>("must");
  const occ = occasions.find((o) => o.id === occId) ?? occasions[0]!;

  function pickOccasion(id: string) {
    if (id === occId) return;
    setOccId(id);
    setCat("all");
    const o = occasions.find((x) => x.id === id)!;
    // Une adresse par occasion : on peut partager le lien, et Google a une page par occasion.
    history.replaceState(null, "", `/${lang}/idees-cadeaux/${id}`);
    document.title = document.title.replace(/·[^|–-]*/, `· ${o.name} `);
  }

  const occCats = useMemo(() => cats.filter((c) => occ.items.some((i) => i.cat === c.id)), [cats, occ]);
  const items = useMemo(() => {
    const list = occ.items.filter((i) => BUDGETS[budget](i.price) && (cat === "all" || i.cat === cat));
    return [...list].sort((a, b) => (sort === "asc" ? a.price - b.price : sort === "desc" ? b.price - a.price : Number(b.must) - Number(a.must) || a.price - b.price));
  }, [occ, budget, cat, sort]);
  const count = useTween(items.length);
  const minPrice = items.length ? Math.min(...items.map((i) => i.price)) : 0;
  const animKey = `${occId}|${budget}|${cat}|${sort}`;
  const select = "h-9 rounded-full border border-line bg-surface ps-3.5 pe-8 text-sm font-semibold text-ink-soft hover:border-line-strong";

  return (
    <div className="pb-6">
      {/* Pas de grand titre à l'écran (choix d'El Mehdi) : il reste pour Google et les lecteurs d'écran. */}
      <h1 className="sr-only">{T.title[lang]} · {occ.name}</h1>

      <div className="mt-2">
        <Pills big label={T.title[lang]} value={occId} onChange={pickOccasion} options={occasions.map((o) => ({ id: o.id, label: o.name, icon: o.icon }))} />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3">
        <div className="min-w-0 max-w-full">
          <Pills label={T.budget[lang]} value={budget} onChange={setBudget} options={(Object.keys(BUDGETS) as Budget[]).map((b) => ({ id: b, label: T.budgets[b][lang] }))} />
        </div>
        <div className="flex items-center gap-2 sm:ms-auto">
          {occCats.length > 1 && (
            <label className="relative">
              <span className="sr-only">{T.theme[lang]}</span>
              <select value={cat} onChange={(e) => setCat(e.target.value)} className={`${select} appearance-none`}>
                <option value="all">{T.allThemes[lang]}</option>
                {occCats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <span aria-hidden="true" className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-xs text-muted">▾</span>
            </label>
          )}
          <label className="relative">
            <span className="sr-only">{T.sort[lang]}</span>
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className={`${select} appearance-none`}>
              {(Object.keys(T.sorts) as Sort[]).map((s) => <option key={s} value={s}>{T.sorts[s][lang]}</option>)}
            </select>
            <span aria-hidden="true" className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-xs text-muted">▾</span>
          </label>
        </div>
      </div>

      <p className="mt-5 text-sm font-semibold text-muted" aria-live="polite">
        <span className="tabular-nums text-ink">{count}</span> {items.length === 1 ? T.idea[lang] : T.ideas[lang]}
        {items.length > 0 && <> · {T.from[lang]} <span className="tabular-nums text-ink">{formatMad(minPrice, lang)}</span></>}
      </p>

      {items.length === 0 ? (
        <div key={animKey} className="anim-rise mt-4 rounded-[var(--radius-card)] border border-dashed border-line-strong bg-surface p-8 text-center">
          <p className="text-ink-soft">{T.none[lang]}</p>
          <button type="button" onClick={() => { setBudget("all"); setCat("all"); }} className="btn btn-secondary btn-sm mt-4">{T.reset[lang]}</button>
        </div>
      ) : (
        <ul key={animKey} className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((i, n) => (
            <li key={i.id} className="anim-rise" style={{ "--i": Math.min(n, 12) } as React.CSSProperties}>
              <a
                href={`/${lang}/quiz?occasion=${occ.id}&sujet=${i.cat}`}
                className="group flex h-full flex-col overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface transition duration-300 ease-[var(--ease-out)] hover:-translate-y-1 hover:border-line-strong hover:shadow-[0_12px_28px_-12px_rgb(31_36_48/0.25)]"
              >
                <span className="relative flex aspect-square items-center justify-center overflow-hidden bg-sand">
                  {i.image ? (
                    <img src={i.image} alt="" loading="lazy" className="size-full object-cover transition-transform duration-500 ease-[var(--ease-out)] group-hover:scale-105" />
                  ) : (
                    <span aria-hidden="true" className="text-6xl transition-transform duration-500 group-hover:scale-110">{i.emoji}</span>
                  )}
                  {i.must && <span className="absolute start-2 top-2 rounded-full bg-surface/95 px-2 py-0.5 text-xs font-semibold text-brand shadow-sm">★ {T.must[lang]}</span>}
                  <span className="absolute bottom-2 end-2 rounded-full bg-ink/85 px-2.5 py-1 text-sm font-semibold tabular-nums text-white backdrop-blur">{formatMad(i.price, lang)}</span>
                </span>
                <span className="flex flex-1 flex-col p-3">
                  <span className="font-semibold leading-snug">{i.name}</span>
                  <span className="mt-0.5 text-xs text-muted">{cats.find((c) => c.id === i.cat)?.name}</span>
                  <span className="mt-auto flex items-end justify-between gap-2 pt-3 text-sm font-semibold text-blush opacity-80 transition group-hover:opacity-100"><span>{T.withThis[lang]}</span><span aria-hidden="true" className="shrink-0 transition-transform group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1">→</span></span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-xs text-muted">{T.approx[lang]}</p>

      {/* Bandeau qui suit le défilement : le résumé et le bouton pour se lancer. */}
      <div className="sticky bottom-0 z-20 -mx-4 mt-6 border-t border-line bg-canvas/90 px-4 py-3 backdrop-blur">
        <div className="flex items-center gap-3">
          <img src={occ.icon} alt="" width={36} height={36} className="size-9 shrink-0" />
          <p className="min-w-0 flex-1 truncate text-sm text-ink-soft">
            <span className="font-semibold text-ink">{occ.name}</span> · <span className="tabular-nums">{count}</span> {items.length === 1 ? T.idea[lang] : T.ideas[lang]}
            {items.length > 0 && <span className="hidden sm:inline"> · {T.from[lang]} {formatMad(minPrice, lang)}</span>}
          </p>
          <a href={`/${lang}/quiz?occasion=${occ.id}`} className="btn btn-primary btn-sm shrink-0">{T.start[lang]}</a>
        </div>
      </div>
    </div>
  );
}
