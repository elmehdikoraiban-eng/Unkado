
import { Skel } from "@/components/Skel";
import { useRouter } from "@/lib/router";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { createDossierAction, previewProductsAction } from "@/lib/actions";
import { AuthPanel } from "@/components/AccountForms";
import { ModelPicker } from "@/components/ModelPicker";
import { CATEGORIES, SALES, type CategoryId } from "@mamanona/shared";
import { FEMALE_ROLES, genderOf, MALE_ROLES, questionsFor, ROLES } from "@mamanona/shared";
import { type Locale } from "@mamanona/shared";
import type { PreviewProduct, ShopProduct } from "@mamanona/shared";
import { shortName } from "../lib/shortName";
import { fill } from "@/lib/i18n/messages";
import { v2 } from "@/lib/i18n/v2";
import { QUESTIONS, type QuestionId } from "@mamanona/shared";
import { NEW_LIST_KEY } from "@/lib/confetti";
import { isBabyTopic, OCCASIONS, occasionOf, type Occasion, type OccasionId } from "@mamanona/shared";

/** Étape « Choisis tes produits » : le nombre et le total au-dessus du bouton. */
const PICK_T = {
  qty: { fr: "{n} conseillés", en: "{n} recommended", ar: "{n} موصى بها" },
  count: { fr: "{n} cadeau choisi", en: "{n} gift chosen", ar: "{n} هدية مختارة" },
  countMany: { fr: "{n} cadeaux choisis", en: "{n} gifts chosen", ar: "{n} هدايا مختارة" },
  go: { fr: "Créer ma liste", en: "Create my list", ar: "أنشئ قائمتي" },
  models: { fr: "Voir les {n} modèles", en: "See the {n} models", ar: "عرض {n} طراز" },
  change: { fr: "Changer de modèle", en: "Change model", ar: "تغيير الطراز" },
  choose: { fr: "Choisir", en: "Choose", ar: "اختر" },
  nModels: { fr: "{n} modèles choisis", en: "{n} models chosen", ar: "{n} طرازات مختارة" },
  chosen: { fr: "Choisi", en: "Chosen", ar: "مختار" },
} as const;
/** Étape des sujets, en dernier : plusieurs au choix, ou tous d'un coup. */
const TOPICS_T = {
  all: { fr: "Tout choisir", en: "Select all", ar: "اختر الكل" },
  none: { fr: "Tout enlever", en: "Clear all", ar: "إزالة الكل" },
} as const;
/** Textes des étapes propres aux occasions (hors bébé). Arabe au masculin, comme le reste du questionnaire. */
const OCC_T = {
  occTitle: { fr: "Qu’est-ce qu’on fête ?", en: "What are we celebrating?", ar: "ما المناسبة التي نحتفل بها؟" },
  occHelp: { fr: "On te propose les cadeaux qui vont avec l’occasion.", en: "We suggest gifts that fit the occasion.", ar: "نقترح عليك الهدايا التي تناسب المناسبة." },
  forTitle: { fr: "Cette liste est pour qui ?", en: "Who is this list for?", ar: "لمن هذه القائمة؟" },
  forMe: { fr: "Pour moi", en: "For me", ar: "لي أنا" },
  forMeHint: { fr: "C’est moi qu’on fête", en: "I’m the one celebrating", ar: "أنا صاحب المناسبة" },
  forOther: { fr: "Pour un proche", en: "For someone else", ar: "لشخص عزيز" },
  forOtherHint: { fr: "Je prépare la liste pour quelqu’un", en: "I’m making the list for someone", ar: "أُنشئ القائمة لشخص آخر" },
  nameHelp: { fr: "C’est le titre que verront tes proches.", en: "This is the title your loved ones will see.", ar: "هذا هو العنوان الذي سيراه الأحبّة." },
  topicsTitle: { fr: "Qu’est-ce qui te ferait plaisir ?", en: "What would you like to receive?", ar: "ما الذي يُسعدك؟" },
  topicsHelp: { fr: "Choisis un ou plusieurs thèmes : on te propose des idées, tu gardes ce que tu veux.", en: "Pick one or more themes: we suggest ideas, you keep what you like.", ar: "اختر موضوعًا أو أكثر: نقترح أفكارًا، واحتفظ بما تريد." },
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
  title: { fr: "Femme ou homme\u00a0?", en: "Woman or man?", ar: "امرأة أم رجل؟" },
  girl: { fr: "Une femme", en: "A woman", ar: "امرأة" },
  boy: { fr: "Un homme", en: "A man", ar: "رجل" },
} as const;

type Step = { kind: "occasion" } | { kind: "for" } | { kind: "role" } | { kind: "mode" } | { kind: "baby" } | { kind: "topics" } | { kind: "question"; id: QuestionId } | { kind: "products" } | { kind: "me" };

// Guide (El Mehdi, 2026-11-22) : les choix pas encore touchés envoient un halo bleu, l'un après l'autre.
const choice = (selected: boolean) =>
  `anim-press flex w-full items-center gap-2.5 rounded-[var(--radius-control)] border-2 px-3 py-2.5 text-start sm:gap-3 sm:px-3.5 ${
    selected ? "anim-pop border-pistache bg-blush-soft" : "anim-signal border-transparent bg-surface hover:border-line-strong"
  }`;

/** Brouillon du questionnaire gardé sur le téléphone (localStorage), pour reprendre plus tard. */
type Draft = { at: number; index: number; occ: OccasionId | null; role: string | null; gender: "f" | "m"; mode: "items" | "pot" | null; baby: string; babyUnknown: boolean; topics: CategoryId[]; answers: Partial<Record<QuestionId, string>> };
const RESUME_T = {
  title: { fr: "Reprendre ma liste de {name}", en: "Resume my list for {name}", ar: "متابعة قائمة {name}" },
  titleNoName: { fr: "Reprendre ma liste", en: "Resume my list", ar: "متابعة قائمتي" },
  sub: { fr: "Tu en étais à l'étape {n} sur {total}. Tes réponses sont gardées.", en: "You were at step {n} of {total}. Your answers are saved.", ar: "كنتِ عند الخطوة {n} من {total}. إجاباتك محفوظة." },
  go: { fr: "Reprendre", en: "Resume", ar: "متابعة" },
  restart: { fr: "Recommencer", en: "Start over", ar: "البدء من جديد" },
};

export function NewDossier({ locale, user, topic, occasion, occasions = OCCASIONS, loading = false }: { locale: Locale; user: { name: string; role: string } | null; topic?: CategoryId; occasion?: OccasionId; occasions?: readonly Occasion[]; loading?: boolean }) {
  // Une seule occasion visible : rien à choisir avant, donc pas de « Retour » vers l'accueil depuis la première étape.
  const single = occasions.length === 1;
  const t = v2(locale);
  const router = useRouter();
  const [index, setIndex] = useState(0);
  // Onglet du sujet visible à l'écran (étape produits) : suit le défilement, change de couleur.
  const [activeTopic, setActiveTopic] = useState<string | null>(null);
  const tabsRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const onScroll = () => {
      const secs = Array.from(document.querySelectorAll<HTMLElement>('section[id^="sujet-"]'));
      if (!secs.length) return;
      let cur = secs[0].id;
      for (const el of secs) if (el.getBoundingClientRect().top <= 150) cur = el.id;
      setActiveTopic(cur.slice(6));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  });
  useEffect(() => {
    const tab = activeTopic && tabsRef.current?.querySelector<HTMLElement>(`[data-tab="${activeTopic}"]`);
    if (tab && tabsRef.current) tabsRef.current.scrollTo({ left: tab.offsetLeft - 16, behavior: "smooth" });
  }, [activeTopic]);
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
  // Les sujets se choisissent en dernier, après les questions (choix d'El Mehdi, 2026-11-12) ; venu d'un lien vers un sujet, il est déjà coché.
  const [topics, setTopics] = useState<CategoryId[]>(topic ? [topic] : []);
  const [answers, setAnswers] = useState<Partial<Record<QuestionId, string>>>({});
  const [error, setError] = useState<string | null>(null);
  const [joined, setJoined] = useState(false);
  const [pending, start] = useTransition();
  const [products, setProducts] = useState<PreviewProduct[] | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [loadingProducts, setLoadingProducts] = useState(false);
  // Vrai modèle d'une boutique choisi pour une idée (« Voir les modèles ») : remplace l'idée dans la liste.
  const [models, setModels] = useState<Record<string, ShopProduct[]>>({});
  const [picking, setPicking] = useState<PreviewProduct | null>(null);
  // Un seul clic : la carte devient le modèle choisi (et l'idée est cochée) ; un 2e clic l'enlève.
  // Plusieurs modèles possibles par idée : un clic ajoute le modèle (et coche l'idée), un 2e clic l'enlève.
  const toggleModel = (idea: PreviewProduct, m: ShopProduct) => {
    const list = models[idea.id] ?? [];
    const has = list.some((x) => x.id === m.id);
    setModels({ ...models, [idea.id]: has ? list.filter((x) => x.id !== m.id) : [...list, m] });
    if (!has) setPicked(new Set(picked).add(idea.id));
  };
  const chosenOf = (p: PreviewProduct) => models[p.id] ?? [];
  const pickedCount = [...picked].reduce((n, id) => n + (models[id]?.length || 1), 0);

  const steps: Step[] = useMemo(
    () => [
      ...(given ? [] : [{ kind: "occasion" as const }]),
      // Bébé : le rôle dans la famille (maman, tante…). Autres fêtes : pour soi ou pour un proche.
      isBaby ? { kind: "role" as const } : { kind: "for" as const },
      // MVP sans vente : pas de cagnotte, donc pas de question « un cadeau chacun ou cagnotte ».
      ...(SALES ? [{ kind: "mode" as const }] : []),
      { kind: "baby" as const },
      // Les 4 questions de l'occasion, utiles à tous ses sujets ; puis le choix des sujets (plusieurs possibles).
      ...questionsFor(occInfo.id).map((id) => ({ kind: "question" as const, id })),
      { kind: "topics" as const },
      // Plus d'écran « Ta liste est prête » (El Mehdi, 2026-11-23) : la liste est créée avec l'essentiel,
      // la créatrice complète ensuite dans l'onglet « Parcourir » de sa liste. Déjà connecté : création dès les sujets.
      ...(user ? [] : [{ kind: "me" as const }]),
    ],
    [user, given, isBaby, occInfo.id],
  );
  const step = steps[Math.min(index, steps.length - 1)];
  // La barre commence en bleu, puis prend la couleur du bébé : rose (fille), bleu ciel (garçon), les deux (jumeaux mixtes).
  const PINK = "#f59ab5", BLUE = "#5fb0ea";
  const barColor = ({ girl: PINK, girls: PINK, boy: BLUE, boys: BLUE, mixed: `linear-gradient(90deg, ${PINK}, ${BLUE})` } as Record<string, string>)[answers.sex ?? ""] ?? "var(--color-pistache)";
  const progress = Math.round(((index + 1) / steps.length) * 100);
  const go = () => setIndex((i) => Math.min(i + 1, steps.length - 1));
  const productsKey = JSON.stringify([topics, answers]);
  // Idées sans aucun produit en boutique : cachées, sauf si l'occasion n'a encore aucun produit (on garde alors nos idées).
  const withModels = (list: PreviewProduct[]) => (list.some((p) => p.models) ? list.filter((p) => p.models) : list);
  const shown = withModels(products?.some((p) => p.available) ? products.filter((p) => p.available) : products ?? []);
  // À chaque étape, on remonte en haut : sinon la nouvelle question s'ouvre à moitié cachée sous la barre.
  useEffect(() => { window.scrollTo({ top: 0 }); }, [index]);
  // Suivi : chaque écran du questionnaire atteint (Admin → Tableau de bord → « Où les visiteurs s'arrêtent »).
  const stepLabel = step.kind === "question" ? `question-${steps.filter((x) => x.kind === "question").indexOf(step) + 1}` : step.kind;
  useEffect(() => {
    (window as { unTrack?: (k: string, l?: string) => void }).unTrack?.("step", stepLabel);
    // Pixel Meta : chaque étape (QuizEtape) et l'écran des cadeaux (QuizCadeaux), pour recibler ceux qui partent sans compte.
    try {
      window.fbq?.("trackCustom", "QuizEtape", { etape: stepLabel, occasion: occInfo.id });
      if (stepLabel === "products") window.fbq?.("trackCustom", "QuizCadeaux", { occasion: occInfo.id });
      window.dataLayer?.push({ event: "quiz_step", quiz_step: stepLabel, occasion: occInfo.id });
    } catch { /* pixel bloqué */ }
  }, [stepLabel, occInfo.id]);
  // Brouillon gardé sur ce téléphone : en revenant, on reprend là où on s'était arrêté (« Reprendre ma liste de … »).
  const DRAFT_KEY = `un_quiz:${given ?? "choix"}`;
  const [draft, setDraft] = useState<Draft | null>(null);
  useEffect(() => {
    try {
      const d = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "null") as Draft | null;
      if (d && d.index > 0 && Date.now() - d.at < 30 * 86_400_000) setDraft(d);
      else localStorage.removeItem(DRAFT_KEY);
    } catch { /* stockage bloqué */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (index === 0) return;
    // Elle a ignoré « Reprendre » et avancé : le nouveau questionnaire remplace l'ancien brouillon.
    if (draft) setDraft(null);
    try {
      const d: Draft = { at: Date.now(), index, occ, role, gender, mode, baby, babyUnknown, topics, answers };
      localStorage.setItem(DRAFT_KEY, JSON.stringify(d));
    } catch { /* stockage bloqué */ }
  }, [DRAFT_KEY, draft, index, occ, role, gender, mode, baby, babyUnknown, topics, answers]);
  const resume = (d: Draft) => {
    setOcc(d.occ ?? given ?? null); setRole(d.role); setGender(d.gender); setMode(d.mode);
    setBaby(d.baby); setBabyUnknown(d.babyUnknown); setTopics(d.topics); setAnswers(d.answers);
    setIndex(d.index); setDraft(null);
  };
  const restart = () => { try { localStorage.removeItem(DRAFT_KEY); } catch { /* rien */ } setDraft(null); };
  useEffect(() => {
    if (step.kind !== "products") return;
    let alive = true;
    setLoadingProducts(true);
    previewProductsAction({ topics, answers })
      .then((r) => {
        if (!alive) return;
        if (r.ok) {
          setProducts(r.products);
          // Cochés d'avance : les indispensables et ce que les réponses mettent en avant (style, prix…), le reste au choix.
          setPicked(new Set(withModels(r.products).filter((p) => p.pre).map((p) => p.id)));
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
      // L'essentiel coché d'avance (comme l'ancien écran des produits) ; rien à cocher : le serveur prend la liste par défaut.
      let chosen = [...picked].flatMap((id) => (models[id]?.length ? models[id].map((x) => x.id) : [id]));
      if (!products) {
        const r = await previewProductsAction({ topics, answers }).catch(() => null);
        if (r?.ok) chosen = withModels(r.products).filter((p) => p.pre).map((p) => p.id);
      }
      const res = await createDossierAction({
        lang: locale,
        role,
        occasion: occInfo.id,
        shared: true,
        mode: mode ?? "items",
        babyName: (isBaby && babyUnknown ? "" : baby.trim()) || t.babyDefault,
        topics,
        answers,
        ...(chosen.length ? { products: chosen } : {}),
      });
      if (res.ok) {
        try { sessionStorage.setItem(NEW_LIST_KEY, res.code); localStorage.removeItem(DRAFT_KEY); } catch { /* stockage bloqué : pas de confettis */ }
        router.push(`/${locale}/d/${res.code}`);
      }
      else setError(res.reason === "unavailable" ? t.errorDb : res.reason === "noname" ? t.authNeed : t.errorGeneric);
    });
  }

  const canBack = index > 0 || (!!given && !single);
  function goBack() {
    // Première étape, l'occasion déjà choisie : on revient à l'accueil pour en choisir une autre.
    if (index === 0) router.push(`/${locale}`);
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
    <div className={`mx-auto flex w-full ${step.kind === "products" ? "max-w-6xl" : "max-w-xl"} flex-col justify-start px-4 pb-8 pt-2 sm:min-h-[calc(100dvh-3.5rem)] sm:justify-center sm:pb-[18vh] sm:pt-6 lg:min-h-[calc(100dvh-4rem)] lg:pb-[20vh]`}>
      <div className="flex items-center justify-between text-sm text-muted">
        <span aria-live="polite" className="ms-auto">{fill(t.stepOf, { n: index + 1, total: steps.length })}</span>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-sand" role="progressbar" aria-label={fill(t.stepOf, { n: index + 1, total: steps.length })} aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full transition-all duration-500 ease-out" style={{ width: `${progress}%`, background: barColor }} />
      </div>

      {draft && index === 0 && (
        <div className="mt-6 flex flex-col gap-3 rounded-[var(--radius-card)] border border-pistache/30 bg-blush-soft p-4 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{draft.baby.trim() ? fill(RESUME_T.title[locale], { name: draft.baby.trim() }) : RESUME_T.titleNoName[locale]}</p>
            <p className="text-sm text-ink-soft">{fill(RESUME_T.sub[locale], { n: Math.min(draft.index, steps.length - 1) + 1, total: steps.length })}</p>
          </div>
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => resume(draft)} className="btn btn-primary anim-cta px-5">{RESUME_T.go[locale]}</button>
            <button type="button" onClick={restart} className="text-sm font-semibold text-muted hover:text-ink">{RESUME_T.restart[locale]}</button>
          </div>
        </div>
      )}

      <div className="anim-slide mt-8" key={step.kind === "question" ? step.id : step.kind}>
        {step.kind === "occasion" && (
          <fieldset>
            <legend className="page-title">{OCC_T.occTitle[locale]}</legend>
            <p className="page-sub">{OCC_T.occHelp[locale]}</p>
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              {occasions.map((o) => (
                <button key={o.id} type="button" aria-pressed={occ === o.id} className={choice(occ === o.id)} onClick={() => {
                  // Changer d'occasion repart de zéro pour les sujets et les réponses.
                  if (occ !== o.id) { setTopics([]); setAnswers({}); setRole(null); }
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
              className={`mt-6 block w-full rounded-[var(--radius-control)] border-2 border-line bg-surface px-4 py-3.5 text-lg disabled:opacity-50 ${!baby.trim() && !(isBaby && babyUnknown) ? "anim-field" : ""}`}
            />
            {/* « Pas encore choisi » n'a de sens que pour le prénom de bébé. */}
            {isBaby && (
              <label className="mt-4 flex items-center gap-3 text-ink-soft">
                <input type="checkbox" checked={babyUnknown} onChange={(e) => setBabyUnknown(e.target.checked)} className="size-5 accent-[var(--color-brand)]" />
                {t.babyUnknown}
              </label>
            )}
            <button type="submit" disabled={!(isBaby && babyUnknown) && !baby.trim()} className="btn btn-primary anim-cta mt-8 w-full disabled:opacity-50">{t.next}</button>
          </form>
        )}

        {step.kind === "topics" && (
          <fieldset>
            <legend className="page-title">{isBaby ? t.topicsTitle : OCC_T.topicsTitle[locale]}</legend>
            <p className="page-sub">{isBaby ? t.topicsHelp : OCC_T.topicsHelp[locale]}</p>
            {(() => {
              const all = occInfo.topics.every((id) => topics.includes(id));
              return (
                <button type="button" onClick={() => setTopics(all ? [] : [...occInfo.topics])} className="mt-3 text-sm font-semibold text-pistache hover:underline">
                  {all ? TOPICS_T.none[locale] : TOPICS_T.all[locale]}
                </button>
              );
            })()}
            {/* 3 par ligne, carte verticale : les 12 sujets tiennent dans l'écran. */}
            <div className="mt-3 grid grid-cols-3 gap-2">
              {occInfo.topics.map((id) => CATEGORIES.find((c) => c.id === id)!).map((c) => {
                const on = topics.includes(c.id);
                return (
                  // Plusieurs choix : fond bleu clair et coche, sans cadre épais (comme « Choisis tes produits »).
                  <button key={c.id} type="button" aria-pressed={on} className={`anim-press relative flex flex-col items-center gap-1 rounded-[var(--radius-control)] px-2 py-2.5 text-center transition ${on ? "bg-blush-soft" : "bg-surface hover:bg-sand/60"} ${topics.length === 0 ? "anim-signal" : ""}`} onClick={() => setTopics(on ? topics.filter((x) => x !== c.id) : [...topics, c.id])}>
                    <span aria-hidden="true" className={`absolute end-1.5 top-1.5 flex size-5 items-center justify-center rounded-md border-2 text-[0.7rem] font-bold ${on ? "border-pistache bg-pistache text-white" : "border-line-strong bg-surface"}`}>{on ? "✓" : ""}</span>
                    <img src={`/illus/${c.id}.webp`} alt="" width={44} height={44} className="size-11 shrink-0" />
                    <span className="text-sm font-semibold leading-tight">{c.name[locale]}</span>
                  </button>
                );
              })}
            </div>
            <button type="button" disabled={topics.length === 0 || pending} onClick={() => (user ? submit() : go())} className="btn btn-primary anim-cta mt-6 w-full disabled:opacity-50">{pending ? t.creating : user ? PICK_T.go[locale] : t.next}</button>
            {user && error && <p role="alert" className="mt-2 text-sm font-semibold text-danger">{error}</p>}
          </fieldset>
        )}

        {step.kind === "question" && (() => {
          const q = QUESTIONS.find((x) => x.id === step.id)!;
          // Anniversaire : « Fille ou garçon ? » suit l'âge déjà choisi (icônes enfant, ado, adulte ; « Femme ou homme ? » pour un adulte).
          const birthday = occInfo.id === "anniversaire";
          const group = q.id === "sex" && birthday ? ageGroup(answers.age) : null;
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
                {q.options.filter((o) => (!o.for || o.for === (answers.babies ?? "one")) && !(q.id === "sex" && o.value === "unknown" && birthday) && !(q.id === "stage" && o.value === "born")).map((o) => (
                  <button key={o.value} type="button" aria-pressed={answers[q.id] === o.value} className={choice(answers[q.id] === o.value)} onClick={() => {
                    // Une réponse peut en donner d'autres : « Des jumeaux » dit aussi « un bébé ou deux ».
                    const next = { ...answers, [q.id]: o.value, ...o.set };
                    // Passer de jumeaux à un bébé (ou l'inverse) annule le sexe déjà choisi.
                    if (q.id === "babies" && answers.babies !== o.value) delete next.sex;
                    setAnswers(next); go();
                  }}>
                    {/* Icône 3D dans le style des avatars : /quiz/<question>-<réponse>.webp */}
                    {q.emojiOnly ? (
                      <span aria-hidden="true" className="flex size-12 shrink-0 items-center justify-center rounded-full bg-sand text-2xl">{o.emoji}</span>
                    ) : (
                      <img src={group && group !== "bebe" ? `/quiz/${q.id}-${o.value}-${group}.webp` : `/quiz/${o.icon ?? `${q.id}-${o.value}`}.webp`} alt="" width={48} height={48} className="size-12 shrink-0" />
                    )}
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
              <ul aria-busy="true" className="mt-6 grid divide-y divide-line">
                <li className="sr-only">{t.pickLoading}</li>
                {[0, 1, 2, 3, 4].map((i) => (
                  <li key={i} aria-hidden="true" className="flex items-center gap-3 py-4">
                    <Skel className="size-16 shrink-0 rounded-xl" />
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
                {/* Plusieurs sujets : des raccourcis pour aller directement à un sujet (la page est longue). */}
                {topics.length > 1 && (
                  <nav ref={tabsRef} aria-label={t.pickTitle} className="sticky top-14 z-20 -mx-4 mt-4 flex gap-2 overflow-x-auto border-b border-line bg-canvas/95 px-4 py-2.5 backdrop-blur lg:top-16">
                    {CATEGORIES.filter((c) => shown.some((p) => p.category === c.id)).map((c) => {
                      const n = shown.filter((p) => p.category === c.id && picked.has(p.id)).length;
                      const on = (activeTopic ?? "") === c.id;
                      return (
                        <a key={c.id} data-tab={c.id} href={`#sujet-${c.id}`} aria-current={on ? "true" : undefined}
                          onClick={(e) => { e.preventDefault(); setActiveTopic(c.id); document.getElementById(`sujet-${c.id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }); }}
                          className={`anim-press shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-colors duration-300 ${on ? "border-pistache bg-pistache text-white" : "border-line bg-surface text-ink-soft hover:border-pistache"}`}>
                          {c.emoji} {c.name[locale]}{n ? <span className={`ms-1.5 rounded-full px-1.5 text-xs transition-colors duration-300 ${on ? "bg-white text-pistache" : "bg-pistache text-white"}`}>{n}</span> : null}
                        </a>
                      );
                    })}
                  </nav>
                )}
                {CATEGORIES.filter((c) => shown.some((p) => p.category === c.id)).map((c) => (
                  <section key={c.id} id={`sujet-${c.id}`} className="mt-6 scroll-mt-32">
                    {topics.length > 1 && <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">{c.name[locale]}</h3>}
                    <ul className="grid grid-cols-[minmax(0,1fr)] divide-y divide-line">
                      {shown.filter((p) => p.category === c.id).map((p) => {
                        const on = picked.has(p.id);
                        const ms = chosenOf(p);
                        const m = ms[0];
                        return (
                          <li key={p.id} className="-mx-4 py-4 sm:mx-0">
                            <label className="flex cursor-pointer items-center gap-3 px-4 sm:px-0">
                              <input type="checkbox" checked={on} onChange={() => { const n = new Set(picked); if (on) n.delete(p.id); else n.add(p.id); setPicked(n); }} className="peer sr-only" />
                              {/* Une ligne par produit (El Mehdi, 2026-11-23) : petite photo (le modèle choisi, sinon un modèle des boutiques), les modèles s'ouvrent avec « Voir les modèles ». */}
                              {(m?.image || p.samples?.[0]?.image) && (
                                <img src={(m?.image || p.samples?.[0]?.image)!} alt="" loading="lazy" width="64" height="64" className={`size-16 shrink-0 rounded-xl border border-line bg-white object-contain transition-opacity ${on ? "" : "opacity-50"}`} />
                              )}
                              <span className={`min-w-0 flex-1 transition-opacity ${on ? "" : "opacity-70"}`}>
                                {m ? (
                                  <>
                                    <span className="block text-xs font-semibold text-muted">{shortName(p, locale)}</span>
                                    <span className="line-clamp-2 font-semibold leading-snug">{ms.length > 1 ? fill(PICK_T.nModels[locale], { n: ms.length }) : m.name[locale]}</span>
                                    <span className="line-clamp-1 text-xs text-muted">{ms.length > 1 ? ms.map((x) => x.name[locale]).join(" · ") : m.brand ?? ""}</span>
                                  </>
                                ) : (
                                  <span className="block font-semibold leading-snug">{shortName(p, locale)}</span>
                                )}
                                {(p.must || !!p.models || p.qty > 1) && (
                                  <span className="mt-0.5 flex flex-wrap items-center gap-x-3 text-sm">
                                    {p.qty > 1 && <span className="text-muted">{fill(PICK_T.qty[locale], { n: p.qty })}</span>}
                                    {p.must && <span className="font-medium text-sun">★ {t.pickMust}</span>}
                                    {!!p.models && (
                                      <button type="button" onClick={(e) => { e.preventDefault(); setPicking(p); }}
                                        className="whitespace-nowrap font-semibold text-pistache hover:underline">
                                        {fill(PICK_T.models[locale], { n: p.models })} ›
                                      </button>
                                    )}
                                  </span>
                                )}
                              </span>
                              <span aria-hidden="true" className={`flex size-6 shrink-0 items-center justify-center rounded-md border-2 text-sm font-bold peer-focus-visible:ring-2 peer-focus-visible:ring-pistache/40 ${on ? "border-pistache bg-pistache text-white" : "border-line-strong bg-surface"}`}>{on ? "✓" : ""}</span>
                            </label>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                ))}
                {picking && (
                  <ModelPicker locale={locale} type={picking.id} title={picking.name[locale]} selected={chosenOf(picking).map((x) => x.id)} onClose={() => setPicking(null)}
                    onPick={(m) => toggleModel(picking, m)} />
                )}
                <div className="sticky bottom-0 -mx-4 mt-6 border-t border-line bg-canvas/90 px-4 py-3 backdrop-blur">
                  <button
                    type="button"
                    disabled={picked.size === 0 || pending}
                    onClick={() => (user ? submit() : go())}
                    className="btn btn-primary anim-cta w-full disabled:opacity-50"
                  >
                    {pending ? t.creating : picked.size === 0 ? t.pickNone : <>{PICK_T.go[locale]} <span className="font-normal opacity-90">· {fill(pickedCount > 1 ? PICK_T.countMany[locale] : PICK_T.count[locale], { n: pickedCount })}</span></>}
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
                <button type="submit" disabled={pending} className="btn btn-primary anim-cta mt-8 w-full disabled:opacity-50">
                  {pending ? t.creating : t.create}
                </button>
              </form>
            ) : (
              <>
                <h2 className="page-title">{t.meTitle}</h2>
                <p className="page-sub">{t.meHelp}</p>
                <div className="mt-6">
                  {pending ? <p className="py-8 text-center font-semibold text-ink-soft">{t.creating}</p> : <AuthPanel guide locale={locale} role={isBaby ? role : null} onDone={() => { setJoined(true); submit(); }} />}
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
