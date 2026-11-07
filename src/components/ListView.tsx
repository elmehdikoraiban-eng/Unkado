"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { SharePanel } from "@/components/SharePanel";
import { CATEGORIES, getItem, PRIORITY_LABEL, SHOP_LABEL, TIER_LABEL, TIERS, type Priority, type Tier } from "@/lib/catalog";
import { buildList, lineTotal, type ListLine } from "@/lib/engine";
import { formatMad, type Locale } from "@/lib/i18n/locales";
import { fill, messages } from "@/lib/i18n/messages";
import { decodeAnswers, type Answers } from "@/lib/quiz";
import { ANSWERS_KEY, readStore, writeStore } from "@/lib/storage";

type Choice = "keep" | "skip";

const BADGE: Record<Priority, string> = {
  must: "bg-brand-soft text-brand",
  useful: "bg-sage-soft text-sage",
  bonus: "bg-lilac-soft text-lilac",
};

export function ListView({ locale }: { locale: Locale }) {
  const t = messages(locale);
  const search = useSearchParams();
  const [code, setCode] = useState<string | null>(search?.get("r") ?? null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!code) setCode(readStore(ANSWERS_KEY));
    setReady(true);
  }, [code]);

  const answers = useMemo(() => decodeAnswers(code), [code]);

  if (!ready) return <div className="mx-auto max-w-3xl px-4 py-16 text-muted">…</div>;
  if (!answers || !code) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-3xl font-medium tracking-tight">{t.listTitle}</h1>
        <p className="mt-4 text-ink-soft">{t.listEmpty}</p>
        <Link href={`/${locale}/quiz`} className="mt-6 inline-block rounded-full bg-pistache px-6 py-3 font-bold text-[#2f3523] hover:brightness-95">
          {t.listEmptyCta}
        </Link>
      </div>
    );
  }
  return <List locale={locale} answers={answers} code={code} />;
}

function List({ locale, answers, code }: { locale: Locale; answers: Answers; code: string }) {
  const t = messages(locale);
  const storeKey = `mamanona:list:${code}`;
  const [tier, setTier] = useState<Tier>(answers.budget);
  const [choices, setChoices] = useState<Record<string, Choice>>({});

  useEffect(() => {
    writeStore(ANSWERS_KEY, code);
    const saved = readStore(storeKey);
    if (!saved) return;
    try {
      const parsed = JSON.parse(saved) as { tier?: Tier; choices?: Record<string, Choice> };
      if (parsed.tier && TIERS.includes(parsed.tier)) setTier(parsed.tier);
      if (parsed.choices) setChoices(parsed.choices);
    } catch {
      /* données illisibles : on repart de la liste générée */
    }
  }, [code, storeKey]);

  function save(nextTier: Tier, nextChoices: Record<string, Choice>) {
    writeStore(storeKey, JSON.stringify({ tier: nextTier, choices: nextChoices }));
  }

  const list = useMemo(() => buildList(answers, tier), [answers, tier]);
  const isKept = (l: ListLine) => (choices[l.id] ?? (l.maybeOwned ? "skip" : "keep")) === "keep";
  const kept = list.lines.filter(isKept);
  const totalAll = kept.reduce((s, l) => s + lineTotal(l), 0);
  const totalMust = kept.filter((l) => l.priority === "must").reduce((s, l) => s + lineTotal(l), 0);

  function toggle(l: ListLine) {
    const next = { ...choices, [l.id]: (isKept(l) ? "skip" : "keep") as Choice };
    setChoices(next);
    save(tier, next);
  }
  function changeTier(next: Tier) {
    setTier(next);
    save(next, choices);
  }

  const regular = list.lines.filter((l) => !l.maybeOwned);
  const owned = list.lines.filter((l) => l.maybeOwned);

  return (
    <div className="mx-auto max-w-3xl px-4 pb-40 pt-8">
      <h1 className="text-3xl font-medium tracking-tight sm:text-4xl">{t.listTitle}</h1>
      <p className="mt-3 text-ink-soft">{t.listIntro}</p>

      <div className="no-print mt-6" role="group" aria-label={t.budgetLevel}>
        <p className="mb-2 text-sm font-semibold text-muted">{t.budgetLevel}</p>
        <div className="inline-flex rounded-full border border-line bg-sand p-1">
          {TIERS.map((x) => (
            <button
              key={x}
              type="button"
              aria-pressed={x === tier}
              onClick={() => changeTier(x)}
              className={`rounded-full px-4 py-2 text-sm font-bold ${x === tier ? "bg-surface text-brand shadow-sm" : "text-ink-soft"}`}
            >
              {TIER_LABEL[x][locale]}
            </button>
          ))}
        </div>
      </div>

      {CATEGORIES.map((c) => {
        const lines = regular.filter((l) => l.category === c.id);
        if (lines.length === 0) return null;
        return (
          <section key={c.id} className="mt-10" aria-labelledby={`cat-${c.id}`}>
            <h2 id={`cat-${c.id}`} className="text-xl font-medium tracking-tight">
              <span aria-hidden="true">{c.emoji}</span> {c.name[locale]}
            </h2>
            <p className="mt-1 text-sm text-muted">{c.intro[locale]}</p>
            <ul className="mt-4 grid gap-3">
              {lines.map((l) => (
                <ItemCard key={l.id} line={l} locale={locale} tier={tier} kept={isKept(l)} onToggle={() => toggle(l)} />
              ))}
            </ul>
          </section>
        );
      })}

      {owned.length > 0 && (
        <section className="mt-12 rounded-[var(--radius-card)] bg-sand p-5" aria-labelledby="owned">
          <h2 id="owned" className="text-xl font-medium tracking-tight">♻️ {t.maybeOwnedTitle}</h2>
          <p className="mt-1 text-sm text-ink-soft">{t.maybeOwnedText}</p>
          <ul className="mt-4 grid gap-3">
            {owned.map((l) => (
              <ItemCard key={l.id} line={l} locale={locale} tier={tier} kept={isKept(l)} onToggle={() => toggle(l)} ownedSection />
            ))}
          </ul>
        </section>
      )}

      <SharePanel locale={locale} tier={tier} lines={kept} />

      <div className="no-print mt-8 flex flex-wrap gap-3 text-sm">
        <Link href={`/${locale}/quiz`} className="rounded-full border border-line-strong px-4 py-2 font-semibold hover:border-brand">{t.redoQuiz}</Link>
        <button type="button" onClick={() => window.print()} className="rounded-full border border-line-strong px-4 py-2 font-semibold hover:border-brand">{t.print}</button>
      </div>
      <p className="mt-6 text-xs text-muted">{t.disclaimer}</p>

      <div className="no-print fixed inset-x-0 bottom-0 z-20 border-t border-line bg-canvas/95 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-3">
          <div>
            <p className="text-xs text-muted">{t.totalLabel} · {fill(t.itemsCount, { n: kept.length })}</p>
            <p className="text-2xl font-medium tracking-tight text-brand" aria-live="polite">{formatMad(totalAll, locale)}</p>
          </div>
          <p className="text-end text-sm text-ink-soft">
            {t.mustLabel}
            <br />
            <strong className="text-ink">{formatMad(totalMust, locale)}</strong>
          </p>
        </div>
      </div>
    </div>
  );
}

function ItemCard({
  line, locale, tier, kept, onToggle, ownedSection = false,
}: { line: ListLine; locale: Locale; tier: Tier; kept: boolean; onToggle: () => void; ownedSection?: boolean }) {
  const t = messages(locale);
  const item = getItem(line.id)!;
  const example = item.examples?.[TIERS.indexOf(tier)];
  const amount = lineTotal(line);
  return (
    <li className={`rounded-[var(--radius-card)] border border-line bg-surface p-4 transition ${kept ? "" : "opacity-55"}`}>
      <div className="flex items-start gap-3">
        <span aria-hidden="true" className="mt-0.5 text-2xl">{item.emoji}</span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className={`font-bold ${kept ? "" : "line-through"}`}>{item.name[locale]}</h3>
            <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${BADGE[line.priority]}`}>{PRIORITY_LABEL[line.priority][locale]}</span>
            {line.secondhand && <span className="rounded-full bg-sun-soft px-2 py-0.5 text-xs font-bold text-sun">{t.secondhand}</span>}
          </div>
          <p className="mt-1 text-sm text-ink-soft">{item.why[locale]}</p>
          <dl className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
            {example && (<div><dt className="inline">{t.examples} : </dt><dd className="inline">{example}</dd></div>)}
            {item.where.length > 0 && (<div><dt className="inline">{t.where} : </dt><dd className="inline">{item.where.map((s) => SHOP_LABEL[s][locale]).join(", ")}</dd></div>)}
          </dl>
        </div>
        <div className="shrink-0 text-end">
          <p className="font-medium tracking-tight">{amount > 0 ? formatMad(amount, locale) : t.free}</p>
          {line.qty > 1 && <p className="text-xs text-muted" dir="ltr">{line.qty} × {formatMad(line.unitPrice, locale)}</p>}
        </div>
      </div>
      <div className="no-print mt-3 flex justify-end">
        <button
          type="button"
          onClick={onToggle}
          aria-pressed={!kept}
          className="rounded-full border border-line-strong px-3 py-1.5 text-xs font-bold text-ink-soft hover:border-brand hover:text-brand"
        >
          {ownedSection ? (kept ? t.owned : t.addBack) : kept ? t.owned : t.restore}
        </button>
      </div>
    </li>
  );
}
