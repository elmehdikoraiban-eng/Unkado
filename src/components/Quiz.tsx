"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Locale } from "@/lib/i18n/locales";
import { fill, messages } from "@/lib/i18n/messages";
import { encodeAnswers, QUESTIONS, type Answers } from "@/lib/quiz";
import { ANSWERS_KEY, writeStore } from "@/lib/storage";

type Draft = Partial<Record<keyof Answers, string | string[]>>;

export function Quiz({ locale }: { locale: Locale }) {
  const t = messages(locale);
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<Draft>({ prefs: [] });
  const q = QUESTIONS[step];
  const last = step === QUESTIONS.length - 1;
  const value = draft[q.id];

  function finish(final: Draft) {
    const code = encodeAnswers(final as unknown as Answers);
    writeStore(ANSWERS_KEY, code);
    router.push(`/${locale}/ma-liste?r=${code}`);
  }

  function choose(v: string) {
    if (q.multiple) {
      const current = (value as string[] | undefined) ?? [];
      setDraft({ ...draft, [q.id]: current.includes(v) ? current.filter((x) => x !== v) : [...current, v] });
      return;
    }
    const next = { ...draft, [q.id]: v };
    setDraft(next);
    if (last) finish(next);
    else setStep(step + 1);
  }

  const progress = Math.round(((step + 1) / QUESTIONS.length) * 100);

  return (
    <div className="mx-auto max-w-xl px-4 py-8 sm:py-12">
      <div className="flex items-center justify-between text-sm text-muted">
        <button
          type="button"
          onClick={() => setStep(Math.max(0, step - 1))}
          disabled={step === 0}
          className="rounded-full px-3 py-1.5 font-semibold hover:bg-sand disabled:invisible"
        >
          <span aria-hidden="true" className="inline-block rtl:rotate-180">←</span> {t.back}
        </button>
        <span aria-live="polite">{fill(t.questionOf, { n: step + 1, total: QUESTIONS.length })}</span>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-sand" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full bg-blush transition-all" style={{ width: `${progress}%` }} />
      </div>

      <fieldset className="mt-8" key={q.id}>
        <legend className="text-2xl font-medium tracking-tight leading-snug sm:text-3xl">{q.title[locale]}</legend>
        {q.help && <p className="mt-2 text-ink-soft">{q.help[locale]}</p>}
        <div className="mt-6 grid gap-3">
          {q.options.map((o) => {
            const selected = q.multiple ? ((value as string[] | undefined) ?? []).includes(o.value) : value === o.value;
            return (
              <button
                key={o.value}
                type="button"
                aria-pressed={selected}
                onClick={() => choose(o.value)}
                className={`flex items-center gap-4 rounded-[var(--radius-control)] border-2 px-4 py-4 text-start transition ${
                  selected ? "border-brand bg-brand-soft" : "border-line bg-surface hover:border-line-strong"
                }`}
              >
                <span aria-hidden="true" className="text-2xl">{o.emoji}</span>
                <span>
                  <span className="block font-semibold">{o.label[locale]}</span>
                  {o.hint && <span className="block text-sm text-muted">{o.hint[locale]}</span>}
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>

      {q.multiple && (
        <button
          type="button"
          onClick={() => (last ? finish(draft) : setStep(step + 1))}
          className="mt-8 w-full rounded-full bg-pistache px-6 py-3.5 font-bold text-[#2f3523] hover:brightness-95"
        >
          {last ? t.seeList : t.next}
        </button>
      )}
    </div>
  );
}
