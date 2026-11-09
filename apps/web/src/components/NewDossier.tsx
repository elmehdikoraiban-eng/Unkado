
import { Skel } from "@/components/Skel";
import { useRouter } from "@/lib/router";
import { useEffect, useMemo, useState, useTransition } from "react";
import { createDossierAction, previewProductsAction } from "@/lib/actions";
import { AuthPanel } from "@/components/AccountForms";
import { CATEGORIES, type CategoryId } from "@mamanona/shared";
import { FEMALE_ROLES, genderOf, isBirthdayOnly, MALE_ROLES, questionsFor, ROLES } from "@mamanona/shared";
import { formatMad, type Locale } from "@mamanona/shared";
import type { PreviewProduct } from "@mamanona/shared";
import { fill } from "@/lib/i18n/messages";
import { v2 } from "@/lib/i18n/v2";
import { QUESTIONS, type QuestionId } from "@mamanona/shared";
import { NEW_LIST_KEY } from "@/lib/confetti";
import { OCCASIONS, occasion as findOccasion, type OccasionId } from "@/lib/occasions";
import { BABY_CATEGORIES } from "@mamanona/shared";

const FEMALE = FEMALE_ROLES;
const MALE = MALE_ROLES;

type Step = { kind: "occasion" } | { kind: "role" } | { kind: "mode" } | { kind: "baby" } | { kind: "topics" } | { kind: "question"; id: QuestionId } | { kind: "products" } | { kind: "me" };

const choice = (selected: boolean) =>
  `anim-press flex w-full items-center gap-2.5 rounded-[var(--radius-control)] border-2 px-3 py-2.5 text-start sm:gap-3 sm:px-3.5 ${
    selected ? "anim-pop border-brand bg-brand-soft" : "border-transparent bg-surface hover:border-line-strong"
  }`;

export function NewDossier({ locale, user, topic, occasion: occasionProp, loading = false }: { locale: Locale; user: { name: string; role: string } | null; topic?: CategoryId; occasion?: OccasionId; loading?: boolean }) {
  const t = v2(locale);
  const router = useRouter();
  const [index, setIndex] = useState(0);
  // Aperçu « plateforme générale » : on choisit d'abord l'occasion (bébé, mariage, crémaillère…).
  const [occ, setOcc] = useState<OccasionId | null>(occasionProp ?? (topic ? "naissance" : null));
  const occInfo = findOccasion(occ);
  const baby = occ === null || occ === "naissance";
  const topicChoices = baby ? BABY_CATEGORIES : CATEGORIES.filter((c) => occInfo?.topics?.includes(c.id));
  // Le rôle change d'une liste à l'autre (maman ici, tante ailleurs) : on le demande à chaque liste.
  // Connecté : le genre vient du compte, on ne montre que les rôles qui vont avec.
  const [role, setRole] = useState<string | null>(null);
  const [gender, setGender] = useState<"f" | "m">(user ? genderOf(user.role) : "f");
  // Comment la famille participe : un article chacun, ou une cagnotte. La liste est créée partagée,
  // mais personne ne peut l'ouvrir sans le lien et le code tant que la maman n'invite personne.
  const [mode, setMode] = useState<"items" | "pot" | null>(null);
  const [babyName, setBaby] = useState("");
  const [babyUnknown, setBabyUnknown] = useState(false);
  // Venu d'un sujet de l'accueil : il est déjà choisi, et l'étape des sujets est sautée.
  const [topics, setTopics] = useState<CategoryId[]>(topic ? [topic] : []);
  const [answers, setAnswers] = useState<Partial<Record<QuestionId, string>>>({});
  const [error, setError] = useState<string | null>(null);
  const [joined, setJoined] = useState(false);
  const [pending, start] = useTransition();
  const [products, setProducts] = useState<PreviewProduct[] | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [loadingProducts, setLoadingProducts] = useState(false);

  const steps: Step[] = useMemo(
    () => [
      ...(occasionProp || topic ? [] : [{ kind: "occasion" as const }]),
      ...(baby ? [{ kind: "role" as const }] : []),
      { kind: "mode" as const },
      { kind: "baby" },
      // Venu d'un sujet de l'accueil : il est déjà choisi, on ne repose pas la question.
      ...(topic ? [] : [{ kind: "topics" as const }]),
      ...(baby ? questionsFor(topics) : []).map((id) => ({ kind: "question" as const, id })),
      { kind: "products" as const },
      // Déjà connecté : on crée la liste directement depuis le choix des produits.
      ...(user ? [] : [{ kind: "me" as const }]),
    ],
    [topics, topic, user, baby, occasionProp],
  );
  const step = steps[Math.min(index, steps.length - 1)];
  // La barre commence en vert, puis prend la couleur du bébé : rose (fille), bleu ciel (garçon), les deux (jumeaux mixtes).
  const PINK = "#f59ab5", BLUE = "#5fb0ea";
  const barColor = ({ girl: PINK, girls: PINK, boy: BLUE, boys: BLUE, mixed: `linear-gradient(90deg, ${PINK}, ${BLUE})` } as Record<string, string>)[answers.sex ?? ""] ?? "var(--color-brand)";
  const progress = Math.round(((index + 1) / steps.length) * 100);
  const go = () => setIndex((i) => Math.min(i + 1, steps.length - 1));
  const productsKey = JSON.stringify([topics, answers]);
  // À chaque étape, on remonte en haut : sinon la nouvelle question s'ouvre à moitié cachée sous la barre.
  useEffect(() => { window.scrollTo({ top: 0 }); }, [index]);
  useEffect(() => {
    if (step.kind !== "products") return;
    let alive = true;
    setLoadingProducts(true);
    previewProductsAction({ topics, answers })
      .then((r) => {
        if (!alive) return;
        if (r.ok) {
          setProducts(r.products);
          // Les indispensables sont cochés d'avance, le reste au choix.
          setPicked(new Set(r.products.filter((p) => p.must).map((p) => p.id)));
        } else setError(t.errorDb);
      })
      .catch(() => alive && setError(t.errorGeneric))
      .finally(() => alive && setLoadingProducts(false));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step.kind, productsKey]);

  function submit() {
    setError(null);
    start(async () => {
      const res = await createDossierAction({
        lang: locale,
        role,
        shared: true,
        mode: mode ?? "items",
        babyName: (babyUnknown ? "" : babyName.trim()) || t.babyDefault,
        topics,
        answers,
        products: [...picked],
      });
      if (res.ok) {
        try { sessionStorage.setItem(NEW_LIST_KEY, res.code); } catch { /* stockage bloqué : pas de confettis */ }
        router.push(`/${locale}/d/${res.code}`);
      }
      else setError(res.reason === "unavailable" ? t.errorDb : res.reason === "noname" ? t.authNeed : t.errorGeneric);
    });
  }

  return (
    <div className="mx-auto flex max-w-xl flex-col justify-start px-4 pb-8 pt-2 sm:min-h-[calc(100dvh-3.5rem)] sm:justify-center sm:py-8 lg:min-h-[calc(100dvh-4rem)]">
      <div className="flex items-center justify-between text-sm text-muted">
        <button type="button" onClick={() => setIndex(Math.max(0, index - 1))} disabled={index === 0} className="rounded-[var(--radius-control)] px-3 py-1.5 font-semibold hover:bg-sand disabled:invisible">
          <span aria-hidden="true" className="inline-block rtl:rotate-180">←</span> {t.back}
        </button>
        <span aria-live="polite">{fill(t.stepOf, { n: index + 1, total: steps.length })}</span>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-sand" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full transition-all duration-500 ease-out" style={{ width: `${progress}%`, background: barColor }} />
      </div>

      <div className="anim-slide mt-8" key={step.kind === "question" ? step.id : step.kind}>
        {step.kind === "occasion" && (
          <fieldset>
            <legend className="text-2xl font-medium leading-snug tracking-tight sm:text-3xl">{{ fr: "Qu’est-ce qu’on fête ?", en: "What are we celebrating?", ar: "شنو كنحتافلو؟" }[locale]}</legend>
            <p className="mt-2 text-ink-soft">{{ fr: "On te propose les cadeaux qui vont avec l’occasion.", en: "We suggest gifts that fit the occasion.", ar: "كنقترحو عليك الهدايا اللي كتناسب المناسبة." }[locale]}</p>
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              {OCCASIONS.map((o) => (
                <button key={o.id} type="button" aria-pressed={occ === o.id} className={choice(occ === o.id)} onClick={() => { setOcc(o.id); setTopics([]); go(); }}>
                  <img src={o.icon} alt="" width={48} height={48} className="size-10 shrink-0 sm:size-12" />
                  <span className="min-w-0"><span className="block text-[0.875rem] font-semibold leading-tight sm:text-base">{o.name[locale]}</span><span className="block text-xs text-muted sm:text-sm">{o.hint[locale]}</span></span>
                </button>
              ))}
            </div>
          </fieldset>
        )}

        {step.kind === "role" && (
          <fieldset>
            <legend className="text-2xl font-medium leading-snug tracking-tight sm:text-3xl">{t.whoTitle}</legend>
            <p className="mt-2 text-ink-soft">{t.whoHelp}</p>
            {loading ? (
              <div className="mt-5 grid grid-cols-2 gap-2.5" aria-busy="true">
                {Array.from({ length: 6 }, (_, i) => <Skel key={i} className="h-12 sm:h-[4.25rem]" />)}
              </div>
            ) : (<>
            {!user && (
            // Boutons radio, comme à l'inscription : un cercle, un point dedans quand c'est choisi.
            <div role="radiogroup" aria-label={t.whoTitle} className="mt-5 flex flex-wrap gap-x-8 gap-y-2">
                {(["f", "m"] as const).map((g) => (
                  <label key={g} className="flex cursor-pointer items-center gap-2.5 py-1 text-[0.95rem] text-ink">
                    <input type="radio" name="quiz-gender" value={g} checked={gender === g} onChange={() => setGender(g)} className="peer sr-only" />
                    <span aria-hidden="true" className="flex size-5 items-center justify-center rounded-full border-2 border-line-strong transition peer-checked:border-brand peer-focus-visible:ring-2 peer-focus-visible:ring-brand/40 [&>span]:scale-0 peer-checked:[&>span]:scale-100">
                      <span className="size-2.5 rounded-full bg-brand transition-transform" />
                    </span>
                    {(g === "f" ? t.genderF : t.genderM).replace(/^\p{Extended_Pictographic}\s*/u, "")}
                  </label>
                ))}
              </div>
            )}
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              {ROLES.filter((r) => r.id === "autre" || (gender === "f" ? FEMALE : MALE).includes(r.id)).map((r) => (
                <button key={r.id} type="button" aria-pressed={role === r.id} className={`${choice(role === r.id)} max-sm:!gap-2 max-sm:!px-2.5`} onClick={() => { setRole(r.id); go(); }}>
                  <img src={`/avatars/${r.id}-${r.id === "amie" && gender === "m" ? 2 : 1}.webp`} alt="" width={48} height={48} className="size-8 shrink-0 rounded-full sm:size-11" />
                  <span className="min-w-0 text-[0.875rem] font-semibold leading-tight sm:text-base">{r.label[locale]}</span>
                </button>
              ))}
            </div>
            </>)}
          </fieldset>
        )}

        {step.kind === "mode" && (
          <fieldset>
            <legend className="text-2xl font-medium leading-snug tracking-tight sm:text-3xl">{t.modeTitle}</legend>
            <div className="mt-6 grid gap-3">
              <button type="button" aria-pressed={mode === "items"} className={choice(mode === "items")} onClick={() => { setMode("items"); go(); }}>
                <img src="/quiz/mode-items.webp" alt="" width={48} height={48} className="size-12 shrink-0" />
                <span><span className="block font-semibold">{t.modeItems}</span><span className="block text-sm text-muted">{t.modeItemsHint}</span></span>
              </button>
              <button type="button" aria-pressed={mode === "pot"} className={choice(mode === "pot")} onClick={() => { setMode("pot"); go(); }}>
                <img src="/quiz/mode-family.webp" alt="" width={48} height={48} className="size-12 shrink-0" />
                <span><span className="block font-semibold">{t.modePot}</span><span className="block text-sm text-muted">{t.modePotHint}</span></span>
              </button>
            </div>
            <p className="mt-4 text-sm text-muted">{t.modeNote}</p>
          </fieldset>
        )}

        {step.kind === "baby" && (
          <form onSubmit={(e) => { e.preventDefault(); go(); }}>
            <label htmlFor="baby" className="block text-2xl font-medium leading-snug tracking-tight sm:text-3xl">{baby ? t.babyTitle : occ === "mariage" ? { fr: "Comment s’appellent les mariés ?", en: "What are the couple’s names?", ar: "شنو سميات العرسان؟" }[locale] : { fr: "Pour qui est cette liste ?", en: "Who is this list for?", ar: "لمن هاد الليستة؟" }[locale]}</label>
            <p className="mt-2 text-ink-soft">{baby ? t.babyHelp : { fr: "C’est le titre que verront tes proches.", en: "This is the title your loved ones will see.", ar: "هادا هو العنوان اللي غادي يشوفو الحباب." }[locale]}</p>
            <input
              id="baby"
              maxLength={40}
              value={babyName}
              disabled={babyUnknown}
              onChange={(e) => setBaby(e.target.value)}
              placeholder={baby ? t.babyPlaceholder : occ === "mariage" ? "Salma & Youssef" : "Nadia"}
              className="mt-6 block w-full rounded-[var(--radius-control)] border-2 border-line bg-surface px-4 py-3.5 text-lg disabled:opacity-50"
            />
            {baby && <label className="mt-4 flex items-center gap-3 text-ink-soft">
              <input type="checkbox" checked={babyUnknown} onChange={(e) => setBabyUnknown(e.target.checked)} className="size-5 accent-[var(--color-brand)]" />
              {t.babyUnknown}
            </label>}
            <button type="submit" disabled={!babyUnknown && !babyName.trim()} className="btn btn-primary mt-8 w-full disabled:opacity-50">{t.next}</button>
          </form>
        )}

        {step.kind === "topics" && (
          <fieldset>
            <legend className="text-2xl font-medium leading-snug tracking-tight sm:text-3xl">{baby ? t.topicsTitle : { fr: "Qu’est-ce que vous aimeriez recevoir ?", en: "What would you like to receive?", ar: "شنو بغيتو توصلو؟" }[locale]}</legend>
            <p className="mt-2 text-ink-soft">{baby ? t.topicsHelp : { fr: "Choisis un ou plusieurs thèmes : on te propose des idées, tu gardes ce que tu veux.", en: "Pick one or more themes: we suggest ideas, you keep what you like.", ar: "ختار موضوع ولا كثر: كنقترحو أفكار، وخلي اللي بغيتي." }[locale]}</p>
            {/* 3 par ligne, carte verticale : les 12 sujets tiennent dans l'écran. */}
            <div className={`mt-5 grid gap-2 ${baby ? "grid-cols-3" : "grid-cols-2"}`}>
              {topicChoices.map((c) => {
                const on = topics.includes(c.id);
                return (
                  <button key={c.id} type="button" aria-pressed={on} className={`${choice(on)} !flex-col !gap-1 !px-2 !py-2.5 text-center`} onClick={() => setTopics(on ? topics.filter((x) => x !== c.id) : [...topics, c.id])}>
                    <img src={`/illus/${c.id}.webp`} alt="" width={44} height={44} className={`shrink-0 ${baby ? "size-11" : "size-16"}`} />
                    <span className="text-sm font-semibold leading-tight">{c.name[locale]}</span>
                  </button>
                );
              })}
            </div>
            <button type="button" disabled={topics.length === 0} onClick={go} className="btn btn-primary mt-6 w-full disabled:opacity-50">{t.next}</button>
          </fieldset>
        )}

        {step.kind === "question" && (() => {
          const q = QUESTIONS.find((x) => x.id === step.id)!;
          return (
            <fieldset>
              <legend className="text-2xl font-medium leading-snug tracking-tight sm:text-3xl">{q.title[locale]}</legend>
              {q.help && <p className="mt-2 text-ink-soft">{q.help[locale]}</p>}
              <div className="mt-6 grid gap-3">
                {/* Fille ou garçon : les choix suivent la réponse « un bébé / des jumeaux ». */}
                {/* Anniversaire : l'enfant est né, « On ne sait pas encore » n'a pas de sens.
                    « Où en êtes-vous ? » n'est posée que pour la valise, utile seulement avant la naissance. */}
                {q.options.filter((o) => (!o.for || o.for === (answers.babies ?? "one")) && !(q.id === "sex" && o.value === "unknown" && isBirthdayOnly(topics)) && !(q.id === "stage" && o.value === "born")).map((o) => (
                  <button key={o.value} type="button" aria-pressed={answers[q.id] === o.value} className={choice(answers[q.id] === o.value)} onClick={() => {
                    const next = { ...answers, [q.id]: o.value };
                    // Passer de jumeaux à un bébé (ou l'inverse) annule le sexe déjà choisi.
                    if (q.id === "babies" && answers.babies !== o.value) delete next.sex;
                    setAnswers(next); go();
                  }}>
                    {/* Icône 3D dans le style des avatars : /quiz/<question>-<réponse>.webp */}
                    <img src={`/quiz/${q.id}-${o.value}.webp`} alt="" width={48} height={48} className="size-12 shrink-0" />
                    <span><span className="block font-semibold">{o.label[locale]}</span>{o.hint && <span className="block text-sm text-muted">{o.hint[locale]}</span>}</span>
                  </button>
                ))}
              </div>
            </fieldset>
          );
        })()}

        {step.kind === "products" && (
          <div>
            <h2 className="text-2xl font-medium leading-snug tracking-tight sm:text-3xl">{t.pickTitle}</h2>
            <p className="mt-2 text-ink-soft">{t.pickHelp}</p>
            {loadingProducts || !products ? (
              <ul aria-busy="true" className="mt-6 grid gap-2">
                <li className="sr-only">{t.pickLoading}</li>
                {[0, 1, 2, 3, 4].map((i) => (
                  <li key={i} aria-hidden="true" className="flex items-center gap-3 rounded-[var(--radius-control)] border-2 border-line bg-surface p-2.5 pe-4">
                    <Skel className="size-14 shrink-0 rounded-xl" />
                    <span className="grid min-w-0 flex-1 gap-2">
                      <Skel className={`h-4 ${["w-3/4", "w-2/3", "w-4/5", "w-1/2", "w-3/5"][i]}`} />
                      <Skel className="h-3 w-20" />
                    </span>
                    <Skel className="size-6 shrink-0" />
                  </li>
                ))}
              </ul>
            ) : (
              <>
                {CATEGORIES.filter((c) => products.some((p) => p.category === c.id)).map((c) => (
                  <section key={c.id} className="mt-6">
                    {topics.length > 1 && <h3 className="mb-2 section-title">{c.name[locale]}</h3>}
                    <ul className="grid gap-2">
                      {products.filter((p) => p.category === c.id).map((p) => {
                        const on = picked.has(p.id);
                        return (
                          <li key={p.id}>
                            <label className={`flex cursor-pointer items-center gap-3 rounded-[var(--radius-control)] border-2 p-2.5 pe-4 transition ${on ? "border-brand bg-brand-soft/40" : "border-line bg-surface hover:border-line-strong"}`}>
                              <input type="checkbox" checked={on} onChange={() => { const n = new Set(picked); if (on) n.delete(p.id); else n.add(p.id); setPicked(n); }} className="sr-only" />
                              <span className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-sand text-2xl">
                                {p.image ? <img src={p.image} alt="" className="size-full object-cover" /> : <span aria-hidden="true">{p.emoji}</span>}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block font-semibold leading-snug">{p.name[locale]}{p.qty > 1 ? ` × ${p.qty}` : ""}</span>
                                <span className="mt-0.5 flex items-center gap-2 text-sm text-muted">
                                  <span className="whitespace-nowrap">{formatMad(p.price * p.qty, locale)}</span>
                                  {p.must && <span className="rounded-full bg-sand px-2 py-0.5 text-xs font-semibold text-ink-soft">{t.pickMust}</span>}
                                </span>
                              </span>
                              <span aria-hidden="true" className={`flex size-6 shrink-0 items-center justify-center rounded-md border-2 text-sm font-bold ${on ? "border-brand bg-brand text-white" : "border-line-strong"}`}>{on ? "✓" : ""}</span>
                            </label>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                ))}
                <div className="sticky bottom-0 -mx-4 mt-6 border-t border-line bg-canvas/90 px-4 py-3 backdrop-blur">
                  <button
                    type="button"
                    disabled={picked.size === 0 || pending}
                    onClick={() => (user ? submit() : go())}
                    className="btn btn-primary w-full disabled:opacity-50"
                  >
                    {pending ? t.creating : picked.size === 0 ? t.pickNone : fill(picked.size > 1 ? t.pickGoMany : t.pickGo, { n: picked.size })}
                  </button>
                  {error && <p role="alert" className="mt-2 text-sm font-semibold text-danger">{error}</p>}
                </div>
              </>
            )}
          </div>
        )}

        {step.kind === "me" && (
          <div>
            {user || joined ? (
              <form onSubmit={(e) => { e.preventDefault(); submit(); }}>
                {user && <p className="text-2xl font-medium leading-snug tracking-tight sm:text-3xl">{fill(t.meAlready, { name: user.name })}</p>}
                <button type="submit" disabled={pending} className="btn btn-primary mt-8 w-full disabled:opacity-50">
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
            {error && <p role="alert" className="mt-3 text-sm font-semibold text-danger">{error}</p>}
          </div>
        )}
      </div>
    </div>
  );
}
