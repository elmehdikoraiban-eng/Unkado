"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { createDossierAction } from "@/app/dossier-actions";
import { AuthPanel } from "@/components/AccountForms";
import { CATEGORIES, type CategoryId } from "@/lib/catalog";
import { isParent, questionsFor, ROLES } from "@/lib/dossier";
import type { Locale } from "@/lib/i18n/locales";
import { fill } from "@/lib/i18n/messages";
import { v2 } from "@/lib/i18n/v2";
import { QUESTIONS, type QuestionId } from "@/lib/quiz";

const FEMALE: string[] = ["maman", "grand-mere", "tante", "soeur", "amie"];
const MALE: string[] = ["papa", "grand-pere", "oncle", "frere", "amie"];

type Step = { kind: "role" } | { kind: "mode" } | { kind: "baby" } | { kind: "topics" } | { kind: "question"; id: QuestionId } | { kind: "me" };

const choice = (selected: boolean) =>
  `flex w-full items-center gap-4 rounded-[var(--radius-control)] border-2 px-4 py-4 text-start transition ${
    selected ? "border-brand bg-brand-soft" : "border-line bg-surface hover:border-line-strong"
  }`;

export function NewDossier({ locale, user }: { locale: Locale; user: { name: string; role: string } | null }) {
  const t = v2(locale);
  const router = useRouter();
  const [index, setIndex] = useState(0);
  // Déjà connecté : on connaît son rôle, inutile de redemander « Qui es-tu ? ».
  const [role, setRole] = useState<string | null>(user?.role ?? null);
  const [gender, setGender] = useState<"f" | "m">("f");
  const [shared, setShared] = useState<boolean | null>(null);
  const [baby, setBaby] = useState("");
  const [babyUnknown, setBabyUnknown] = useState(false);
  const [topics, setTopics] = useState<CategoryId[]>([]);
  const [answers, setAnswers] = useState<Partial<Record<QuestionId, string>>>({});
  const [error, setError] = useState<string | null>(null);
  const [joined, setJoined] = useState(false);
  const [pending, start] = useTransition();

  const steps: Step[] = useMemo(
    () => [
      ...(user ? [] : [{ kind: "role" as const }]),
      { kind: "mode" },
      { kind: "baby" },
      { kind: "topics" },
      ...questionsFor(topics).map((id) => ({ kind: "question" as const, id })),
      { kind: "me" },
    ],
    [topics, user],
  );
  const step = steps[Math.min(index, steps.length - 1)];
  const parent = role ? isParent(role) : true;
  const progress = Math.round(((index + 1) / steps.length) * 100);
  const go = () => setIndex((i) => Math.min(i + 1, steps.length - 1));

  function submit() {
    setError(null);
    start(async () => {
      const res = await createDossierAction({
        lang: locale,
        role,
        shared,
        babyName: (babyUnknown ? "" : baby.trim()) || t.babyDefault,
        topics,
        answers,
      });
      if (res.ok) router.push(`/${locale}/d/${res.code}`);
      else setError(res.reason === "unavailable" ? t.errorDb : res.reason === "noname" ? t.authNeed : t.errorGeneric);
    });
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-8 sm:py-12">
      <div className="flex items-center justify-between text-sm text-muted">
        <button type="button" onClick={() => setIndex(Math.max(0, index - 1))} disabled={index === 0} className="rounded-full px-3 py-1.5 font-semibold hover:bg-sand disabled:invisible">
          <span aria-hidden="true" className="inline-block rtl:rotate-180">←</span> {t.back}
        </button>
        <span aria-live="polite">{fill(t.stepOf, { n: index + 1, total: steps.length })}</span>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-sand" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full bg-blush transition-all" style={{ width: `${progress}%` }} />
      </div>

      <div className="mt-8" key={step.kind === "question" ? step.id : step.kind}>
        {step.kind === "role" && (
          <fieldset>
            <legend className="text-2xl font-medium leading-snug tracking-tight sm:text-3xl">{t.whoTitle}</legend>
            <p className="mt-2 text-ink-soft">{t.whoHelp}</p>
            <div role="tablist" className="mt-6 inline-flex gap-1 rounded-full bg-sand p-1">
              {(["f", "m"] as const).map((g) => (
                <button key={g} type="button" role="tab" aria-selected={gender === g} onClick={() => setGender(g)} className={`rounded-full px-5 py-2 text-sm font-semibold transition ${gender === g ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink"}`}>
                  {g === "f" ? t.genderF : t.genderM}
                </button>
              ))}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              {ROLES.filter((r) => r.id === "autre" || (gender === "f" ? FEMALE : MALE).includes(r.id)).map((r) => (
                <button key={r.id} type="button" aria-pressed={role === r.id} className={choice(role === r.id)} onClick={() => { setRole(r.id); go(); }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/avatars/${r.id}-${r.id === "amie" && gender === "m" ? 2 : 1}.webp`} alt="" width={48} height={48} className="size-12 shrink-0 rounded-full" />
                  <span className="font-semibold">{r.label[locale]}</span>
                </button>
              ))}
            </div>
          </fieldset>
        )}

        {step.kind === "mode" && (
          <fieldset>
            <legend className="text-2xl font-medium leading-snug tracking-tight sm:text-3xl">{parent ? t.modeTitleParent : t.modeTitleRelative}</legend>
            <div className="mt-6 grid gap-3">
              <button type="button" aria-pressed={shared === false} className={choice(shared === false)} onClick={() => { setShared(false); go(); }}>
                <span aria-hidden="true" className="text-2xl">🔒</span>
                <span><span className="block font-semibold">{t.modePrivate}</span><span className="block text-sm text-muted">{parent ? t.modePrivateHint : t.modePrivateHintRelative}</span></span>
              </button>
              <button type="button" aria-pressed={shared === true} className={choice(shared === true)} onClick={() => { setShared(true); go(); }}>
                <span aria-hidden="true" className="text-2xl">👨‍👩‍👧</span>
                <span><span className="block font-semibold">{t.modeFamily}</span><span className="block text-sm text-muted">{parent ? t.modeFamilyHint : t.modeFamilyHintRelative}</span></span>
              </button>
            </div>
            <p className="mt-4 text-sm text-muted">{t.modeChange}</p>
          </fieldset>
        )}

        {step.kind === "baby" && (
          <form onSubmit={(e) => { e.preventDefault(); go(); }}>
            <label htmlFor="baby" className="block text-2xl font-medium leading-snug tracking-tight sm:text-3xl">{t.babyTitle}</label>
            <p className="mt-2 text-ink-soft">{t.babyHelp}</p>
            <input
              id="baby"
              maxLength={40}
              value={baby}
              disabled={babyUnknown}
              onChange={(e) => setBaby(e.target.value)}
              placeholder={t.babyPlaceholder}
              className="mt-6 block w-full rounded-[var(--radius-control)] border-2 border-line bg-surface px-4 py-3.5 text-lg disabled:opacity-50"
            />
            <label className="mt-4 flex items-center gap-3 text-ink-soft">
              <input type="checkbox" checked={babyUnknown} onChange={(e) => setBabyUnknown(e.target.checked)} className="size-5 accent-[var(--color-brand)]" />
              {t.babyUnknown}
            </label>
            <button type="submit" disabled={!babyUnknown && !baby.trim()} className="btn-pill btn-sage mt-8 w-full !text-white disabled:opacity-50">{t.next}</button>
          </form>
        )}

        {step.kind === "topics" && (
          <fieldset>
            <legend className="text-2xl font-medium leading-snug tracking-tight sm:text-3xl">{t.topicsTitle}</legend>
            <p className="mt-2 text-ink-soft">{t.topicsHelp}</p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {CATEGORIES.map((c) => {
                const on = topics.includes(c.id);
                return (
                  <button key={c.id} type="button" aria-pressed={on} className={choice(on)} onClick={() => setTopics(on ? topics.filter((x) => x !== c.id) : [...topics, c.id])}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/illus/${c.id}.webp`} alt="" width={44} height={44} className="size-11 shrink-0" />
                    <span className="font-semibold">{c.name[locale]}</span>
                  </button>
                );
              })}
            </div>
            <button type="button" disabled={topics.length === 0} onClick={go} className="btn-pill btn-sage mt-8 w-full !text-white disabled:opacity-50">{t.next}</button>
          </fieldset>
        )}

        {step.kind === "question" && (() => {
          const q = QUESTIONS.find((x) => x.id === step.id)!;
          return (
            <fieldset>
              <legend className="text-2xl font-medium leading-snug tracking-tight sm:text-3xl">{q.title[locale]}</legend>
              {q.help && <p className="mt-2 text-ink-soft">{q.help[locale]}</p>}
              <div className="mt-6 grid gap-3">
                {q.options.map((o) => (
                  <button key={o.value} type="button" aria-pressed={answers[q.id] === o.value} className={choice(answers[q.id] === o.value)} onClick={() => { setAnswers({ ...answers, [q.id]: o.value }); go(); }}>
                    <span aria-hidden="true" className="text-2xl">{o.emoji}</span>
                    <span><span className="block font-semibold">{o.label[locale]}</span>{o.hint && <span className="block text-sm text-muted">{o.hint[locale]}</span>}</span>
                  </button>
                ))}
              </div>
            </fieldset>
          );
        })()}

        {step.kind === "me" && (
          <div>
            {user || joined ? (
              <form onSubmit={(e) => { e.preventDefault(); submit(); }}>
                {user && <p className="text-2xl font-medium leading-snug tracking-tight sm:text-3xl">{fill(t.meAlready, { name: user.name })}</p>}
                <button type="submit" disabled={pending} className="btn-pill btn-sage mt-8 w-full !text-white disabled:opacity-50">
                  {pending ? t.creating : t.create}
                </button>
              </form>
            ) : (
              <>
                <h2 className="text-2xl font-medium leading-snug tracking-tight sm:text-3xl">{t.meTitle}</h2>
                <p className="mt-2 text-ink-soft">{t.meHelp}</p>
                <div className="mt-6">
                  {pending ? <p className="py-8 text-center font-semibold text-ink-soft">{t.creating}</p> : <AuthPanel locale={locale} role={role} onDone={() => { setJoined(true); submit(); }} />}
                </div>
              </>
            )}
            {error && <p role="alert" className="mt-3 text-sm font-semibold text-[#a63d2f]">{error}</p>}
          </div>
        )}
      </div>
    </div>
  );
}
