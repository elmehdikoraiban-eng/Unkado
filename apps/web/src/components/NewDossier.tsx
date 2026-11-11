
import { Skel } from "@/components/Skel";
import { useRouter } from "@/lib/router";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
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
import { isBabyTopic, OCCASIONS, occasionOf, type Occasion, type OccasionId } from "@mamanona/shared";

/** Étape « Choisis tes produits » : le nombre et le total au-dessus du bouton. */
const PICK_T = {
  count: { fr: "{n} cadeau choisi", en: "{n} gift chosen", ar: "{n} هدية مختارة" },
  countMany: { fr: "{n} cadeaux choisis", en: "{n} gifts chosen", ar: "{n} هدايا مختارين" },
  go: { fr: "Créer ma liste", en: "Create my list", ar: "نصاوب الليستة ديالي" },
} as const;
/** Textes des étapes propres aux occasions (hors bébé). Darija au masculin, comme le reste du questionnaire. */
const OCC_T = {
  occTitle: { fr: "Qu’est-ce qu’on fête ?", en: "What are we celebrating?", ar: "شنو كنحتافلو؟" },
  occHelp: { fr: "On te propose les cadeaux qui vont avec l’occasion.", en: "We suggest gifts that fit the occasion.", ar: "كنقترحو عليك الهدايا اللي كتناسب المناسبة." },
  forTitle: { fr: "Cette liste est pour qui ?", en: "Who is this list for?", ar: "هاد الليستة لمن؟" },
  forMe: { fr: "Pour moi", en: "For me", ar: "ليا أنا" },
  forMeHint: { fr: "C’est moi qu’on fête", en: "I’m the one celebrating", ar: "أنا اللي عندي الفرحة" },
  forOther: { fr: "Pour un proche", en: "For someone else", ar: "لشي حد عزيز" },
  forOtherHint: { fr: "Je prépare la liste pour quelqu’un", en: "I’m making the list for someone", ar: "كنوجد الليستة لشي حد" },
  nameHelp: { fr: "C’est le titre que verront tes proches.", en: "This is the title your loved ones will see.", ar: "هادا هو العنوان اللي غادي يشوفو الحباب." },
  topicsTitle: { fr: "Qu’est-ce qui te ferait plaisir ?", en: "What would you like to receive?", ar: "شنو اللي يفرحك؟" },
  topicsHelp: { fr: "Choisis un ou plusieurs thèmes : on te propose des idées, tu gardes ce que tu veux.", en: "Pick one or more themes: we suggest ideas, you keep what you like.", ar: "ختار موضوع ولا كثر: كنقترحو أفكار، وخلي اللي بغيتي." },
} as const;

const FEMALE = FEMALE_ROLES;
const MALE = MALE_ROLES;

/** Anniversaire : tranche d'âge pour les icônes de « Fille ou garçon ? ». */
const ageGroup = (age?: string) => {
  if (!age || age === "a1" || age === "a2") return "bebe";
  if (age === "a3" || age === "a4") return "enfant";
  if (age === "ado") return "ado";
  if (age === "adulte" || age === "a30") return "adulte";
  if (age === "a40" || age === "a50") return "mur";
  return "senior";
};
const SEX_ADULT = {
  title: { fr: "Femme ou homme\u00a0?", en: "Woman or man?", ar: "مرا ولا راجل؟" },
  girl: { fr: "Une femme", en: "A woman", ar: "مرا" },
  boy: { fr: "Un homme", en: "A man", ar: "راجل" },
} as const;

type Step = { kind: "occasion" } | { kind: "for" } | { kind: "role" } | { kind: "mode" } | { kind: "baby" } | { kind: "topics" } | { kind: "question"; id: QuestionId } | { kind: "products" } | { kind: "me" };

const choice = (selected: boolean) =>
  `anim-press flex w-full items-center gap-2.5 rounded-[var(--radius-control)] border-2 px-3 py-2.5 text-start sm:gap-3 sm:px-3.5 ${
    selected ? "anim-pop border-pistache bg-blush-soft" : "border-transparent bg-surface hover:border-line-strong"
  }`;

export function NewDossier({ locale, user, topic, occasion, occasions = OCCASIONS, loading = false }: { locale: Locale; user: { name: string; role: string } | null; topic?: CategoryId; occasion?: OccasionId; occasions?: readonly Occasion[]; loading?: boolean }) {
  // Une seule occasion visible : rien à choisir avant, donc pas de « Retour » vers l'accueil depuis la première étape.
  const single = occasions.length === 1;
  const t = v2(locale);
  const router = useRouter();
  const [index, setIndex] = useState(0);
  // L'occasion décide des étapes : venue de l'adresse (?occasion=…), d'un sujet bébé, ou demandée en premier.
  const given = occasion ?? (topic ? (isBabyTopic(topic) ? "naissance" : "autre") : undefined);
  const [occ, setOcc] = useState<OccasionId | null>(given ?? null);
  const occInfo = occasionOf(occ);
  const isBaby = occInfo.id === "naissance";
  // Le rôle change d'une liste à l'autre (maman ici, tante ailleurs) : on le demande à chaque liste.
  // Connecté : le genre vient du compte, on ne montre que les rôles qui vont avec.
  const [role, setRole] = useState<string | null>(null);
  const [gender, setGender] = useState<"f" | "m">(user ? genderOf(user.role) : "f");
  // Comment la famille participe : un article chacun, ou une cagnotte. La liste est créée partagée,
  // mais personne ne peut l'ouvrir sans le lien et le code tant que la maman n'invite personne.
  const [mode, setMode] = useState<"items" | "pot" | null>(null);
  const [baby, setBaby] = useState("");
  const [babyUnknown, setBabyUnknown] = useState(false);
  // Venu d'un sujet de l'accueil : il est déjà choisi, et l'étape des sujets est sautée.
  // Occasion « directe » (anniversaire) : tous ses sujets sont pris, sans étape des sujets.
  const [topics, setTopics] = useState<CategoryId[]>(topic ? [topic] : given && occasionOf(given).direct ? occasionOf(given).topics : []);
  const [answers, setAnswers] = useState<Partial<Record<QuestionId, string>>>({});
  const [error, setError] = useState<string | null>(null);
  const [joined, setJoined] = useState(false);
  const [pending, start] = useTransition();
  const [products, setProducts] = useState<PreviewProduct[] | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [loadingProducts, setLoadingProducts] = useState(false);

  const steps: Step[] = useMemo(
    () => [
      ...(given ? [] : [{ kind: "occasion" as const }]),
      // Bébé : le rôle dans la famille (maman, tante…). Autres fêtes : pour soi ou pour un proche.
      isBaby ? { kind: "role" as const } : { kind: "for" as const },
      { kind: "mode" as const },
      { kind: "baby" as const },
      // Venu d'un sujet de l'accueil : il est déjà choisi, on ne repose pas la question.
      ...(topic || occInfo.direct ? [] : [{ kind: "topics" as const }]),
      ...questionsFor(topics).map((id) => ({ kind: "question" as const, id })),
      { kind: "products" as const },
      // Déjà connecté : on crée la liste directement depuis le choix des produits.
      ...(user ? [] : [{ kind: "me" as const }]),
    ],
    [topics, topic, user, given, isBaby, occInfo.direct],
  );
  const step = steps[Math.min(index, steps.length - 1)];
  // La barre commence en bleu, puis prend la couleur du bébé : rose (fille), bleu ciel (garçon), les deux (jumeaux mixtes).
  const PINK = "#f59ab5", BLUE = "#5fb0ea";
  const barColor = ({ girl: PINK, girls: PINK, boy: BLUE, boys: BLUE, mixed: `linear-gradient(90deg, ${PINK}, ${BLUE})` } as Record<string, string>)[answers.sex ?? ""] ?? "var(--color-pistache)";
  const progress = Math.round(((index + 1) / steps.length) * 100);
  const go = () => setIndex((i) => Math.min(i + 1, steps.length - 1));
  const productsKey = JSON.stringify([topics, answers]);
  const shown = products?.some((p) => p.available) ? products.filter((p) => p.available) : products ?? [];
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
        occasion: occInfo.id,
        shared: true,
        mode: mode ?? "items",
        babyName: (isBaby && babyUnknown ? "" : baby.trim()) || t.babyDefault,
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

  const canBack = index > 0 || (!!given && !(single && occasionOf(given).direct));
  function goBack() {
    // Première étape, venue d'un sujet ou d'une occasion : on revient à la page de l'occasion pour choisir un autre sujet.
    if (index === 0) router.push(occInfo.direct ? `/${locale}` : `/${locale}/${occInfo.slug}`);
    else setIndex(index - 1);
  }
  // « ← Retour » est dans la barre du haut (mobile et ordinateur) : elle demande l'état et envoie le clic par des évènements.
  const backRef = useRef(goBack);
  backRef.current = goBack;
  useEffect(() => {
    const tell = () => window.dispatchEvent(new CustomEvent("mn:back-state", { detail: canBack }));
    const click = () => { if (canBack) backRef.current(); };
    tell();
    window.addEventListener("mn:back-ask", tell);
    window.addEventListener("mn:back", click);
    return () => { window.removeEventListener("mn:back-ask", tell); window.removeEventListener("mn:back", click); };
  }, [canBack]);

  return (
    <div className="mx-auto flex max-w-xl flex-col justify-start px-4 pb-8 pt-2 sm:min-h-[calc(100dvh-3.5rem)] sm:justify-center sm:pb-[18vh] sm:pt-6 lg:min-h-[calc(100dvh-4rem)] lg:pb-[20vh]">
      <div className="flex items-center justify-between text-sm text-muted">
        <span aria-live="polite" className="ms-auto">{fill(t.stepOf, { n: index + 1, total: steps.length })}</span>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-sand" role="progressbar" aria-label={fill(t.stepOf, { n: index + 1, total: steps.length })} aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full transition-all duration-500 ease-out" style={{ width: `${progress}%`, background: barColor }} />
      </div>

      <div className="anim-slide mt-8" key={step.kind === "question" ? step.id : step.kind}>
        {step.kind === "occasion" && (
          <fieldset>
            <legend className="page-title">{OCC_T.occTitle[locale]}</legend>
            <p className="page-sub">{OCC_T.occHelp[locale]}</p>
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              {occasions.map((o) => (
                <button key={o.id} type="button" aria-pressed={occ === o.id} className={choice(occ === o.id)} onClick={() => {
                  // Changer d'occasion repart de zéro pour les sujets et les réponses.
                  if (occ !== o.id) { setTopics(o.direct ? o.topics : []); setAnswers({}); setRole(null); }
                  setOcc(o.id); go();
                }}>
                  <img src={o.icon} alt="" width={48} height={48} className="size-10 shrink-0 sm:size-12" />
                  <span className="min-w-0"><span className="block text-[0.875rem] font-semibold leading-tight sm:text-base">{o.name[locale]}</span><span className="block text-xs text-muted sm:text-sm">{o.hint[locale]}</span></span>
                </button>
              ))}
            </div>
          </fieldset>
        )}

        {step.kind === "for" && (
          <fieldset>
            <legend className="page-title">{OCC_T.forTitle[locale]}</legend>
            <div className="mt-6 grid gap-3">
              {([["moi", OCC_T.forMe, OCC_T.forMeHint, "🎉"], ["autre", OCC_T.forOther, OCC_T.forOtherHint, "🎁"]] as const).map(([id, label, hint, emoji]) => (
                <button key={id} type="button" aria-pressed={role === id} className={choice(role === id)} onClick={() => { setRole(id); go(); }}>
                  <span aria-hidden="true" className="flex size-12 shrink-0 items-center justify-center rounded-full bg-sand text-2xl">{emoji}</span>
                  <span><span className="block font-semibold">{label[locale]}</span><span className="block text-sm text-muted">{hint[locale]}</span></span>
                </button>
              ))}
            </div>
          </fieldset>
        )}

        {step.kind === "role" && (
          <fieldset>
            <legend className="page-title">{t.whoTitle}</legend>
            <p className="page-sub">{t.whoHelp}</p>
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
                    <span aria-hidden="true" className="flex size-5 items-center justify-center rounded-full border-2 border-line-strong transition peer-checked:border-pistache peer-focus-visible:ring-2 peer-focus-visible:ring-pistache/40 [&>span]:scale-0 peer-checked:[&>span]:scale-100">
                      <span className="size-2.5 rounded-full bg-pistache transition-transform" />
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
            <legend className="page-title">{t.modeTitle}</legend>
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
            <label htmlFor="baby" className="block page-title">{isBaby ? t.babyTitle : occInfo.nameTitle[locale]}</label>
            <p className="page-sub">{isBaby ? t.babyHelp : OCC_T.nameHelp[locale]}</p>
            <input
              id="baby"
              maxLength={40}
              value={baby}
              disabled={isBaby && babyUnknown}
              onChange={(e) => setBaby(e.target.value)}
              placeholder={isBaby ? t.babyPlaceholder : occInfo.namePlaceholder[locale]}
              className="mt-6 block w-full rounded-[var(--radius-control)] border-2 border-line bg-surface px-4 py-3.5 text-lg disabled:opacity-50"
            />
            {/* « Pas encore choisi » n'a de sens que pour le prénom de bébé. */}
            {isBaby && (
              <label className="mt-4 flex items-center gap-3 text-ink-soft">
                <input type="checkbox" checked={babyUnknown} onChange={(e) => setBabyUnknown(e.target.checked)} className="size-5 accent-[var(--color-brand)]" />
                {t.babyUnknown}
              </label>
            )}
            <button type="submit" disabled={!(isBaby && babyUnknown) && !baby.trim()} className="btn btn-primary mt-8 w-full disabled:opacity-50">{t.next}</button>
          </form>
        )}

        {step.kind === "topics" && (
          <fieldset>
            <legend className="page-title">{isBaby ? t.topicsTitle : OCC_T.topicsTitle[locale]}</legend>
            <p className="page-sub">{isBaby ? t.topicsHelp : OCC_T.topicsHelp[locale]}</p>
            {/* 3 par ligne, carte verticale : les 12 sujets tiennent dans l'écran. */}
            <div className="mt-5 grid grid-cols-3 gap-2">
              {occInfo.topics.map((id) => CATEGORIES.find((c) => c.id === id)!).map((c) => {
                const on = topics.includes(c.id);
                return (
                  <button key={c.id} type="button" aria-pressed={on} className={`${choice(on)} !flex-col !gap-1 !px-2 !py-2.5 text-center`} onClick={() => setTopics(on ? topics.filter((x) => x !== c.id) : [...topics, c.id])}>
                    <img src={`/illus/${c.id}.webp`} alt="" width={44} height={44} className="size-11 shrink-0" />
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
          // Anniversaire : « Fille ou garçon ? » suit l'âge déjà choisi (icônes enfant, ado, adulte ; « Femme ou homme ? » pour un adulte).
          const group = q.id === "sex" && isBirthdayOnly(topics) ? ageGroup(answers.age) : null;
          const adult = group === "adulte" || group === "mur" || group === "senior";
          return (
            <fieldset>
              <legend className="page-title">{adult ? SEX_ADULT.title[locale] : q.title[locale]}</legend>
              {q.help && <p className="page-sub">{q.help[locale]}</p>}
              {/* L'âge a beaucoup de choix : deux colonnes dès que la place le permet. */}
              <div className={`mt-6 grid gap-3 ${q.id === "age" ? "sm:grid-cols-2" : ""}`}>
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
                    <img src={group && group !== "bebe" ? `/quiz/${q.id}-${o.value}-${group}.webp` : `/quiz/${q.id}-${o.value}.webp`} alt="" width={48} height={48} className="size-12 shrink-0" />
                    <span><span className="block font-semibold">{adult ? SEX_ADULT[o.value as "girl" | "boy"]?.[locale] ?? o.label[locale] : o.label[locale]}</span>{o.hint && <span className="block text-sm text-muted">{o.hint[locale]}</span>}</span>
                  </button>
                ))}
              </div>
            </fieldset>
          );
        })()}

        {step.kind === "products" && (
          <div>
            <h2 className="page-title">{t.pickTitle}</h2>
            <p className="page-sub">{t.pickHelp}</p>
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
                {/* Seulement les articles en stock : ce que la personne choisit, ses proches peuvent vraiment l'offrir.
                    Rien en stock pour ce sujet : on montre tout, marqué « Bientôt disponible », pour ne jamais bloquer la création. */}
                {CATEGORIES.filter((c) => shown.some((p) => p.category === c.id)).map((c) => (
                  <section key={c.id} className="mt-6">
                    {topics.length > 1 && <h3 className="mb-2 section-title">{c.name[locale]}</h3>}
                    <ul className="grid gap-2">
                      {shown.filter((p) => p.category === c.id).map((p) => {
                        const on = picked.has(p.id);
                        return (
                          <li key={p.id}>
                            <label className={`flex cursor-pointer items-center gap-3 rounded-[var(--radius-control)] p-2.5 pe-4 transition ${on ? "bg-blush-soft" : "bg-surface hover:bg-sand/60"}`}>
                              <input type="checkbox" checked={on} onChange={() => { const n = new Set(picked); if (on) n.delete(p.id); else n.add(p.id); setPicked(n); }} className="peer sr-only" />
                              <span className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-sand text-3xl">
                                {p.image ? <img src={p.image} alt="" className="size-full object-cover" /> : <span aria-hidden="true">{p.emoji}</span>}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block font-semibold leading-snug">{p.name[locale]}{p.qty > 1 ? ` × ${p.qty}` : ""}</span>
                                {p.must && <span className="mt-1 inline-block rounded-full bg-sun-soft px-2 py-0.5 text-xs font-semibold text-sun">★ {t.pickMust}</span>}
                                {!p.available && <span title={t.soonHint} className="mt-1 inline-block rounded-full bg-sand px-2 py-0.5 text-xs font-semibold text-muted">⏳ {t.soon}</span>}
                              </span>
                              <span className="shrink-0 whitespace-nowrap font-semibold tabular-nums">{formatMad(p.price * p.qty, locale)}</span>
                              <span aria-hidden="true" className={`flex size-6 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold peer-focus-visible:ring-2 peer-focus-visible:ring-pistache/40 ${on ? "border-pistache bg-pistache text-white" : "border-line-strong bg-surface"}`}>{on ? "✓" : ""}</span>
                            </label>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                ))}
                <div className="sticky bottom-0 -mx-4 mt-6 border-t border-line bg-canvas/90 px-4 py-3 backdrop-blur">
                  {picked.size > 0 && (
                    <p className="mb-2.5 flex items-baseline justify-between">
                      <span className="text-sm text-ink-soft">{fill(picked.size > 1 ? PICK_T.countMany[locale] : PICK_T.count[locale], { n: picked.size })}</span>
                      <span className="text-lg font-bold tabular-nums">{formatMad(products.filter((p) => picked.has(p.id)).reduce((sum, p) => sum + p.price * p.qty, 0), locale)}</span>
                    </p>
                  )}
                  <button
                    type="button"
                    disabled={picked.size === 0 || pending}
                    onClick={() => (user ? submit() : go())}
                    className="btn btn-primary w-full disabled:opacity-50"
                  >
                    {pending ? t.creating : picked.size === 0 ? t.pickNone : PICK_T.go[locale]}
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
                {user && <p className="page-title">{fill(t.meAlready, { name: user.name })}</p>}
                <button type="submit" disabled={pending} className="btn btn-primary mt-8 w-full disabled:opacity-50">
                  {pending ? t.creating : t.create}
                </button>
              </form>
            ) : (
              <>
                <h2 className="page-title">{t.meTitle}</h2>
                <p className="page-sub">{t.meHelp}</p>
                <div className="mt-6">
                  {pending ? <p className="py-8 text-center font-semibold text-ink-soft">{t.creating}</p> : <AuthPanel locale={locale} role={isBaby ? role : null} onDone={() => { setJoined(true); submit(); }} />}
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
