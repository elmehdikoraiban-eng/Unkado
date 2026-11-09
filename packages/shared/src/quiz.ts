import type { Text } from "./locales";

/** Réponses du questionnaire. Chaque clé correspond à une question ; les valeurs sont courtes pour tenir dans l'adresse. */
export type Answers = {
  stage: "t1" | "t2" | "t3" | "born";
  /** Anniversaire : l'âge que l'enfant va fêter. */
  age: "a1" | "a2" | "a3" | "a4" | "ado" | "adulte" | "a30" | "a40" | "a50" | "a60" | "a70" | "a80" | "a90";
  first: "yes" | "no";
  babies: "one" | "twins";
  sex: "girl" | "boy" | "girls" | "boys" | "mixed" | "unknown";
  season: "summer" | "winter" | "mid";
  region: "coast" | "hot" | "cold";
  home: "lift" | "stairs" | "house";
  car: "yes" | "no";
  feeding: "breast" | "bottle" | "mixed" | "unsure";
  sleep: "parents" | "cosleep" | "room";
  diapers: "disposable" | "cloth" | "both";
  budget: "essentiel" | "confort" | "premium";
  prefs: Array<"natural" | "local" | "secondhand" | "sbou3" | "anniversaire">;
};

export type QuestionId = keyof Answers;

/** `for` : l'option ne s'affiche que pour un bébé seul ou pour des jumeaux. */
export type Option = { value: string; label: Text; hint?: Text; emoji: string; for?: "one" | "twins" };

export type Question = {
  id: QuestionId;
  title: Text;
  help?: Text;
  multiple?: boolean;
  options: Option[];
};

export const QUESTIONS: Question[] = [
  {
    id: "stage",
    title: { fr: "Où en êtes-vous ?", en: "Where are you at?", ar: "فين وصلتي؟" },
    options: [
      { value: "t1", emoji: "🌱", label: { fr: "1er au 3e mois de grossesse", en: "Months 1 to 3 of pregnancy", ar: "من الشهر 1 حتى لـ 3 ديال الحمل" } },
      { value: "t2", emoji: "🌷", label: { fr: "4e au 6e mois", en: "Months 4 to 6", ar: "من الشهر 4 حتى لـ 6" } },
      { value: "t3", emoji: "🤰", label: { fr: "7e au 9e mois", en: "Months 7 to 9", ar: "من الشهر 7 حتى لـ 9" } },
      { value: "born", emoji: "👶", label: { fr: "Bébé est déjà né", en: "Baby is already here", ar: "البيبي ديجا تزاد" } },
    ],
  },
  {
    id: "age",
    title: { fr: "Quel anniversaire fête-t-on ?", en: "Which birthday are we celebrating?", ar: "شحال غادي يكمّل فهاد عيد الميلاد؟" },
    options: [
      { value: "a1", emoji: "🎂", label: { fr: "1 an", en: "1 year", ar: "عام" }, hint: { fr: "Le tout premier anniversaire", en: "The very first birthday", ar: "أول عيد ميلاد" } },
      { value: "a2", emoji: "🧸", label: { fr: "2 ans", en: "2 years", ar: "عامين" }, hint: { fr: "Tout-petit", en: "Toddler", ar: "صغير بزاف" } },
      { value: "a3", emoji: "🎁", label: { fr: "3 à 5 ans", en: "3 to 5 years", ar: "من 3 حتى لـ 5 سنين" }, hint: { fr: "Âge de la maternelle", en: "Preschool age", ar: "عمر الروض" } },
      { value: "a4", emoji: "🚲", label: { fr: "6 à 12 ans", en: "6 to 12 years", ar: "من 6 حتى لـ 12 عام" }, hint: { fr: "Âge de l’école primaire", en: "Primary school age", ar: "عمر الابتدائي" } },
      { value: "ado", emoji: "🎧", label: { fr: "13 à 17 ans", en: "13 to 17 years", ar: "من 13 حتى لـ 17 عام" }, hint: { fr: "Ado, collège et lycée", en: "Teen, secondary school", ar: "مراهق، الإعدادي والثانوي" } },
      { value: "adulte", emoji: "🥂", label: { fr: "18 à 29 ans", en: "18 to 29 years", ar: "من 18 حتى لـ 29 عام" }, hint: { fr: "Jeune adulte", en: "Young adult", ar: "شاب" } },
      { value: "a30", emoji: "🎉", label: { fr: "La trentaine", en: "Thirties", ar: "الثلاثينات" }, hint: { fr: "30 à 39 ans", en: "30 to 39", ar: "من 30 حتى لـ 39 عام" } },
      { value: "a40", emoji: "🎉", label: { fr: "La quarantaine", en: "Forties", ar: "الأربعينات" }, hint: { fr: "40 à 49 ans", en: "40 to 49", ar: "من 40 حتى لـ 49 عام" } },
      { value: "a50", emoji: "🎉", label: { fr: "La cinquantaine", en: "Fifties", ar: "الخمسينات" }, hint: { fr: "50 à 59 ans", en: "50 to 59", ar: "من 50 حتى لـ 59 عام" } },
      { value: "a60", emoji: "🎉", label: { fr: "La soixantaine", en: "Sixties", ar: "الستينات" }, hint: { fr: "60 à 69 ans", en: "60 to 69", ar: "من 60 حتى لـ 69 عام" } },
      { value: "a70", emoji: "🎉", label: { fr: "La soixante-dizaine", en: "Seventies", ar: "السبعينات" }, hint: { fr: "70 à 79 ans", en: "70 to 79", ar: "من 70 حتى لـ 79 عام" } },
      { value: "a80", emoji: "🎉", label: { fr: "Les quatre-vingts ans", en: "Eighties", ar: "الثمانينات" }, hint: { fr: "80 à 89 ans", en: "80 to 89", ar: "من 80 حتى لـ 89 عام" } },
      { value: "a90", emoji: "🎉", label: { fr: "90 ans et plus", en: "90 and over", ar: "90 عام ولا كثر" }, hint: { fr: "Un très bel âge", en: "A wonderful age", ar: "عمر زوين بزاف" } },
    ],
  },
  {
    id: "first",
    title: { fr: "Est-ce votre premier bébé ?", en: "Is this your first baby?", ar: "واش هادا أول بيبي ليك؟" },
    help: {
      fr: "Si vous avez déjà des enfants, on met à part ce que vous avez peut-être déjà.",
      en: "If you already have children, we set aside what you may already own.",
      ar: "إلا عندك ولاد، غادي نحطّو بوحدهم الحوايج اللي يقدر يكونو ديجا عندك.",
    },
    options: [
      { value: "yes", emoji: "✨", label: { fr: "Oui, c'est le premier", en: "Yes, it's our first", ar: "إيه، هادا الأول" } },
      { value: "no", emoji: "👧", label: { fr: "Non, nous avons déjà des enfants", en: "No, we already have children", ar: "لا، عندنا ديجا الولاد" } },
    ],
  },
  {
    id: "babies",
    title: { fr: "Un bébé ou des jumeaux ?", en: "One baby or twins?", ar: "بيبي واحد ولا توأم؟" },
    options: [
      { value: "one", emoji: "👶", label: { fr: "Un bébé", en: "One baby", ar: "بيبي واحد" } },
      { value: "twins", emoji: "👶👶", label: { fr: "Des jumeaux", en: "Twins", ar: "توأم" } },
    ],
  },
  {
    id: "sex",
    title: { fr: "Fille ou garçon ?", en: "Girl or boy?", ar: "بنت ولا ولد؟" },
    options: [
      { value: "girl", for: "one", emoji: "👧", label: { fr: "Une fille", en: "A girl", ar: "بنت" } },
      { value: "boy", for: "one", emoji: "👦", label: { fr: "Un garçon", en: "A boy", ar: "ولد" } },
      { value: "girls", for: "twins", emoji: "👧👧", label: { fr: "Deux filles", en: "Two girls", ar: "جوج بنات" } },
      { value: "boys", for: "twins", emoji: "👦👦", label: { fr: "Deux garçons", en: "Two boys", ar: "جوج ولاد" } },
      { value: "mixed", for: "twins", emoji: "👧👦", label: { fr: "Une fille et un garçon", en: "A girl and a boy", ar: "بنت وولد" } },
      { value: "unknown", emoji: "🤍", label: { fr: "On ne sait pas encore", en: "We don't know yet", ar: "مازال ما عرفناش" }, hint: { fr: "Ou c'est la surprise !", en: "Or it's a surprise!", ar: "ولا بغيناها مفاجأة!" } },
    ],
  },
  {
    id: "season",
    title: { fr: "Bébé naît à quelle saison ?", en: "Which season is baby due?", ar: "البيبي غادي يتزاد فأشمن فصل؟" },
    help: {
      fr: "Les premiers vêtements et le couchage dépendent beaucoup de la chaleur.",
      en: "First clothes and bedding depend a lot on the heat.",
      ar: "الحوايج الأولى والنعاس كيتبدلو بزاف على حساب السخانة.",
    },
    options: [
      { value: "summer", emoji: "☀️", label: { fr: "Été (juin à septembre)", en: "Summer (June to September)", ar: "الصيف (من يونيو حتى لشتنبر)" } },
      { value: "winter", emoji: "❄️", label: { fr: "Hiver (décembre à février)", en: "Winter (December to February)", ar: "الشتا (من دجنبر حتى لفبراير)" } },
      { value: "mid", emoji: "🍃", label: { fr: "Printemps ou automne", en: "Spring or autumn", ar: "الربيع ولا الخريف" } },
    ],
  },
  {
    id: "region",
    title: { fr: "Vous habitez où ?", en: "Where do you live?", ar: "فين ساكنة؟" },
    options: [
      { value: "coast", emoji: "🌊", label: { fr: "Sur la côte", en: "On the coast", ar: "على البحر" }, hint: { fr: "Casablanca, Rabat, Tanger, Agadir…", en: "Casablanca, Rabat, Tangier, Agadir…", ar: "كازا، الرباط، طنجة، أكادير…" } },
      { value: "hot", emoji: "🔥", label: { fr: "À l'intérieur, étés très chauds", en: "Inland, very hot summers", ar: "فالداخل، الصيف سخون بزاف" }, hint: { fr: "Marrakech, Fès, Meknès, Oujda…", en: "Marrakech, Fez, Meknes, Oujda…", ar: "مراكش، فاس، مكناس، وجدة…" } },
      { value: "cold", emoji: "🏔️", label: { fr: "En montagne, hivers froids", en: "In the mountains, cold winters", ar: "فالجبل، الشتا باردة" }, hint: { fr: "Ifrane, Azrou, Khénifra…", en: "Ifrane, Azrou, Khenifra…", ar: "إفران، أزرو، خنيفرة…" } },
    ],
  },
  {
    id: "home",
    title: { fr: "Votre logement ?", en: "Your home?", ar: "الدار ديالك؟" },
    help: {
      fr: "Cela décide du type de poussette et de l'utilité d'un porte-bébé.",
      en: "This decides the kind of stroller and how useful a baby carrier is.",
      ar: "هادشي كيحدد نوع الكروسة وواش الحمّالة غادي تنفعك.",
    },
    options: [
      { value: "lift", emoji: "🛗", label: { fr: "Appartement avec ascenseur", en: "Flat with a lift", ar: "أبارتمان فيه أسانسور" } },
      { value: "stairs", emoji: "🪜", label: { fr: "Appartement sans ascenseur", en: "Flat without a lift", ar: "أبارتمان بلا أسانسور" } },
      { value: "house", emoji: "🏡", label: { fr: "Maison ou villa", en: "House or villa", ar: "دار ولا فيلا" } },
    ],
  },
  {
    id: "car",
    title: { fr: "Vous avez une voiture ?", en: "Do you have a car?", ar: "عندكم طوموبيل؟" },
    options: [
      { value: "yes", emoji: "🚗", label: { fr: "Oui", en: "Yes", ar: "إيه" } },
      { value: "no", emoji: "🚕", label: { fr: "Non, plutôt taxi ou transports", en: "No, mostly taxi or public transport", ar: "لا، كنستعملو الطاكسي ولا الطوبيس" } },
    ],
  },
  {
    id: "feeding",
    title: { fr: "Comment pensez-vous nourrir bébé ?", en: "How do you plan to feed baby?", ar: "كيفاش ناوية توكّلي البيبي؟" },
    help: {
      fr: "Aucune bonne ou mauvaise réponse : la liste s'adapte, et vous pourrez changer d'avis.",
      en: "No right or wrong answer: the list adapts, and you can change your mind.",
      ar: "ما كاين لا صحيح لا غلط: الليستة كتبدل معاك، وتقدري تبدلي رأيك.",
    },
    options: [
      { value: "breast", emoji: "🤱", label: { fr: "Allaitement", en: "Breastfeeding", ar: "الرضاعة الطبيعية" } },
      { value: "bottle", emoji: "🍼", label: { fr: "Biberon", en: "Bottle", ar: "البيبرون" } },
      { value: "mixed", emoji: "🔄", label: { fr: "Les deux", en: "Both", ar: "بجوج" } },
      { value: "unsure", emoji: "🤔", label: { fr: "Pas encore décidé", en: "Not decided yet", ar: "باقي ما قررت" } },
    ],
  },
  {
    id: "sleep",
    title: { fr: "Où dormira bébé les premiers mois ?", en: "Where will baby sleep at first?", ar: "فين غادي ينعس البيبي فالشهور الأولى؟" },
    options: [
      { value: "parents", emoji: "🛏️", label: { fr: "Dans un berceau, dans notre chambre", en: "In a crib, in our room", ar: "فبيرسو، فالبيت ديالنا" } },
      { value: "cosleep", emoji: "🤍", label: { fr: "Dans un lit cododo collé au nôtre", en: "In a bedside sleeper next to our bed", ar: "فناموسية لاصقة مع الناموسية ديالنا" } },
      { value: "room", emoji: "🧸", label: { fr: "Dans sa propre chambre", en: "In their own room", ar: "فالبيت ديالو" } },
    ],
  },
  {
    id: "diapers",
    title: { fr: "Quelles couches ?", en: "Which nappies?", ar: "أشمن ليكوش؟" },
    options: [
      { value: "disposable", emoji: "📦", label: { fr: "Jetables", en: "Disposable", ar: "ديال مرة وحدة" } },
      { value: "cloth", emoji: "🌿", label: { fr: "Lavables", en: "Cloth", ar: "اللي كيتغسلو" } },
      { value: "both", emoji: "⚖️", label: { fr: "Un peu des deux", en: "A bit of both", ar: "شوية من هادي وشوية من هادي" } },
    ],
  },
  {
    id: "budget",
    title: { fr: "Quel budget pour l'ensemble ?", en: "What budget overall?", ar: "شحال الميزانية فالمجموع؟" },
    help: {
      fr: "Les prix sont indicatifs, en dirhams. Vous pourrez changer de niveau sur votre liste.",
      en: "Prices are indicative, in dirhams. You can switch level on your list.",
      ar: "الأثمنة تقريبية بالدرهم. تقدري تبدلي المستوى فالليستة ديالك.",
    },
    options: [
      { value: "essentiel", emoji: "💚", label: { fr: "Essentiel", en: "Essential", ar: "الأساسي" }, hint: { fr: "L'utile, au meilleur prix", en: "What's useful, at the best price", ar: "الضروري، بأحسن ثمن" } },
      { value: "confort", emoji: "💛", label: { fr: "Confort", en: "Comfort", ar: "الراحة" }, hint: { fr: "Des marques reconnues, bon rapport qualité-prix", en: "Trusted brands, good value", ar: "ماركات معروفة، جودة مزيانة بثمن معقول" } },
      { value: "premium", emoji: "💜", label: { fr: "Premium", en: "Premium", ar: "بريميوم" }, hint: { fr: "Le haut de gamme", en: "Top of the range", ar: "الحاجة الراقية" } },
    ],
  },
  {
    id: "prefs",
    multiple: true,
    title: { fr: "Ce qui compte aussi pour vous", en: "What else matters to you", ar: "شنو اللي مهم ليك حتى هو" },
    help: { fr: "Plusieurs choix possibles, ou aucun.", en: "Pick several, or none.", ar: "تقدري تختاري بزاف، ولا والو." },
    options: [
      { value: "natural", emoji: "🌼", label: { fr: "Des soins aux formules simples", en: "Simple-formula care products", ar: "منتوجات العناية بتركيبة بسيطة" } },
      { value: "local", emoji: "🇲🇦", label: { fr: "Des créations marocaines", en: "Moroccan-made items", ar: "صناعة مغربية" } },
      { value: "secondhand", emoji: "♻️", label: { fr: "La seconde main pour les gros articles", en: "Second-hand for big items", ar: "المستعمل للحوايج الكبار" } },
      { value: "sbou3", emoji: "🎉", label: { fr: "Préparer le Sbou3", en: "Preparing the Sbou3 (naming party)", ar: "نوجّد للسبوع" } },
    ],
  },
];

const ORDER: QuestionId[] = QUESTIONS.map((q) => q.id);

/** Encode les réponses dans une chaîne courte, lisible dans l'adresse (« t3-yes-one-… »). */
export function encodeAnswers(a: Answers): string {
  return ORDER.map((id) => (id === "prefs" ? a.prefs.join(".") || "_" : a[id])).join("-");
}

export function decodeAnswers(raw: string | null | undefined): Answers | null {
  if (!raw) return null;
  const parts = raw.split("-");
  if (parts.length !== ORDER.length) return null;
  const out: Record<string, unknown> = {};
  for (let i = 0; i < ORDER.length; i++) {
    const q = QUESTIONS[i];
    const allowed = q.options.map((o) => o.value);
    if (q.multiple) {
      const values = parts[i] === "_" ? [] : parts[i].split(".");
      if (!values.every((v) => allowed.includes(v))) return null;
      out[q.id] = [...new Set(values)];
    } else {
      if (!allowed.includes(parts[i])) return null;
      out[q.id] = parts[i];
    }
  }
  return out as Answers;
}
