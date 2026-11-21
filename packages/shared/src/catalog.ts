import type { Text } from "./locales";
import type { Answers } from "./quiz";
import { GIFT_ITEMS } from "./gifts";

export type Tier = "essentiel" | "confort" | "premium";
export const TIERS: Tier[] = ["essentiel", "confort", "premium"];

export type Priority = "must" | "useful" | "bonus";

export type Shop = "supermarche" | "parapharmacie" | "boutique" | "enligne" | "artisan";

export type CategoryId =
  | "valise"
  | "sommeil"
  | "repas"
  | "change"
  | "soins"
  | "vetements"
  | "sorties"
  | "sante"
  | "eveil"
  | "maman"
  | "sbou3"
  | "anniversaire"
  // Autres occasions (mariage, crémaillère, anniversaire adulte, Aïd, diplôme…).
  | "cuisine"
  | "table"
  | "linge"
  | "salon"
  | "voyage"
  | "perso"
  | "aid"
  | "etudes"
  | "electromenager"
  | "bricolage";

export type Category = { id: CategoryId; emoji: string; name: Text; intro: Text };

/** Sujets des listes de naissance (les 12 de départ) ; les autres servent aux autres occasions. */
export const BABY_TOPICS: CategoryId[] = ["valise", "sommeil", "repas", "change", "soins", "vetements", "sorties", "sante", "eveil", "maman", "sbou3", "anniversaire"];

export const CATEGORIES: Category[] = [
  { id: "valise", emoji: "🧳", name: { fr: "Valise maternité", en: "Hospital bag", ar: "حقيبة الولادة" }, intro: { fr: "À préparer vers le 7e mois, pour la clinique ou l'hôpital.", en: "To pack around month 7, for the clinic or hospital.", ar: "جهّزيها تقريبًا في الشهر السابع، للمصحة أو المستشفى." } },
  { id: "sommeil", emoji: "🌙", name: { fr: "Sommeil", en: "Sleep", ar: "النوم" }, intro: { fr: "Un couchage sûr : matelas ferme, rien d'autre dans le lit.", en: "Safe sleep: a firm mattress and nothing else in the bed.", ar: "نوم آمن: فراش متين، ولا شيء آخر في السرير." } },
  { id: "repas", emoji: "🍼", name: { fr: "Repas", en: "Feeding", ar: "التغذية" }, intro: { fr: "Adapté à votre choix d'allaitement ou de biberon.", en: "Matched to your breastfeeding or bottle choice.", ar: "حسب اختيارك: الرضاعة الطبيعية أو بالقنينة." } },
  { id: "change", emoji: "🧷", name: { fr: "Change et toilette", en: "Changing and bath", ar: "تغيير الحفاض والاستحمام" }, intro: { fr: "Bébé se change 8 à 10 fois par jour au début.", en: "Newborns need changing 8 to 10 times a day.", ar: "يُغيَّر حفاض المولود من 8 إلى 10 مرات يوميًا في البداية." } },
  { id: "soins", emoji: "🧴", name: { fr: "Soins bébé", en: "Baby care", ar: "العناية بالمولود" }, intro: { fr: "Peu de produits, aux formules douces, souvent en parapharmacie.", en: "Few products, gentle formulas, often from a pharmacy.", ar: "منتجات قليلة، بتركيبة لطيفة، غالبًا من الصيدلية شبه الطبية." } },
  { id: "vetements", emoji: "👕", name: { fr: "Vêtements", en: "Clothes", ar: "المنتجات" }, intro: { fr: "Bébé grandit vite : peu de taille naissance, plus de taille 1 mois.", en: "Babies grow fast: few newborn sizes, more 1-month sizes.", ar: "المولود يكبر بسرعة: قليل من مقاس الولادة، وأكثر من مقاس شهر واحد." } },
  { id: "sorties", emoji: "🚼", name: { fr: "Sorties", en: "Out and about", ar: "النزهات" }, intro: { fr: "Choisis selon votre logement et vos trajets.", en: "Chosen for your home and your journeys.", ar: "مختارة حسب منزلك وتنقلاتك." } },
  { id: "sante", emoji: "🩺", name: { fr: "Santé", en: "Health", ar: "الصحة" }, intro: { fr: "La petite trousse de base. En cas de doute, appelez le pédiatre.", en: "A small basic kit. If in doubt, call the paediatrician.", ar: "العُدّة الصغيرة الأساسية. إذا شككتِ في أمر، اتصلي بطبيب الأطفال." } },
  { id: "eveil", emoji: "🧸", name: { fr: "Éveil", en: "Play", ar: "اللعب" }, intro: { fr: "Rien d'indispensable : de jolies idées de cadeaux pour la famille.", en: "Nothing essential: nice gift ideas for family.", ar: "لا شيء منها ضروري: أفكار جميلة لهدايا العائلة." } },
  { id: "maman", emoji: "💗", name: { fr: "Pour maman", en: "For mum", ar: "للأم" }, intro: { fr: "Votre confort après l'accouchement compte aussi.", en: "Your comfort after the birth matters too.", ar: "راحتك بعد الولادة مهمة أيضًا." } },
  { id: "sbou3", emoji: "🎉", name: { fr: "Sbou3", en: "Sbou3", ar: "السبوع" }, intro: { fr: "Pour la fête du septième jour, si vous la célébrez.", en: "For the seventh-day naming party, if you celebrate it.", ar: "لحفل اليوم السابع، إن كنتِ ستقيمينه." } },
  { id: "anniversaire", emoji: "🎂", name: { fr: "Anniversaire", en: "Birthday", ar: "عيد الميلاد" }, intro: { fr: "Le gâteau, la fête et les cadeaux que la famille peut offrir.", en: "The cake, the party and gifts the family can give.", ar: "الكعكة، الحفل والهدايا التي يمكن للعائلة تقديمها." } },
  { id: "cuisine", emoji: "🍳", name: { fr: "Cuisine", en: "Kitchen", ar: "المطبخ" }, intro: { fr: "De quoi cuisiner au quotidien et pour les grandes tablées.", en: "Everything to cook every day and for big family meals.", ar: "للطبخ اليومي وللولائم الكبيرة." } },
  { id: "table", emoji: "🍽️", name: { fr: "Art de la table", en: "Tableware", ar: "المائدة" }, intro: { fr: "Service, verres et théière pour recevoir.", en: "Plates, glasses and teapot to host guests.", ar: "الأطباق والكؤوس وإبريق الشاي لاستقبال الضيوف." } },
  { id: "linge", emoji: "🛏️", name: { fr: "Linge de maison", en: "Home linen", ar: "المفروشات والمناشف" }, intro: { fr: "Draps, couettes et serviettes.", en: "Sheets, duvets and towels.", ar: "الشراشف والأغطية والمناشف." } },
  { id: "salon", emoji: "🛋️", name: { fr: "Salon et déco", en: "Living room", ar: "الصالون والديكور" }, intro: { fr: "Les touches qui rendent la maison chaleureuse.", en: "The touches that make a home warm.", ar: "ما يجعل المنزل دافئًا." } },
  { id: "voyage", emoji: "✈️", name: { fr: "Voyage", en: "Travel", ar: "السفر" }, intro: { fr: "Une nuit d'hôtel, une valise, une part du billet.", en: "A hotel night, a suitcase, a share of the tickets.", ar: "ليلة في فندق، حقيبة سفر، أو جزء من التذكرة." } },
  { id: "perso", emoji: "🎁", name: { fr: "Cadeaux perso", en: "Personal gifts", ar: "هدايا شخصية" }, intro: { fr: "Parfum, montre, bijou ou moment de détente.", en: "Perfume, watch, jewellery or a relaxing treat.", ar: "عطر، ساعة، مجوهرات أو لحظة استرخاء." } },
  { id: "aid", emoji: "🌙", name: { fr: "Fête de l'Aïd", en: "Eid", ar: "العيد" }, intro: { fr: "Gâteaux, tenues et jouets pour les enfants.", en: "Pastries, outfits and toys for the children.", ar: "الحلويات والملابس والألعاب للأطفال." } },
  { id: "etudes", emoji: "🎓", name: { fr: "Études et travail", en: "Study and work", ar: "الدراسة والعمل" }, intro: { fr: "Pour bien démarrer après le diplôme.", en: "To get off to a good start after graduating.", ar: "لبداية جيدة بعد التخرج." } },
  { id: "electromenager", emoji: "🔌", name: { fr: "Électroménager", en: "Appliances", ar: "الأجهزة الكهربائية" }, intro: { fr: "Les appareils qui simplifient la vie dans la nouvelle maison.", en: "The appliances that make life easier in the new home.", ar: "الأجهزة التي تسهّل الحياة في المنزل الجديد." } },
  { id: "bricolage", emoji: "🧰", name: { fr: "Bricolage et jardin", en: "DIY and garden", ar: "الأعمال اليدوية والحديقة" }, intro: { fr: "Pour bricoler, s’installer et profiter du jardin ou de la terrasse.", en: "To fix things, settle in and enjoy the garden or terrace.", ar: "للإصلاحات والاستقرار والاستمتاع بالحديقة أو السطح." } },
];

export type Item = {
  id: string;
  category: CategoryId;
  emoji: string;
  name: Text;
  why: Text;
  priority: Priority;
  /** Prix unitaire indicatif en MAD, par niveau : Essentiel, Confort, Premium. */
  price: [number, number, number];
  /** Exemples de marques ou de types par niveau (disponibilité à vérifier). */
  examples?: [string, string, string];
  where: Shop[];
  /** Article qu'une famille qui a déjà des enfants possède souvent. */
  reusable?: boolean;
  /** Gros article qu'on trouve facilement en seconde main. Jamais un siège auto ni un matelas. */
  secondhandOk?: boolean;
  /** Quantité de base pour un bébé. */
  qty?: number;
  /** La quantité double pour des jumeaux. */
  perBaby?: boolean;
  /** Article retenu seulement si la condition est vraie. */
  when?: (a: Answers) => boolean;
  /** Ajuste la priorité selon les réponses. */
  priorityFor?: (a: Answers) => Priority;
  /** Ajuste la quantité de base selon les réponses. */
  qtyFor?: (a: Answers) => number;
  /** Illustration de départ du produit (remplacée par une photo depuis l'admin). */
  image?: string;
  /** Style de l'article : coché d'avance si la personne choisit ce style, pas si elle choisit l'autre. */
  style?: "trad" | "modern";
  /** Article de base d'une maison : pas coché d'avance quand on est « déjà installés ». */
  basic?: boolean;
  /** Coché d'avance ou non selon les réponses (sinon : les indispensables). */
  preFor?: (a: Answers) => boolean | undefined;
};

const breast = (a: Answers) => a.feeding === "breast" || a.feeding === "mixed" || a.feeding === "unsure";
const bottle = (a: Answers) => a.feeding === "bottle" || a.feeding === "mixed";
const warm = (a: Answers) => a.season === "summer" || (a.region === "hot" && a.season !== "winter");
const coldish = (a: Answers) => a.season === "winter" || a.region === "cold";
const beforeBirth = (a: Answers) => a.stage !== "born";
/** Anniversaire d'un enfant (jusqu'à 12 ans) : jouets, tenue, vélo… ; pas pour un ado ou un adulte. */
const isChild = (a: Answers) => a.age === "a1" || a.age === "a2" || a.age === "a3" || a.age === "a4";

const BABY_ITEMS: Item[] = [
  // ——— Valise maternité ———
  { id: "valise-pyjamas-bebe", category: "valise", emoji: "👶", priority: "must", qty: 3, perBaby: true, when: beforeBirth, price: [40, 70, 130], where: ["supermarche", "boutique"],
    name: { fr: "Pyjamas taille naissance pour la valise", en: "Newborn sleepsuits for the bag", ar: "بيجامات بمقاس الولادة للحقيبة" },
    why: { fr: "Un par jour de séjour, plus un de rechange.", en: "One per day of stay, plus a spare.", ar: "واحدة لكل يوم، وأخرى احتياطية." } },
  { id: "valise-chemises", category: "valise", emoji: "👘", priority: "must", qty: 2, when: beforeBirth, price: [80, 150, 300], where: ["supermarche", "boutique"],
    name: { fr: "Chemises de nuit ou pyjamas ouverts devant", en: "Front-opening nightdresses or pyjamas", ar: "قمصان نوم أو بيجامات تُفتح من الأمام" },
    why: { fr: "Pratiques pour l'allaitement et les examens.", en: "Handy for feeding and check-ups.", ar: "سهلة للرضاعة وللفحوصات." } },
  { id: "valise-serviettes", category: "valise", emoji: "🩹", priority: "must", qty: 2, when: beforeBirth, price: [25, 40, 60], where: ["supermarche", "parapharmacie"],
    name: { fr: "Serviettes hygiéniques spéciales maternité (paquets)", en: "Maternity pads (packs)", ar: "فوط خاصة بالولادة (عبوات)" },
    why: { fr: "Plus longues et absorbantes que les serviettes classiques.", en: "Longer and more absorbent than regular pads.", ar: "أطول وأكثر امتصاصًا من العادية." } },
  { id: "valise-culottes", category: "valise", emoji: "🩲", priority: "must", qty: 1, when: beforeBirth, price: [40, 70, 110], where: ["parapharmacie", "supermarche"],
    name: { fr: "Culottes jetables ou filet (lot)", en: "Disposable or mesh underwear (pack)", ar: "سراويل داخلية للاستعمال مرة واحدة (عبوة)" },
    why: { fr: "Pour les premiers jours après l'accouchement.", en: "For the first days after the birth.", ar: "للأيام الأولى بعد الولادة." } },
  { id: "valise-trousse", category: "valise", emoji: "🪥", priority: "useful", qty: 1, when: beforeBirth, price: [60, 120, 250], where: ["supermarche", "parapharmacie"],
    name: { fr: "Trousse de toilette maman", en: "Mum's toiletry bag", ar: "حقيبة نظافة الأم ومستحضراتها" },
    why: { fr: "Brosse à dents, gel douche doux, brumisateur, élastiques.", en: "Toothbrush, gentle shower gel, face mist, hair ties.", ar: "فرشاة الأسنان، جل استحمام لطيف، رذاذ ماء، رباط الشعر." } },
  { id: "valise-documents", category: "valise", emoji: "📁", priority: "must", qty: 1, when: beforeBirth, price: [0, 0, 0], where: [],
    name: { fr: "Pochette documents : CIN, carnet de suivi, analyses, assurance", en: "Document folder: ID, pregnancy record, tests, insurance", ar: "ملف الوثائق: البطاقة، دفتر الحمل، التحاليل، التأمين" },
    why: { fr: "À garder dans la valise : la clinique la demandera à l'arrivée.", en: "Keep it in the bag: the clinic will ask at arrival.", ar: "احتفظي به في الحقيبة: ستطلبه المصحة عند وصولك." } },

  // ——— Sommeil ———
  { id: "berceau", category: "sommeil", emoji: "🛏️", priority: "must", perBaby: true, reusable: true, secondhandOk: true, when: (a) => a.sleep === "parents", price: [700, 1500, 3200], examples: ["Berceau simple en bois", "Berceau à roulettes", "Berceau design"], where: ["boutique", "enligne", "artisan"],
    name: { fr: "Berceau", en: "Crib", ar: "سرير هزّاز صغير" },
    why: { fr: "Bébé dort près de vous les six premiers mois, dans son propre couchage.", en: "Baby sleeps near you for the first six months, in their own bed.", ar: "ينام المولود بجانبك في الأشهر الستة الأولى، في سريره الخاص." } },
  { id: "cododo", category: "sommeil", emoji: "🤍", priority: "must", perBaby: true, reusable: true, secondhandOk: true, when: (a) => a.sleep === "cosleep", price: [900, 1800, 3500], examples: ["Lit cododo pliant", "Chicco Next2Me", "Lit cododo évolutif"], where: ["boutique", "enligne"],
    name: { fr: "Lit cododo", en: "Bedside sleeper", ar: "سرير ملاصق (cododo)" },
    why: { fr: "Bébé tout près pour les tétées de nuit, mais dans son propre espace.", en: "Baby close for night feeds, but in their own space.", ar: "المولود قريب منك في رضاعات الليل، لكن في مكانه الخاص." } },
  { id: "lit-barreaux", category: "sommeil", emoji: "🧸", priority: "must", perBaby: true, reusable: true, secondhandOk: true, when: (a) => a.sleep === "room", price: [900, 1900, 4500], examples: ["Lit 60x120 en bois", "Lit évolutif", "Lit design"], where: ["boutique", "enligne", "artisan"],
    name: { fr: "Lit à barreaux 60 × 120", en: "Cot 60 × 120", ar: "سرير بقضبان 60 × 120" },
    why: { fr: "Il servira jusqu'à 2 ou 3 ans.", en: "It will last until age 2 or 3.", ar: "سيخدمك حتى سنتين أو 3 سنوات." } },
  { id: "matelas", category: "sommeil", emoji: "▭", priority: "must", perBaby: true, price: [300, 600, 1200], where: ["boutique", "enligne"],
    name: { fr: "Matelas neuf et ferme, à la taille du lit", en: "New firm mattress, sized to the bed", ar: "فراش جديد ومتين، على مقاس السرير" },
    why: { fr: "Toujours neuf, pour l'hygiène et la sécurité.", en: "Always new, for hygiene and safety.", ar: "دائمًا جديد، للنظافة والأمان." } },
  { id: "draps", category: "sommeil", emoji: "🧺", priority: "must", qty: 3, perBaby: true, price: [60, 110, 200], where: ["supermarche", "boutique"],
    name: { fr: "Draps housse", en: "Fitted sheets", ar: "شراشف بمطاط" },
    why: { fr: "Un sur le lit, un au lavage, un de secours.", en: "One on, one in the wash, one spare.", ar: "واحد في السرير، وواحد في الغسيل، وآخر احتياطي." } },
  { id: "gigoteuse", category: "sommeil", emoji: "🌙", priority: "must", qty: 2, perBaby: true, price: [120, 220, 400], examples: ["Gigoteuse coton", "Gigoteuse TOG adapté", "Gigoteuse coton bio"], where: ["supermarche", "boutique", "enligne"],
    qtyFor: (a) => (coldish(a) ? 3 : 2),
    name: { fr: "Gigoteuses (turbulettes)", en: "Baby sleeping bags", ar: "كيس نوم (gigoteuse)" },
    why: { fr: "Remplacent couvertures et couettes, déconseillées avant 1 an.", en: "Replace blankets and duvets, not advised before age 1.", ar: "يعوّض الغطاء واللحاف، غير الموصى بهما قبل عمر السنة." } },
  { id: "moustiquaire", category: "sommeil", emoji: "🦟", priority: "useful", perBaby: true, when: warm, price: [80, 150, 280], where: ["supermarche", "boutique"],
    name: { fr: "Moustiquaire de lit", en: "Bed mosquito net", ar: "ناموسية ضد البعوض" },
    why: { fr: "Indispensable les nuits d'été, sans produit sur la peau de bébé.", en: "A must on summer nights, with no product on baby's skin.", ar: "ضرورية في ليالي الصيف، دون وضع أي منتج على جلد المولود." } },
  { id: "babyphone", category: "sommeil", emoji: "📻", priority: "useful", reusable: true, when: (a) => a.sleep === "room" || a.home === "house", price: [300, 700, 1600], examples: ["Babyphone audio", "Babyphone vidéo", "Babyphone vidéo connecté"], where: ["boutique", "enligne"],
    priorityFor: (a) => (a.sleep === "room" ? "must" : "useful"),
    name: { fr: "Babyphone", en: "Baby monitor", ar: "جهاز مراقبة الطفل" },
    why: { fr: "Pour entendre bébé quand vous êtes dans une autre pièce.", en: "To hear baby when you're in another room.", ar: "لتسمعي المولود حين تكونين في غرفة أخرى." } },

  // ——— Repas ———
  { id: "coussin-allaitement", category: "repas", emoji: "🌙", priority: "useful", reusable: true, when: breast, price: [150, 300, 550], where: ["boutique", "enligne"],
    priorityFor: (a) => (a.babies === "twins" ? "must" : "useful"),
    name: { fr: "Coussin d'allaitement", en: "Nursing pillow", ar: "وسادة الرضاعة" },
    why: { fr: "Soulage le dos pendant les tétées, et sert aussi pendant la grossesse.", en: "Eases your back during feeds, and helps during pregnancy too.", ar: "تريح الظهر أثناء الرضاعة، وتنفع أيضًا في الحمل." } },
  { id: "coussinets", category: "repas", emoji: "⚪", priority: "must", qty: 2, when: breast, price: [45, 75, 120], where: ["parapharmacie", "supermarche"],
    name: { fr: "Coussinets d'allaitement (boîtes)", en: "Nursing pads (boxes)", ar: "وسادات الرضاعة (علب)" },
    why: { fr: "Évitent les taches de lait sur les vêtements.", en: "Prevent milk stains on clothes.", ar: "تمنع بقع الحليب على الملابس." } },
  { id: "creme-mamelons", category: "repas", emoji: "🧴", priority: "useful", when: breast, price: [70, 110, 160], examples: ["Lanoline", "Lanoline purifiée", "Baume bio"], where: ["parapharmacie"],
    name: { fr: "Crème pour mamelons (lanoline)", en: "Nipple cream (lanolin)", ar: "كريم الثدي (لانولين)" },
    why: { fr: "Apaise les crevasses des premières semaines.", en: "Soothes cracked nipples in the first weeks.", ar: "يهدّئ تشققات الأسابيع الأولى." } },
  { id: "soutien-gorge", category: "maman", emoji: "👙", priority: "must", qty: 2, when: breast, price: [90, 180, 350], where: ["supermarche", "boutique"],
    name: { fr: "Soutiens-gorge d'allaitement", en: "Nursing bras", ar: "حمّالات صدر للرضاعة" },
    why: { fr: "Achetez-les vers le 8e mois, quand la poitrine a pris sa taille.", en: "Buy them around month 8, once your size has settled.", ar: "اشتريها في الشهر الثامن، حين يأخذ الصدر مقاسه." } },
  { id: "tire-lait", category: "repas", emoji: "🫙", priority: "bonus", when: breast, price: [250, 900, 2200], examples: ["Tire-lait manuel", "Tire-lait électrique simple", "Tire-lait électrique double"], where: ["parapharmacie", "boutique"],
    priorityFor: (a) => (a.feeding === "mixed" ? "useful" : "bonus"),
    name: { fr: "Tire-lait", en: "Breast pump", ar: "شفّاط الحليب" },
    why: { fr: "Utile si vous reprenez le travail. Il se loue aussi en pharmacie.", en: "Useful if you go back to work. Pharmacies also rent them.", ar: "مفيد إذا عدتِ إلى العمل. ويمكن استئجاره أيضًا من الصيدلية." } },
  { id: "biberons", category: "repas", emoji: "🍼", priority: "must", perBaby: true, when: (a) => a.feeding !== "breast", price: [45, 100, 170], examples: ["Biberon classique", "Philips Avent / MAM", "Dr. Brown's"], where: ["parapharmacie", "supermarche", "boutique"],
    qtyFor: (a) => (a.feeding === "bottle" ? 6 : 2),
    priorityFor: (a) => (a.feeding === "unsure" ? "useful" : "must"),
    name: { fr: "Biberons", en: "Bottles", ar: "قنينات الرضاعة" },
    why: { fr: "Commencez avec des tétines premier âge, débit lent.", en: "Start with slow-flow newborn teats.", ar: "ابدئي بحلمات مقاس الولادة، التي يخرج منها الحليب ببطء." } },
  { id: "sterilisateur", category: "repas", emoji: "♨️", priority: "useful", reusable: true, when: bottle, price: [250, 650, 1300], examples: ["Stérilisateur micro-ondes", "Stérilisateur électrique", "Stérilisateur-séchoir"], where: ["parapharmacie", "boutique"],
    name: { fr: "Stérilisateur", en: "Steriliser", ar: "جهاز التعقيم" },
    why: { fr: "Une casserole d'eau bouillante fonctionne aussi au début.", en: "A pan of boiling water also works at first.", ar: "حتى قِدر ماء مغلي يكفي في البداية." } },
  { id: "goupillon", category: "repas", emoji: "🧽", priority: "must", when: bottle, price: [30, 60, 110], where: ["supermarche", "parapharmacie"],
    name: { fr: "Goupillon et égouttoir", en: "Bottle brush and drying rack", ar: "فرشاة القنينات والمجفف" },
    why: { fr: "Pour bien nettoyer biberons et tétines.", en: "To clean bottles and teats properly.", ar: "لتنظيف القنينات والحلمات جيدًا." } },
  { id: "lait", category: "repas", emoji: "🥛", priority: "must", qty: 2, perBaby: true, when: (a) => a.feeding === "bottle", price: [80, 130, 200], where: ["parapharmacie"],
    name: { fr: "Lait infantile 1er âge (boîtes)", en: "First infant formula (tins)", ar: "حليب الرضّع (علب)" },
    why: { fr: "Faites-le choisir par le pédiatre ou la maternité avant d'en acheter beaucoup.", en: "Let the paediatrician or maternity ward choose before you stock up.", ar: "دعي الطبيب أو جناح الولادة يختار قبل أن تشتري الكثير." } },
  { id: "chauffe-biberon", category: "repas", emoji: "🔥", priority: "bonus", when: bottle, price: [200, 400, 800], where: ["boutique", "parapharmacie"],
    name: { fr: "Chauffe-biberon", en: "Bottle warmer", ar: "سخّان القنينات" },
    why: { fr: "Pratique la nuit, mais un bain-marie suffit.", en: "Handy at night, but a water bath works.", ar: "عملي في الليل، لكن الماء الساخن يكفي." } },
  { id: "bavoirs", category: "repas", emoji: "🩵", priority: "useful", qty: 6, perBaby: true, price: [15, 30, 60], where: ["supermarche", "boutique"],
    name: { fr: "Bavoirs et langes en coton", en: "Bibs and muslin cloths", ar: "مرايل وقطع قطنية" },
    why: { fr: "Pour les petits renvois après le repas.", en: "For the little spit-ups after feeds.", ar: "للارتجاع البسيط بعد الرضاعة." } },

  // ——— Change et toilette ———
  { id: "couches", category: "change", emoji: "📦", priority: "must", perBaby: true, when: (a) => a.diapers !== "cloth", price: [110, 150, 190], examples: ["Molfix", "Pampers", "Pampers Premium Protection"], where: ["supermarche", "parapharmacie"],
    qtyFor: (a) => (a.diapers === "both" ? 3 : 6),
    name: { fr: "Couches taille 1 et 2 (paquets)", en: "Size 1 and 2 nappies (packs)", ar: "حفاضات مقاس 1 و 2 (عبوات)" },
    why: { fr: "Peu de taille 1 : bébé passe vite en taille 2. Testez une marque avant le gros stock.", en: "Few size 1s: babies move to size 2 fast. Test a brand before stocking up.", ar: "قليل من مقاس 1: ينتقل المولود بسرعة إلى مقاس 2. جرّبي علامة قبل التخزين." } },
  { id: "couches-lavables", category: "change", emoji: "🌿", priority: "must", perBaby: true, when: (a) => a.diapers !== "disposable", price: [900, 1600, 2800], where: ["enligne", "boutique"],
    qtyFor: () => 1,
    name: { fr: "Kit de couches lavables", en: "Cloth nappy kit", ar: "عُدّة حفاضات قابلة للغسل" },
    why: { fr: "Une vingtaine de couches avec inserts. Plus cher au départ, économique ensuite.", en: "About twenty nappies with inserts. Costlier at first, cheaper over time.", ar: "نحو عشرين حفاضًا مع الحشوات. مكلفة في البداية، ثم توفّر." } },
  { id: "lingettes", category: "change", emoji: "🧻", priority: "useful", qty: 4, perBaby: true, price: [18, 30, 45], where: ["supermarche", "parapharmacie"],
    name: { fr: "Lingettes ou cotons (paquets)", en: "Wipes or cotton pads (packs)", ar: "مناديل مبللة أو قطن (عبوات)" },
    why: { fr: "À la maison, un coton et de l'eau ou du liniment suffisent.", en: "At home, cotton with water or liniment is enough.", ar: "في المنزل، القطن مع الماء أو الليني يكفي." } },
  { id: "matelas-langer", category: "change", emoji: "🟦", priority: "useful", reusable: true, secondhandOk: true, price: [150, 450, 1600], examples: ["Matelas à langer", "Matelas + plan sur commode", "Table à langer complète"], where: ["boutique", "enligne"],
    name: { fr: "Matelas ou table à langer", en: "Changing mat or table", ar: "فرشة أو طاولة تغيير الحفاض" },
    why: { fr: "Un matelas posé sur une commode à bonne hauteur suffit souvent.", en: "A mat on a chest of drawers at the right height is often enough.", ar: "غالبًا تكفي فرشة فوق خزانة بارتفاع مناسب." } },
  { id: "baignoire", category: "change", emoji: "🛁", priority: "useful", reusable: true, secondhandOk: true, price: [100, 250, 600], where: ["supermarche", "boutique"],
    name: { fr: "Baignoire bébé", en: "Baby bath", ar: "حوض استحمام المولود" },
    why: { fr: "Un bain tous les deux ou trois jours suffit au début.", en: "A bath every two or three days is enough at first.", ar: "الاستحمام كل يومين أو ثلاثة يكفي في البداية." } },
  { id: "thermometre-bain", category: "change", emoji: "🌡️", priority: "useful", price: [30, 60, 120], where: ["supermarche", "parapharmacie"],
    name: { fr: "Thermomètre de bain", en: "Bath thermometer", ar: "مقياس حرارة ماء الاستحمام" },
    why: { fr: "L'eau du bain doit être autour de 37 °C.", en: "Bath water should be around 37 °C.", ar: "يجب أن تكون حرارة ماء الاستحمام نحو 37 درجة." } },
  { id: "capes", category: "change", emoji: "🧖", priority: "useful", qty: 2, perBaby: true, price: [70, 130, 250], where: ["supermarche", "boutique", "artisan"],
    name: { fr: "Capes de bain", en: "Hooded towels", ar: "مناشف استحمام بقلنسوة" },
    why: { fr: "Pour garder bébé au chaud en sortant de l'eau.", en: "To keep baby warm out of the bath.", ar: "ليبقى المولود دافئًا عند خروجه من الماء." } },

  // ——— Soins ———
  { id: "liniment", category: "soins", emoji: "🧴", priority: "must", price: [50, 95, 170], examples: ["Liniment de pharmacie", "Mustela / Bioderma ABCDerm", "Liniment bio"], where: ["parapharmacie"],
    name: { fr: "Liniment oléo-calcaire", en: "Oleo-calcareous liniment", ar: "الليني (Liniment)" },
    why: { fr: "Nettoie et protège les fesses à chaque change.", en: "Cleans and protects the bottom at every change.", ar: "ينظّف ويحمي عند كل تغيير للحفاض." } },
  { id: "creme-change", category: "soins", emoji: "🍑", priority: "must", price: [45, 85, 150], examples: ["Pâte à l'eau", "Crème de change de parapharmacie", "Crème de change bio"], where: ["parapharmacie"],
    name: { fr: "Crème pour le change", en: "Nappy cream", ar: "كريم التسلّخات" },
    why: { fr: "En cas de rougeurs uniquement, pas à chaque change.", en: "Only for redness, not at every change.", ar: "فقط عند وجود احمرار، لا عند كل تغيير." } },
  { id: "gel-lavant", category: "soins", emoji: "🫧", priority: "must", price: [55, 110, 180], examples: ["Gel lavant bébé", "Mustela / Avène / Uriage", "Gel lavant bio"], where: ["parapharmacie", "supermarche"],
    name: { fr: "Gel lavant doux corps et cheveux", en: "Gentle head-to-toe wash", ar: "جل لطيف للجسم والشعر" },
    why: { fr: "Sans parfum de préférence : la peau de bébé est fine.", en: "Fragrance-free if possible: baby's skin is thin.", ar: "دون عطر إن أمكن: جلد المولود رقيق." } },
  { id: "serum-phy", category: "soins", emoji: "💧", priority: "must", qty: 2, price: [30, 40, 50], where: ["parapharmacie"],
    name: { fr: "Sérum physiologique en dosettes (boîtes)", en: "Saline solution pods (boxes)", ar: "محلول ملحي فيزيولوجي في جرعات (علب)" },
    why: { fr: "Pour le nez et les yeux, tous les jours.", en: "For nose and eyes, every day.", ar: "للأنف والعينين، يوميًا." } },
  { id: "creme-hydratante", category: "soins", emoji: "🌼", priority: "useful", when: (a) => coldish(a) || a.prefs.includes("natural"), price: [60, 120, 200], where: ["parapharmacie"],
    name: { fr: "Crème hydratante bébé", en: "Baby moisturiser", ar: "كريم مرطّب للمولود" },
    why: { fr: "Pour les peaux sèches, surtout l'hiver.", en: "For dry skin, especially in winter.", ar: "للبشرة الجافة، خاصة في الشتاء." } },
  { id: "ciseaux", category: "soins", emoji: "✂️", priority: "useful", price: [30, 60, 120], where: ["parapharmacie"],
    name: { fr: "Ciseaux à bouts ronds ou lime à ongles", en: "Round-tip scissors or nail file", ar: "مقص برأس مدوّر أو مبرد أظافر" },
    why: { fr: "Les ongles de bébé poussent vite et griffent.", en: "Baby nails grow fast and scratch.", ar: "أظافر المولود تطول بسرعة وتخدش." } },
  { id: "brosse", category: "soins", emoji: "🪮", priority: "bonus", price: [30, 70, 150], where: ["parapharmacie", "boutique"],
    name: { fr: "Brosse douce", en: "Soft brush", ar: "فرشاة ناعمة" },
    why: { fr: "Aide contre les croûtes de lait.", en: "Helps with cradle cap.", ar: "تساعد ضد قشرة الرأس." } },

  // ——— Vêtements ———
  { id: "bodies", category: "vetements", emoji: "👕", priority: "must", qty: 8, perBaby: true, price: [25, 50, 100], where: ["supermarche", "boutique"],
    qtyFor: (a) => (warm(a) ? 10 : 8),
    name: { fr: "Bodies (moitié naissance, moitié 1 mois)", en: "Bodysuits (half newborn, half 1 month)", ar: "بودي (نصفها بمقاس الولادة، ونصفها بمقاس شهر واحد)" },
    why: { fr: "La base de chaque tenue. En été, bébé peut rester en body seul.", en: "The base of every outfit. In summer, a bodysuit alone can do.", ar: "أساس كل لباس. في الصيف، قد يكفي البودي وحده." } },
  { id: "pyjamas", category: "vetements", emoji: "🌙", priority: "must", qty: 6, perBaby: true, price: [40, 75, 140], where: ["supermarche", "boutique"],
    qtyFor: (a) => (warm(a) ? 4 : 6),
    name: { fr: "Pyjamas à pressions", en: "Snap sleepsuits", ar: "بيجامات بأزرار" },
    why: { fr: "Avec ouverture devant, plus faciles à mettre.", en: "Front-opening ones are easier to put on.", ar: "التي تُفتح من الأمام أسهل في الإلباس." } },
  { id: "gilets", category: "vetements", emoji: "🧶", priority: "useful", perBaby: true, price: [60, 120, 250], where: ["supermarche", "boutique", "artisan"],
    qtyFor: (a) => (coldish(a) ? 3 : 1),
    name: { fr: "Gilets en maille", en: "Knitted cardigans", ar: "سترات صوفية" },
    why: { fr: "Faciles à ajouter ou à enlever selon la température.", en: "Easy to add or remove with the temperature.", ar: "سهلة الإضافة أو النزع حسب الحرارة." } },
  { id: "bonnets", category: "vetements", emoji: "🧢", priority: "useful", qty: 2, perBaby: true, price: [20, 45, 90], where: ["supermarche", "boutique"],
    name: { fr: "Bonnets de naissance et chaussettes", en: "Newborn hats and socks", ar: "قبعات وجوارب الولادة" },
    why: { fr: "Bébé perd sa chaleur par la tête les premiers jours.", en: "Babies lose heat through their head in the first days.", ar: "يفقد المولود الحرارة من رأسه في الأيام الأولى." } },
  { id: "combinaison", category: "vetements", emoji: "🧥", priority: "must", perBaby: true, when: coldish, price: [150, 280, 550], where: ["supermarche", "boutique"],
    name: { fr: "Combinaison chaude pour sortir", en: "Warm pramsuit", ar: "بدلة دافئة للنزهات" },
    why: { fr: "Pour les sorties en hiver ou en montagne.", en: "For outings in winter or in the mountains.", ar: "للنزهات في الشتاء أو في الجبل." } },
  { id: "chapeau-soleil", category: "vetements", emoji: "👒", priority: "must", perBaby: true, when: warm, price: [40, 80, 150], where: ["supermarche", "boutique"],
    name: { fr: "Chapeau de soleil", en: "Sun hat", ar: "قبعة الشمس" },
    why: { fr: "Bébé ne doit pas être exposé au soleil direct.", en: "Babies shouldn't be in direct sun.", ar: "لا ينبغي تعريض المولود للشمس مباشرة." } },
  { id: "caftan-local", category: "vetements", emoji: "🇲🇦", priority: "bonus", perBaby: true, when: (a) => a.prefs.includes("local"), price: [150, 350, 800], where: ["artisan", "enligne"],
    name: { fr: "Tenue traditionnelle faite au Maroc", en: "Moroccan-made traditional outfit", ar: "لباس تقليدي صُنع في المغرب" },
    why: { fr: "Une jolie idée de cadeau pour les grands-parents.", en: "A lovely gift idea for grandparents.", ar: "فكرة هدية جميلة للجد والجدة." } },

  // ——— Sorties ———
  { id: "siege-auto", category: "sorties", emoji: "🚗", priority: "must", perBaby: true, price: [700, 1500, 3200], examples: ["Coque groupe 0+ homologuée", "Joie / Chicco", "Maxi-Cosi / Cybex i-Size"], where: ["boutique", "enligne"],
    priorityFor: (a) => (a.car === "yes" ? "must" : "useful"),
    name: { fr: "Siège auto coque (groupe 0+ ou i-Size)", en: "Infant car seat (group 0+ or i-Size)", ar: "كرسي سيارة للمولود (0+ أو i-Size)" },
    why: { fr: "Toujours neuf, même pour le trajet de retour de la maternité, y compris en taxi.", en: "Always new, even for the trip home from the maternity ward, taxis included.", ar: "دائمًا جديد، حتى في طريق العودة من جناح الولادة، وحتى في سيارة الأجرة." } },
  { id: "poussette", category: "sorties", emoji: "🚼", priority: "must", reusable: true, secondhandOk: true, price: [1300, 3200, 7500], examples: ["Poussette pliable légère", "Joie / Chicco", "Cybex / Bugaboo"], where: ["boutique", "enligne"],
    priorityFor: (a) => (a.home === "stairs" ? "useful" : "must"),
    name: { fr: "Poussette compatible nouveau-né", en: "Newborn-friendly stroller", ar: "عربة أطفال مناسبة للمولود" },
    why: { fr: "Vérifiez qu'elle s'allonge complètement et qu'elle passe dans votre coffre ou votre entrée.", en: "Check it lies fully flat and fits your boot or doorway.", ar: "تأكّدي أنها تنطوي جيدًا وتدخل صندوق السيارة أو الباب." } },
  { id: "porte-bebe", category: "sorties", emoji: "🤱", priority: "useful", reusable: true, price: [200, 650, 1500], examples: ["Écharpe de portage", "Porte-bébé physiologique", "Ergobaby / Babybjörn"], where: ["boutique", "enligne"],
    priorityFor: (a) => (a.home === "stairs" ? "must" : "useful"),
    name: { fr: "Porte-bébé ou écharpe", en: "Baby carrier or wrap", ar: "حمّالة أطفال أو وشاح حمل" },
    why: { fr: "Libère les mains et calme bébé. Sans ascenseur, il remplace souvent la poussette.", en: "Frees your hands and soothes baby. Without a lift, it often replaces the stroller.", ar: "تُبقي يديك حرّتين وتهدّئ المولود. دون مصعد، غالبًا تعوّض العربة." } },
  { id: "sac-langer", category: "sorties", emoji: "🎒", priority: "useful", price: [150, 400, 900], where: ["supermarche", "boutique", "enligne"],
    name: { fr: "Sac à langer", en: "Changing bag", ar: "حقيبة تغيير الحفاض" },
    why: { fr: "Un grand sac à dos avec un matelas nomade fait aussi l'affaire.", en: "A big backpack with a travel mat works too.", ar: "حتى حقيبة ظهر كبيرة مع فرشة صغيرة تفي بالغرض." } },
  { id: "ombrelle", category: "sorties", emoji: "⛱️", priority: "useful", when: warm, price: [70, 130, 250], where: ["boutique", "enligne"],
    name: { fr: "Voile ou ombrelle de poussette", en: "Stroller sunshade", ar: "مظلّة عربة الأطفال" },
    why: { fr: "Évitez de couvrir la poussette d'un lange : la chaleur monte très vite dessous.", en: "Don't drape a cloth over the stroller: it gets very hot underneath.", ar: "لا تغطّي العربة بشرشف: ترتفع الحرارة كثيرًا في الداخل." } },
  { id: "chanceliere", category: "sorties", emoji: "🧣", priority: "useful", when: coldish, price: [150, 300, 600], where: ["boutique", "enligne"],
    name: { fr: "Chancelière de poussette", en: "Stroller footmuff", ar: "كيس دافئ لعربة الأطفال" },
    why: { fr: "Garde bébé au chaud dehors, sans couverture qui glisse.", en: "Keeps baby warm outside, with no blanket slipping off.", ar: "يُبقي المولود دافئًا في الخارج، دون غطاء يسقط." } },

  // ——— Santé ———
  { id: "thermometre", category: "sante", emoji: "🌡️", priority: "must", price: [80, 220, 500], examples: ["Thermomètre digital", "Thermomètre flexible rapide", "Thermomètre frontal sans contact"], where: ["parapharmacie"],
    name: { fr: "Thermomètre", en: "Thermometer", ar: "مقياس الحرارة" },
    why: { fr: "Avant 3 mois, 38 °C ou plus : appelez le pédiatre sans attendre.", en: "Under 3 months, 38 °C or more: call the paediatrician right away.", ar: "قبل 3 أشهر، 38 درجة أو أكثر: اتصلي بالطبيب فورًا." } },
  { id: "mouche-bebe", category: "sante", emoji: "👃", priority: "must", price: [40, 90, 220], examples: ["Mouche-bébé à embout", "Mouche-bébé à aspiration buccale", "Mouche-bébé électrique"], where: ["parapharmacie"],
    name: { fr: "Mouche-bébé", en: "Nasal aspirator", ar: "شفّاط الأنف" },
    why: { fr: "Bébé ne sait pas se moucher, et respire par le nez.", en: "Babies can't blow their nose, and breathe through it.", ar: "المولود لا يعرف كيف يتمخّط، ويتنفس من أنفه." } },
  { id: "trousse-soins", category: "sante", emoji: "🩹", priority: "useful", price: [60, 110, 200], where: ["parapharmacie"],
    name: { fr: "Trousse de base : compresses stériles, antiseptique doux", en: "Basic kit: sterile gauze, gentle antiseptic", ar: "عُدّة أساسية: ضمادات معقّمة، مطهّر لطيف" },
    why: { fr: "Pour les soins du cordon, selon les conseils de la maternité.", en: "For cord care, as advised by the maternity ward.", ar: "للعناية بالسرّة، حسب نصائح جناح الولادة." } },
  { id: "humidificateur", category: "sante", emoji: "💨", priority: "bonus", when: (a) => a.region === "hot" || a.season === "winter", price: [250, 500, 1000], where: ["boutique", "enligne"],
    name: { fr: "Humidificateur d'air", en: "Air humidifier", ar: "مرطّب الهواء" },
    why: { fr: "Utile quand l'air est très sec, par forte chaleur ou avec le chauffage.", en: "Useful when the air is very dry, in heat waves or with heating on.", ar: "مفيد حين يكون الهواء جافًا جدًا، في الحر أو مع التدفئة." } },

  // ——— Éveil ———
  { id: "transat", category: "eveil", emoji: "🪑", priority: "useful", reusable: true, secondhandOk: true, price: [300, 750, 1800], where: ["boutique", "enligne"],
    name: { fr: "Transat", en: "Baby bouncer", ar: "كرسي هزّاز للرضيع" },
    why: { fr: "Pour garder bébé près de vous pendant que vous mangez ou cuisinez.", en: "To keep baby near you while you eat or cook.", ar: "ليبقى المولود بجانبك وأنتِ تأكلين أو تطبخين." } },
  { id: "tapis-eveil", category: "eveil", emoji: "🧩", priority: "bonus", reusable: true, secondhandOk: true, price: [250, 550, 1100], where: ["boutique", "enligne"],
    name: { fr: "Tapis d'éveil", en: "Play gym", ar: "بساط اللعب" },
    why: { fr: "Bébé commence à s'y intéresser vers 2 ou 3 mois.", en: "Babies start enjoying it around 2 or 3 months.", ar: "يبدأ المولود باللعب عليه نحو الشهر 2 أو 3." } },
  { id: "mobile", category: "eveil", emoji: "🎠", priority: "bonus", reusable: true, price: [150, 350, 700], where: ["boutique", "enligne", "artisan"],
    name: { fr: "Mobile musical", en: "Musical mobile", ar: "دوّارة موسيقية" },
    why: { fr: "Une jolie idée de cadeau pour la chambre.", en: "A nice gift idea for the nursery.", ar: "فكرة هدية جميلة للغرفة." } },
  { id: "doudou", category: "eveil", emoji: "🐰", priority: "bonus", perBaby: true, price: [60, 150, 350], where: ["boutique", "artisan"],
    name: { fr: "Doudou et hochets", en: "Comforter and rattles", ar: "دمية قماشية وألعاب صوتية" },
    why: { fr: "Le doudou ne va dans le lit qu'à partir de quelques mois.", en: "The comforter only goes in the bed after a few months.", ar: "لا تدخل الدمية إلى السرير إلا بعد بضعة أشهر." } },

  // ——— Maman ———
  { id: "ceinture", category: "maman", emoji: "🎗️", priority: "bonus", price: [150, 300, 600], where: ["parapharmacie", "boutique"],
    name: { fr: "Ceinture de soutien post-partum", en: "Postpartum support belt", ar: "حزام ما بعد الولادة" },
    why: { fr: "Demandez l'avis de la sage-femme, surtout après une césarienne.", en: "Ask your midwife, especially after a C-section.", ar: "اسألي القابلة، خاصة بعد العملية القيصرية." } },
  { id: "bouteille", category: "maman", emoji: "🥤", priority: "useful", price: [50, 120, 250], where: ["supermarche"],
    name: { fr: "Grande gourde", en: "Large water bottle", ar: "قارورة ماء كبيرة" },
    why: { fr: "Bien boire aide à récupérer, encore plus quand on allaite.", en: "Drinking plenty helps recovery, even more when breastfeeding.", ar: "شرب الماء بكثرة يساعد على التعافي، خاصة أثناء الرضاعة." } },
  { id: "coussin-maman", category: "maman", emoji: "🧸", priority: "bonus", price: [150, 350, 800], where: ["supermarche", "boutique", "artisan"],
    name: { fr: "Coussin de siège ou coussin de confort", en: "Seat or comfort cushion", ar: "وسادة جلوس مريحة" },
    why: { fr: "Rend les premières semaines plus douces.", en: "Makes the first weeks gentler.", ar: "تجعل الأسابيع الأولى أكثر راحة." } },

  // ——— Sbou3 ———
  { id: "sbou3-tenue", category: "sbou3", emoji: "👑", priority: "useful", perBaby: true, when: (a) => a.prefs.includes("sbou3"), price: [200, 500, 1200], where: ["artisan", "boutique"],
    name: { fr: "Tenue de bébé pour le Sbou3", en: "Baby's Sbou3 outfit", ar: "لباس المولود في السبوع" },
    why: { fr: "Une gandoura ou un petit caftan en coton doux, sans perles qui se détachent.", en: "A soft cotton gandoura or small kaftan, with no loose beads.", ar: "قندورة أو قفطان صغير من القطن الناعم، دون خرز قد يسقط." } },
  { id: "sbou3-maman", category: "sbou3", emoji: "✨", priority: "bonus", when: (a) => a.prefs.includes("sbou3"), price: [500, 1500, 4000], where: ["artisan", "boutique"],
    name: { fr: "Tenue de maman pour le Sbou3", en: "Mum's Sbou3 outfit", ar: "لباس الأم في السبوع" },
    why: { fr: "Choisissez une coupe confortable, qui permet d'allaiter.", en: "Choose a comfortable cut that allows breastfeeding.", ar: "اختاري تفصيلًا مريحًا يسمح لك بالرضاعة." } },
  { id: "sbou3-cadeaux", category: "sbou3", emoji: "🎁", priority: "useful", when: (a) => a.prefs.includes("sbou3"), price: [300, 900, 2500], where: ["artisan", "boutique", "enligne"],
    name: { fr: "Petits cadeaux pour les invités", en: "Small gifts for guests", ar: "هدايا صغيرة للضيوف" },
    why: { fr: "Dragées, boîtes décorées ou petits savons, selon le nombre d'invités.", en: "Sugared almonds, decorated boxes or small soaps, depending on guests.", ar: "ملبّس، علب مزيّنة أو صابون صغير، حسب عدد الضيوف." } },
  { id: "sbou3-deco", category: "sbou3", emoji: "🎈", priority: "bonus", when: (a) => a.prefs.includes("sbou3"), price: [300, 800, 2000], where: ["boutique", "enligne"],
    name: { fr: "Décoration et coin photo", en: "Decoration and photo corner", ar: "الديكور وركن الصور" },
    why: { fr: "Une belle idée de participation à plusieurs pour la famille.", en: "A nice group gift idea for the family.", ar: "فكرة جميلة تشترك فيها العائلة باثنين أو أكثر." } },

  // ——— Anniversaire ——— (ado et adulte : pas de jouets ni de tenue d'enfant, les cadeaux sont dans « Cadeaux perso »)
  { id: "anniv-gateau", category: "anniversaire", emoji: "🎂", priority: "must", when: (a) => a.prefs.includes("anniversaire"), price: [250, 500, 1200], where: ["artisan", "boutique"],
    name: { fr: "Gâteau d'anniversaire", en: "Birthday cake", ar: "كعكة عيد الميلاد" },
    why: { fr: "Le cœur de la fête. Commandez-le quelques jours avant chez un pâtissier.", en: "The heart of the party. Order it a few days ahead from a pastry shop.", ar: "هي قلب الحفل. اطلبيها من الحلواني قبل بضعة أيام." } },
  { id: "anniv-deco", category: "anniversaire", emoji: "🎈", priority: "useful", when: (a) => a.party !== "no" && a.prefs.includes("anniversaire"), price: [150, 400, 1000], where: ["boutique", "enligne"],
    name: { fr: "Décoration : ballons, guirlande et bougies", en: "Decoration: balloons, banner and candles", ar: "الديكور: البالونات والأكاليل والشموع" },
    why: { fr: "Une belle idée à offrir à plusieurs, pour des photos réussies.", en: "A nice group gift, for great photos.", ar: "فكرة جميلة يقدّمها اثنان أو أكثر، لتكون الصور جميلة." } },
  { id: "anniv-tenue", category: "anniversaire", emoji: "👗", priority: "useful", when: (a) => a.prefs.includes("anniversaire") && isChild(a), price: [150, 350, 800], where: ["boutique", "enligne"],
    name: { fr: "Tenue de fête pour l'enfant", en: "Party outfit for the child", ar: "لباس الحفل للطفل" },
    why: { fr: "Prenez une taille au-dessus, elle servira plus longtemps.", en: "Take one size up so it lasts longer.", ar: "خذي مقاسًا أكبر، ليُلبس مدة أطول." } },
  { id: "anniv-jouet", category: "anniversaire", emoji: "🧸", priority: "useful", when: (a) => a.prefs.includes("anniversaire") && isChild(a), price: [150, 400, 1000], where: ["boutique", "enligne"],
    name: { fr: "Jouet adapté à son âge", en: "Age-appropriate toy", ar: "لعبة مناسبة لعمره" },
    why: { fr: "Vérifiez l'âge indiqué sur la boîte et l'absence de petites pièces avant 3 ans.", en: "Check the age on the box, and no small parts under 3.", ar: "انظري إلى العمر المكتوب على العلبة، ودون قطع صغيرة قبل 3 سنوات." } },
  { id: "anniv-livres", category: "anniversaire", emoji: "📚", priority: "useful", when: (a) => a.prefs.includes("anniversaire") && isChild(a), price: [80, 200, 450], where: ["boutique", "enligne"],
    name: { fr: "Livres illustrés", en: "Picture books", ar: "كتب مصوّرة" },
    why: { fr: "Un cadeau qui dure, en français, en arabe ou bilingue.", en: "A lasting gift, in French, Arabic or bilingual.", ar: "هدية تدوم، بالفرنسية أو بالعربية أو باللغتين." } },
  { id: "anniv-porteur", category: "anniversaire", emoji: "🚲", priority: "bonus", when: (a) => a.prefs.includes("anniversaire") && (a.age === "a1" || a.age === "a2"), price: [300, 700, 1500], where: ["boutique", "enligne"],
    name: { fr: "Porteur ou draisienne", en: "Ride-on or balance bike", ar: "سيارة دفع أو دراجة توازن" },
    why: { fr: "Le grand cadeau à partager entre oncles, tantes et grands-parents.", en: "The big gift to share between uncles, aunts and grandparents.", ar: "الهدية الكبيرة التي يشترك فيها الأخوال والعمات والأجداد." } },
  { id: "anniv-velo", category: "anniversaire", emoji: "🚲", priority: "bonus", when: (a) => a.prefs.includes("anniversaire") && (a.age === "a3" || a.age === "a4"), price: [400, 900, 1800], where: ["boutique", "enligne"],
    name: { fr: "Draisienne ou premier vélo", en: "Balance bike or first bike", ar: "دراجة توازن أو أول دراجة" },
    why: { fr: "Avec un casque à sa taille. Le grand cadeau à partager entre oncles, tantes et grands-parents.", en: "With a helmet that fits. The big gift to share between uncles, aunts and grandparents.", ar: "مع خوذة على مقاسه. الهدية الكبيرة التي يشترك فيها الأخوال والعمات والأجداد." } },
  // À 1 an, les invités sont surtout des adultes : pas de petits cadeaux pour les enfants.
  { id: "anniv-invites", category: "anniversaire", emoji: "🎁", priority: "bonus", when: (a) => a.party !== "no" && a.prefs.includes("anniversaire") && isChild(a) && a.age !== "a1", price: [150, 400, 1000], where: ["boutique", "enligne"],
    name: { fr: "Petits cadeaux pour les enfants invités", en: "Small favours for the children invited", ar: "هدايا صغيرة للأطفال المدعوين" },
    why: { fr: "Un petit sachet par enfant : bonbons, crayons ou bulles.", en: "A small bag per child: sweets, crayons or bubbles.", ar: "كيس صغير لكل طفل: حلوى، أقلام أو فقاعات الصابون." } },
  { id: "anniv-photo", category: "anniversaire", emoji: "📸", priority: "bonus", when: (a) => a.prefs.includes("anniversaire"), price: [300, 800, 2000], where: ["artisan", "enligne"],
    name: { fr: "Séance photo ou album souvenir", en: "Photo shoot or memory album", ar: "جلسة تصوير أو ألبوم" },
    why: { fr: "Les souvenirs de cet âge passent vite, les photos restent.", en: "These years fly by, the photos stay.", ar: "هذا العمر يمرّ بسرعة، والصور تبقى." } },
];

export const ITEMS: Item[] = [...BABY_ITEMS, ...GIFT_ITEMS];

export const SHOP_LABEL: Record<Shop, Text> = {
  supermarche: { fr: "Grande surface", en: "Supermarket", ar: "المتجر الكبير" },
  parapharmacie: { fr: "Parapharmacie", en: "Pharmacy", ar: "الصيدلية شبه الطبية" },
  boutique: { fr: "Boutique", en: "Shop", ar: "متجر" },
  enligne: { fr: "En ligne", en: "Online", ar: "عبر الإنترنت" },
  artisan: { fr: "Artisan ou créatrice", en: "Local maker", ar: "حِرفي أو حِرفية" },
};

export const PRIORITY_LABEL: Record<Priority, Text> = {
  must: { fr: "Indispensable", en: "Must-have", ar: "ضروري" },
  useful: { fr: "Pratique", en: "Handy", ar: "مفيد" },
  bonus: { fr: "Bonus", en: "Nice to have", ar: "ولادة" },
};

export const TIER_LABEL: Record<Tier, Text> = {
  essentiel: { fr: "Essentiel", en: "Essential", ar: "الأساسي" },
  confort: { fr: "Confort", en: "Comfort", ar: "الراحة" },
  premium: { fr: "Premium", en: "Premium", ar: "بريميوم" },
};

export function getItem(id: string): Item | undefined {
  return ITEMS.find((i) => i.id === id);
}
