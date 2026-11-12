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
  { id: "valise", emoji: "🧳", name: { fr: "Valise maternité", en: "Hospital bag", ar: "صاك الولادة" }, intro: { fr: "À préparer vers le 7e mois, pour la clinique ou l'hôpital.", en: "To pack around month 7, for the clinic or hospital.", ar: "وجديه تقريبا فالشهر السابع، للكلينيك ولا السبيطار." } },
  { id: "sommeil", emoji: "🌙", name: { fr: "Sommeil", en: "Sleep", ar: "النعاس" }, intro: { fr: "Un couchage sûr : matelas ferme, rien d'autre dans le lit.", en: "Safe sleep: a firm mattress and nothing else in the bed.", ar: "نعاس آمن: ماطلا قاصحة، وحتى حاجة خرا فالناموسية." } },
  { id: "repas", emoji: "🍼", name: { fr: "Repas", en: "Feeding", ar: "الماكلة" }, intro: { fr: "Adapté à votre choix d'allaitement ou de biberon.", en: "Matched to your breastfeeding or bottle choice.", ar: "على حساب الاختيار ديالك: الرضاعة ولا البيبرون." } },
  { id: "change", emoji: "🧷", name: { fr: "Change et toilette", en: "Changing and bath", ar: "التبديل والدوش" }, intro: { fr: "Bébé se change 8 à 10 fois par jour au début.", en: "Newborns need changing 8 to 10 times a day.", ar: "البيبي كيتبدل 8 حتى لـ 10 دالمرات فالنهار فالبداية." } },
  { id: "soins", emoji: "🧴", name: { fr: "Soins bébé", en: "Baby care", ar: "العناية بالبيبي" }, intro: { fr: "Peu de produits, aux formules douces, souvent en parapharmacie.", en: "Few products, gentle formulas, often from a pharmacy.", ar: "شوية ديال المنتوجات، تركيبة خفيفة، غالبا فالبارافارماسي." } },
  { id: "vetements", emoji: "👕", name: { fr: "Vêtements", en: "Clothes", ar: "الحوايج" }, intro: { fr: "Bébé grandit vite : peu de taille naissance, plus de taille 1 mois.", en: "Babies grow fast: few newborn sizes, more 1-month sizes.", ar: "البيبي كيكبر بالزربة: شوية ديال القياس ديال الزيادة، وكثر من قياس شهر." } },
  { id: "sorties", emoji: "🚼", name: { fr: "Sorties", en: "Out and about", ar: "الخرجات" }, intro: { fr: "Choisis selon votre logement et vos trajets.", en: "Chosen for your home and your journeys.", ar: "مختارين على حساب الدار ديالك والتنقلات ديالك." } },
  { id: "sante", emoji: "🩺", name: { fr: "Santé", en: "Health", ar: "الصحة" }, intro: { fr: "La petite trousse de base. En cas de doute, appelez le pédiatre.", en: "A small basic kit. If in doubt, call the paediatrician.", ar: "الكيت الصغير الأساسي. إلا شكّيتي فشي حاجة، عيطي للطبيب ديال الأطفال." } },
  { id: "eveil", emoji: "🧸", name: { fr: "Éveil", en: "Play", ar: "اللعب" }, intro: { fr: "Rien d'indispensable : de jolies idées de cadeaux pour la famille.", en: "Nothing essential: nice gift ideas for family.", ar: "حتى حاجة ماشي ضرورية: أفكار زوينة ديال الهدايا للعائلة." } },
  { id: "maman", emoji: "💗", name: { fr: "Pour maman", en: "For mum", ar: "للماما" }, intro: { fr: "Votre confort après l'accouchement compte aussi.", en: "Your comfort after the birth matters too.", ar: "الراحة ديالك من بعد الولادة مهمة حتى هي." } },
  { id: "sbou3", emoji: "🎉", name: { fr: "Sbou3", en: "Sbou3", ar: "السبوع" }, intro: { fr: "Pour la fête du septième jour, si vous la célébrez.", en: "For the seventh-day naming party, if you celebrate it.", ar: "للحفلة ديال النهار السابع، إلا كتديريها." } },
  { id: "anniversaire", emoji: "🎂", name: { fr: "Anniversaire", en: "Birthday", ar: "عيد الميلاد" }, intro: { fr: "Le gâteau, la fête et les cadeaux que la famille peut offrir.", en: "The cake, the party and gifts the family can give.", ar: "الحلوة، الحفلة والهدايا اللي تقدر تهديها العائلة." } },
  { id: "cuisine", emoji: "🍳", name: { fr: "Cuisine", en: "Kitchen", ar: "الكوزينة" }, intro: { fr: "De quoi cuisiner au quotidien et pour les grandes tablées.", en: "Everything to cook every day and for big family meals.", ar: "باش تطيبو كل نهار وللعراضات الكبار." } },
  { id: "table", emoji: "🍽️", name: { fr: "Art de la table", en: "Tableware", ar: "الطبلة" }, intro: { fr: "Service, verres et théière pour recevoir.", en: "Plates, glasses and teapot to host guests.", ar: "الطبسيل، الكيسان والبراد باش تستقبلو." } },
  { id: "linge", emoji: "🛏️", name: { fr: "Linge de maison", en: "Home linen", ar: "الفراش والفوطات" }, intro: { fr: "Draps, couettes et serviettes.", en: "Sheets, duvets and towels.", ar: "الليزارات، الكوات والفوطات." } },
  { id: "salon", emoji: "🛋️", name: { fr: "Salon et déco", en: "Living room", ar: "الصالون والديكور" }, intro: { fr: "Les touches qui rendent la maison chaleureuse.", en: "The touches that make a home warm.", ar: "الحوايج اللي كيردو الدار دافية." } },
  { id: "voyage", emoji: "✈️", name: { fr: "Voyage", en: "Travel", ar: "السفر" }, intro: { fr: "Une nuit d'hôtel, une valise, une part du billet.", en: "A hotel night, a suitcase, a share of the tickets.", ar: "ليلة فأوطيل، باليزا، ولا جزء من البيّي." } },
  { id: "perso", emoji: "🎁", name: { fr: "Cadeaux perso", en: "Personal gifts", ar: "هدايا شخصية" }, intro: { fr: "Parfum, montre, bijou ou moment de détente.", en: "Perfume, watch, jewellery or a relaxing treat.", ar: "عطر، مكانة، بيجو ولا لحظة ديال الراحة." } },
  { id: "aid", emoji: "🌙", name: { fr: "Fête de l'Aïd", en: "Eid", ar: "العيد" }, intro: { fr: "Gâteaux, tenues et jouets pour les enfants.", en: "Pastries, outfits and toys for the children.", ar: "الحلويات، اللبسة واللعب للدراري." } },
  { id: "etudes", emoji: "🎓", name: { fr: "Études et travail", en: "Study and work", ar: "القراية والخدمة" }, intro: { fr: "Pour bien démarrer après le diplôme.", en: "To get off to a good start after graduating.", ar: "باش تبدا مزيان من بعد الديبلوم." } },
  { id: "electromenager", emoji: "🔌", name: { fr: "Électroménager", en: "Appliances", ar: "الأجهزة الكهربائية" }, intro: { fr: "Les appareils qui simplifient la vie dans la nouvelle maison.", en: "The appliances that make life easier in the new home.", ar: "الأجهزة اللي كتسهّل الحياة فالدار الجديدة." } },
  { id: "bricolage", emoji: "🧰", name: { fr: "Bricolage et jardin", en: "DIY and garden", ar: "البريكولاج والجردة" }, intro: { fr: "Pour bricoler, s’installer et profiter du jardin ou de la terrasse.", en: "To fix things, settle in and enjoy the garden or terrace.", ar: "باش تبريكولي، تستقري، وتستمتعي بالجردة ولا السطح." } },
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
    name: { fr: "Pyjamas taille naissance pour la valise", en: "Newborn sleepsuits for the bag", ar: "بيجامات قياس الزيادة للصاك" },
    why: { fr: "Un par jour de séjour, plus un de rechange.", en: "One per day of stay, plus a spare.", ar: "وحدة لكل نهار، وزايدة وحدة احتياط." } },
  { id: "valise-chemises", category: "valise", emoji: "👘", priority: "must", qty: 2, when: beforeBirth, price: [80, 150, 300], where: ["supermarche", "boutique"],
    name: { fr: "Chemises de nuit ou pyjamas ouverts devant", en: "Front-opening nightdresses or pyjamas", ar: "قمجات ديال الليل ولا بيجامات كيتحلو من القدام" },
    why: { fr: "Pratiques pour l'allaitement et les examens.", en: "Handy for feeding and check-ups.", ar: "ساهلين للرضاعة وللفحوصات." } },
  { id: "valise-serviettes", category: "valise", emoji: "🩹", priority: "must", qty: 2, when: beforeBirth, price: [25, 40, 60], where: ["supermarche", "parapharmacie"],
    name: { fr: "Serviettes hygiéniques spéciales maternité (paquets)", en: "Maternity pads (packs)", ar: "فوطات خاصة بالولادة (باكيات)" },
    why: { fr: "Plus longues et absorbantes que les serviettes classiques.", en: "Longer and more absorbent than regular pads.", ar: "طوال ومشربين كثر من العاديين." } },
  { id: "valise-culottes", category: "valise", emoji: "🩲", priority: "must", qty: 1, when: beforeBirth, price: [40, 70, 110], where: ["parapharmacie", "supermarche"],
    name: { fr: "Culottes jetables ou filet (lot)", en: "Disposable or mesh underwear (pack)", ar: "سليبات ديال مرة وحدة (باكية)" },
    why: { fr: "Pour les premiers jours après l'accouchement.", en: "For the first days after the birth.", ar: "للأيام الأولى من بعد الولادة." } },
  { id: "valise-trousse", category: "valise", emoji: "🪥", priority: "useful", qty: 1, when: beforeBirth, price: [60, 120, 250], where: ["supermarche", "parapharmacie"],
    name: { fr: "Trousse de toilette maman", en: "Mum's toiletry bag", ar: "صاك الماكياج والنظافة ديال الماما" },
    why: { fr: "Brosse à dents, gel douche doux, brumisateur, élastiques.", en: "Toothbrush, gentle shower gel, face mist, hair ties.", ar: "الشيتة ديال السنان، جيل دوش خفيف، بخاخ الما، الإلاستيك." } },
  { id: "valise-documents", category: "valise", emoji: "📁", priority: "must", qty: 1, when: beforeBirth, price: [0, 0, 0], where: [],
    name: { fr: "Pochette documents : CIN, carnet de suivi, analyses, assurance", en: "Document folder: ID, pregnancy record, tests, insurance", ar: "شوشة ديال الوراق: البطاقة، كارني ديال الحمل، التحاليل، التأمين" },
    why: { fr: "À garder dans la valise : la clinique la demandera à l'arrivée.", en: "Keep it in the bag: the clinic will ask at arrival.", ar: "خليها فالصاك: الكلينيك غادي تطلبها منين توصلي." } },

  // ——— Sommeil ———
  { id: "berceau", category: "sommeil", emoji: "🛏️", priority: "must", perBaby: true, reusable: true, secondhandOk: true, when: (a) => a.sleep === "parents", price: [700, 1500, 3200], examples: ["Berceau simple en bois", "Berceau à roulettes", "Berceau design"], where: ["boutique", "enligne", "artisan"],
    name: { fr: "Berceau", en: "Crib", ar: "بيرسو" },
    why: { fr: "Bébé dort près de vous les six premiers mois, dans son propre couchage.", en: "Baby sleeps near you for the first six months, in their own bed.", ar: "البيبي كينعس حداك ستة شهور الأولى، فالناموسية ديالو." } },
  { id: "cododo", category: "sommeil", emoji: "🤍", priority: "must", perBaby: true, reusable: true, secondhandOk: true, when: (a) => a.sleep === "cosleep", price: [900, 1800, 3500], examples: ["Lit cododo pliant", "Chicco Next2Me", "Lit cododo évolutif"], where: ["boutique", "enligne"],
    name: { fr: "Lit cododo", en: "Bedside sleeper", ar: "ناموسية لاصقة (كودودو)" },
    why: { fr: "Bébé tout près pour les tétées de nuit, mais dans son propre espace.", en: "Baby close for night feeds, but in their own space.", ar: "البيبي قريب ليك فرضاعة الليل، ولكن فالبلاصة ديالو." } },
  { id: "lit-barreaux", category: "sommeil", emoji: "🧸", priority: "must", perBaby: true, reusable: true, secondhandOk: true, when: (a) => a.sleep === "room", price: [900, 1900, 4500], examples: ["Lit 60x120 en bois", "Lit évolutif", "Lit design"], where: ["boutique", "enligne", "artisan"],
    name: { fr: "Lit à barreaux 60 × 120", en: "Cot 60 × 120", ar: "ناموسية بالقضبان 60 × 120" },
    why: { fr: "Il servira jusqu'à 2 ou 3 ans.", en: "It will last until age 2 or 3.", ar: "غادي تخدمك حتى لعامين ولا 3 سنين." } },
  { id: "matelas", category: "sommeil", emoji: "▭", priority: "must", perBaby: true, price: [300, 600, 1200], where: ["boutique", "enligne"],
    name: { fr: "Matelas neuf et ferme, à la taille du lit", en: "New firm mattress, sized to the bed", ar: "ماطلا جديدة وقاصحة، على قد الناموسية" },
    why: { fr: "Toujours neuf, pour l'hygiène et la sécurité.", en: "Always new, for hygiene and safety.", ar: "ديما جديدة، للنظافة والأمان." } },
  { id: "draps", category: "sommeil", emoji: "🧺", priority: "must", qty: 3, perBaby: true, price: [60, 110, 200], where: ["supermarche", "boutique"],
    name: { fr: "Draps housse", en: "Fitted sheets", ar: "إيزارات بالإلاستيك" },
    why: { fr: "Un sur le lit, un au lavage, un de secours.", en: "One on, one in the wash, one spare.", ar: "واحد فالناموسية، واحد فالصابون، وواحد احتياط." } },
  { id: "gigoteuse", category: "sommeil", emoji: "🌙", priority: "must", qty: 2, perBaby: true, price: [120, 220, 400], examples: ["Gigoteuse coton", "Gigoteuse TOG adapté", "Gigoteuse coton bio"], where: ["supermarche", "boutique", "enligne"],
    qtyFor: (a) => (coldish(a) ? 3 : 2),
    name: { fr: "Gigoteuses (turbulettes)", en: "Baby sleeping bags", ar: "صاك ديال النعاس (جيݣوتوز)" },
    why: { fr: "Remplacent couvertures et couettes, déconseillées avant 1 an.", en: "Replace blankets and duvets, not advised before age 1.", ar: "كيعوضو الغطا والمانطة، اللي ما منصوحينش قبل العام." } },
  { id: "moustiquaire", category: "sommeil", emoji: "🦟", priority: "useful", perBaby: true, when: warm, price: [80, 150, 280], where: ["supermarche", "boutique"],
    name: { fr: "Moustiquaire de lit", en: "Bed mosquito net", ar: "ناموسية ضد الشنيولة" },
    why: { fr: "Indispensable les nuits d'été, sans produit sur la peau de bébé.", en: "A must on summer nights, with no product on baby's skin.", ar: "ضرورية فليالي الصيف، بلا ما تحطي حتى منتوج على جلد البيبي." } },
  { id: "babyphone", category: "sommeil", emoji: "📻", priority: "useful", reusable: true, when: (a) => a.sleep === "room" || a.home === "house", price: [300, 700, 1600], examples: ["Babyphone audio", "Babyphone vidéo", "Babyphone vidéo connecté"], where: ["boutique", "enligne"],
    priorityFor: (a) => (a.sleep === "room" ? "must" : "useful"),
    name: { fr: "Babyphone", en: "Baby monitor", ar: "بيبيفون" },
    why: { fr: "Pour entendre bébé quand vous êtes dans une autre pièce.", en: "To hear baby when you're in another room.", ar: "باش تسمعي البيبي منين تكوني فبيت خرا." } },

  // ——— Repas ———
  { id: "coussin-allaitement", category: "repas", emoji: "🌙", priority: "useful", reusable: true, when: breast, price: [150, 300, 550], where: ["boutique", "enligne"],
    priorityFor: (a) => (a.babies === "twins" ? "must" : "useful"),
    name: { fr: "Coussin d'allaitement", en: "Nursing pillow", ar: "مخدة الرضاعة" },
    why: { fr: "Soulage le dos pendant les tétées, et sert aussi pendant la grossesse.", en: "Eases your back during feeds, and helps during pregnancy too.", ar: "كيريّح الظهر فالرضاعة، وكينفع حتى فالحمل." } },
  { id: "coussinets", category: "repas", emoji: "⚪", priority: "must", qty: 2, when: breast, price: [45, 75, 120], where: ["parapharmacie", "supermarche"],
    name: { fr: "Coussinets d'allaitement (boîtes)", en: "Nursing pads (boxes)", ar: "كوسيني ديال الرضاعة (علب)" },
    why: { fr: "Évitent les taches de lait sur les vêtements.", en: "Prevent milk stains on clothes.", ar: "كيمنعو بقع الحليب فالحوايج." } },
  { id: "creme-mamelons", category: "repas", emoji: "🧴", priority: "useful", when: breast, price: [70, 110, 160], examples: ["Lanoline", "Lanoline purifiée", "Baume bio"], where: ["parapharmacie"],
    name: { fr: "Crème pour mamelons (lanoline)", en: "Nipple cream (lanolin)", ar: "كريمة الثدي (لانولين)" },
    why: { fr: "Apaise les crevasses des premières semaines.", en: "Soothes cracked nipples in the first weeks.", ar: "كتهدّن الشقوق ديال السيمانات الأولى." } },
  { id: "soutien-gorge", category: "maman", emoji: "👙", priority: "must", qty: 2, when: breast, price: [90, 180, 350], where: ["supermarche", "boutique"],
    name: { fr: "Soutiens-gorge d'allaitement", en: "Nursing bras", ar: "سوتيانات ديال الرضاعة" },
    why: { fr: "Achetez-les vers le 8e mois, quand la poitrine a pris sa taille.", en: "Buy them around month 8, once your size has settled.", ar: "شريهم فالشهر الثامن، منين الصدر ياخد القياس ديالو." } },
  { id: "tire-lait", category: "repas", emoji: "🫙", priority: "bonus", when: breast, price: [250, 900, 2200], examples: ["Tire-lait manuel", "Tire-lait électrique simple", "Tire-lait électrique double"], where: ["parapharmacie", "boutique"],
    priorityFor: (a) => (a.feeding === "mixed" ? "useful" : "bonus"),
    name: { fr: "Tire-lait", en: "Breast pump", ar: "شفاط الحليب" },
    why: { fr: "Utile si vous reprenez le travail. Il se loue aussi en pharmacie.", en: "Useful if you go back to work. Pharmacies also rent them.", ar: "كينفع إلا رجعتي للخدمة. كيتكرى حتى فالفارماسي." } },
  { id: "biberons", category: "repas", emoji: "🍼", priority: "must", perBaby: true, when: (a) => a.feeding !== "breast", price: [45, 100, 170], examples: ["Biberon classique", "Philips Avent / MAM", "Dr. Brown's"], where: ["parapharmacie", "supermarche", "boutique"],
    qtyFor: (a) => (a.feeding === "bottle" ? 6 : 2),
    priorityFor: (a) => (a.feeding === "unsure" ? "useful" : "must"),
    name: { fr: "Biberons", en: "Bottles", ar: "البيبرونات" },
    why: { fr: "Commencez avec des tétines premier âge, débit lent.", en: "Start with slow-flow newborn teats.", ar: "بداي بالسكاسك ديال الزيادة، اللي كيخرّجو شوية بشوية." } },
  { id: "sterilisateur", category: "repas", emoji: "♨️", priority: "useful", reusable: true, when: bottle, price: [250, 650, 1300], examples: ["Stérilisateur micro-ondes", "Stérilisateur électrique", "Stérilisateur-séchoir"], where: ["parapharmacie", "boutique"],
    name: { fr: "Stérilisateur", en: "Steriliser", ar: "جهاز التعقيم" },
    why: { fr: "Une casserole d'eau bouillante fonctionne aussi au début.", en: "A pan of boiling water also works at first.", ar: "حتى طنجرة ديال الما كيغلي كتنفع فالبداية." } },
  { id: "goupillon", category: "repas", emoji: "🧽", priority: "must", when: bottle, price: [30, 60, 110], where: ["supermarche", "parapharmacie"],
    name: { fr: "Goupillon et égouttoir", en: "Bottle brush and drying rack", ar: "الشيتة ديال البيبرون والنشّافة" },
    why: { fr: "Pour bien nettoyer biberons et tétines.", en: "To clean bottles and teats properly.", ar: "باش تنقّي البيبرونات والسكاسك مزيان." } },
  { id: "lait", category: "repas", emoji: "🥛", priority: "must", qty: 2, perBaby: true, when: (a) => a.feeding === "bottle", price: [80, 130, 200], where: ["parapharmacie"],
    name: { fr: "Lait infantile 1er âge (boîtes)", en: "First infant formula (tins)", ar: "حليب الزيادة (علب)" },
    why: { fr: "Faites-le choisir par le pédiatre ou la maternité avant d'en acheter beaucoup.", en: "Let the paediatrician or maternity ward choose before you stock up.", ar: "خلي الطبيب ولا الماطيرنيتي يختارو قبل ما تشري بزاف." } },
  { id: "chauffe-biberon", category: "repas", emoji: "🔥", priority: "bonus", when: bottle, price: [200, 400, 800], where: ["boutique", "parapharmacie"],
    name: { fr: "Chauffe-biberon", en: "Bottle warmer", ar: "سخّان البيبرون" },
    why: { fr: "Pratique la nuit, mais un bain-marie suffit.", en: "Handy at night, but a water bath works.", ar: "ساهل فالليل، ولكن الما السخون كافي." } },
  { id: "bavoirs", category: "repas", emoji: "🩵", priority: "useful", qty: 6, perBaby: true, price: [15, 30, 60], where: ["supermarche", "boutique"],
    name: { fr: "Bavoirs et langes en coton", en: "Bibs and muslin cloths", ar: "البافوارات والليزارات ديال القطن" },
    why: { fr: "Pour les petits renvois après le repas.", en: "For the little spit-ups after feeds.", ar: "للرجعان الصغير من بعد الماكلة." } },

  // ——— Change et toilette ———
  { id: "couches", category: "change", emoji: "📦", priority: "must", perBaby: true, when: (a) => a.diapers !== "cloth", price: [110, 150, 190], examples: ["Molfix", "Pampers", "Pampers Premium Protection"], where: ["supermarche", "parapharmacie"],
    qtyFor: (a) => (a.diapers === "both" ? 3 : 6),
    name: { fr: "Couches taille 1 et 2 (paquets)", en: "Size 1 and 2 nappies (packs)", ar: "ليكوش قياس 1 و 2 (باكيات)" },
    why: { fr: "Peu de taille 1 : bébé passe vite en taille 2. Testez une marque avant le gros stock.", en: "Few size 1s: babies move to size 2 fast. Test a brand before stocking up.", ar: "شوية ديال قياس 1: البيبي كيدوز بالزربة لقياس 2. جربي ماركة قبل ما تخزني." } },
  { id: "couches-lavables", category: "change", emoji: "🌿", priority: "must", perBaby: true, when: (a) => a.diapers !== "disposable", price: [900, 1600, 2800], where: ["enligne", "boutique"],
    qtyFor: () => 1,
    name: { fr: "Kit de couches lavables", en: "Cloth nappy kit", ar: "كيت ديال ليكوش اللي كيتغسلو" },
    why: { fr: "Une vingtaine de couches avec inserts. Plus cher au départ, économique ensuite.", en: "About twenty nappies with inserts. Costlier at first, cheaper over time.", ar: "تقريبا عشرين كوش مع الحشوات. غالي فالبداية، ومن بعد كيوفّر." } },
  { id: "lingettes", category: "change", emoji: "🧻", priority: "useful", qty: 4, perBaby: true, price: [18, 30, 45], where: ["supermarche", "parapharmacie"],
    name: { fr: "Lingettes ou cotons (paquets)", en: "Wipes or cotton pads (packs)", ar: "منديلات مبلولين ولا القطن (باكيات)" },
    why: { fr: "À la maison, un coton et de l'eau ou du liniment suffisent.", en: "At home, cotton with water or liniment is enough.", ar: "فالدار، القطن مع الما ولا الليني كافي." } },
  { id: "matelas-langer", category: "change", emoji: "🟦", priority: "useful", reusable: true, secondhandOk: true, price: [150, 450, 1600], examples: ["Matelas à langer", "Matelas + plan sur commode", "Table à langer complète"], where: ["boutique", "enligne"],
    name: { fr: "Matelas ou table à langer", en: "Changing mat or table", ar: "ماطلا ولا طابلة التبديل" },
    why: { fr: "Un matelas posé sur une commode à bonne hauteur suffit souvent.", en: "A mat on a chest of drawers at the right height is often enough.", ar: "غالبا ماطلا فوق شي كوموضة على علو مزيان كافية." } },
  { id: "baignoire", category: "change", emoji: "🛁", priority: "useful", reusable: true, secondhandOk: true, price: [100, 250, 600], where: ["supermarche", "boutique"],
    name: { fr: "Baignoire bébé", en: "Baby bath", ar: "البانيو ديال البيبي" },
    why: { fr: "Un bain tous les deux ou trois jours suffit au début.", en: "A bath every two or three days is enough at first.", ar: "دوش كل جوج ولا تلت أيام كافي فالبداية." } },
  { id: "thermometre-bain", category: "change", emoji: "🌡️", priority: "useful", price: [30, 60, 120], where: ["supermarche", "parapharmacie"],
    name: { fr: "Thermomètre de bain", en: "Bath thermometer", ar: "ميزان الحرارة ديال الدوش" },
    why: { fr: "L'eau du bain doit être autour de 37 °C.", en: "Bath water should be around 37 °C.", ar: "الما ديال الدوش خاصو يكون تقريبا 37 درجة." } },
  { id: "capes", category: "change", emoji: "🧖", priority: "useful", qty: 2, perBaby: true, price: [70, 130, 250], where: ["supermarche", "boutique", "artisan"],
    name: { fr: "Capes de bain", en: "Hooded towels", ar: "فوطات الدوش بالقبّ" },
    why: { fr: "Pour garder bébé au chaud en sortant de l'eau.", en: "To keep baby warm out of the bath.", ar: "باش يبقى البيبي سخون منين يخرج من الما." } },

  // ——— Soins ———
  { id: "liniment", category: "soins", emoji: "🧴", priority: "must", price: [50, 95, 170], examples: ["Liniment de pharmacie", "Mustela / Bioderma ABCDerm", "Liniment bio"], where: ["parapharmacie"],
    name: { fr: "Liniment oléo-calcaire", en: "Oleo-calcareous liniment", ar: "الليني (Liniment)" },
    why: { fr: "Nettoie et protège les fesses à chaque change.", en: "Cleans and protects the bottom at every change.", ar: "كينقّي وكيحمي فكل تبديلة." } },
  { id: "creme-change", category: "soins", emoji: "🍑", priority: "must", price: [45, 85, 150], examples: ["Pâte à l'eau", "Crème de change de parapharmacie", "Crème de change bio"], where: ["parapharmacie"],
    name: { fr: "Crème pour le change", en: "Nappy cream", ar: "كريمة ديال التبديل" },
    why: { fr: "En cas de rougeurs uniquement, pas à chaque change.", en: "Only for redness, not at every change.", ar: "غير إلا كان الحمورية، ماشي فكل تبديلة." } },
  { id: "gel-lavant", category: "soins", emoji: "🫧", priority: "must", price: [55, 110, 180], examples: ["Gel lavant bébé", "Mustela / Avène / Uriage", "Gel lavant bio"], where: ["parapharmacie", "supermarche"],
    name: { fr: "Gel lavant doux corps et cheveux", en: "Gentle head-to-toe wash", ar: "جيل خفيف للجسم والشعر" },
    why: { fr: "Sans parfum de préférence : la peau de bébé est fine.", en: "Fragrance-free if possible: baby's skin is thin.", ar: "بلا عطر إلا قدرتي: الجلد ديال البيبي رقيق." } },
  { id: "serum-phy", category: "soins", emoji: "💧", priority: "must", qty: 2, price: [30, 40, 50], where: ["parapharmacie"],
    name: { fr: "Sérum physiologique en dosettes (boîtes)", en: "Saline solution pods (boxes)", ar: "سيروم فيزيولوجي فالدوزات (علب)" },
    why: { fr: "Pour le nez et les yeux, tous les jours.", en: "For nose and eyes, every day.", ar: "للنيف والعينين، كل نهار." } },
  { id: "creme-hydratante", category: "soins", emoji: "🌼", priority: "useful", when: (a) => coldish(a) || a.prefs.includes("natural"), price: [60, 120, 200], where: ["parapharmacie"],
    name: { fr: "Crème hydratante bébé", en: "Baby moisturiser", ar: "كريمة الترطيب للبيبي" },
    why: { fr: "Pour les peaux sèches, surtout l'hiver.", en: "For dry skin, especially in winter.", ar: "للجلد الناشف، خصوصا فالشتا." } },
  { id: "ciseaux", category: "soins", emoji: "✂️", priority: "useful", price: [30, 60, 120], where: ["parapharmacie"],
    name: { fr: "Ciseaux à bouts ronds ou lime à ongles", en: "Round-tip scissors or nail file", ar: "مقص راسو مدوّر ولا ليما ديال الضفار" },
    why: { fr: "Les ongles de bébé poussent vite et griffent.", en: "Baby nails grow fast and scratch.", ar: "الضفار ديال البيبي كيطولو بالزربة وكيخربشو." } },
  { id: "brosse", category: "soins", emoji: "🪮", priority: "bonus", price: [30, 70, 150], where: ["parapharmacie", "boutique"],
    name: { fr: "Brosse douce", en: "Soft brush", ar: "شيتة رطبة" },
    why: { fr: "Aide contre les croûtes de lait.", en: "Helps with cradle cap.", ar: "كتعاون ضد القشرة ديال الراس." } },

  // ——— Vêtements ———
  { id: "bodies", category: "vetements", emoji: "👕", priority: "must", qty: 8, perBaby: true, price: [25, 50, 100], where: ["supermarche", "boutique"],
    qtyFor: (a) => (warm(a) ? 10 : 8),
    name: { fr: "Bodies (moitié naissance, moitié 1 mois)", en: "Bodysuits (half newborn, half 1 month)", ar: "بودي (النص قياس الزيادة، والنص قياس شهر)" },
    why: { fr: "La base de chaque tenue. En été, bébé peut rester en body seul.", en: "The base of every outfit. In summer, a bodysuit alone can do.", ar: "الأساس ديال كل لبسة. فالصيف، البودي بوحدو يقدر يكفي." } },
  { id: "pyjamas", category: "vetements", emoji: "🌙", priority: "must", qty: 6, perBaby: true, price: [40, 75, 140], where: ["supermarche", "boutique"],
    qtyFor: (a) => (warm(a) ? 4 : 6),
    name: { fr: "Pyjamas à pressions", en: "Snap sleepsuits", ar: "بيجامات بالبوطونات" },
    why: { fr: "Avec ouverture devant, plus faciles à mettre.", en: "Front-opening ones are easier to put on.", ar: "اللي كيتحلو من القدام ساهلين فاللبس." } },
  { id: "gilets", category: "vetements", emoji: "🧶", priority: "useful", perBaby: true, price: [60, 120, 250], where: ["supermarche", "boutique", "artisan"],
    qtyFor: (a) => (coldish(a) ? 3 : 1),
    name: { fr: "Gilets en maille", en: "Knitted cardigans", ar: "جيليات ديال التريكو" },
    why: { fr: "Faciles à ajouter ou à enlever selon la température.", en: "Easy to add or remove with the temperature.", ar: "ساهلين تزيديهم ولا تحيديهم على حساب الحرارة." } },
  { id: "bonnets", category: "vetements", emoji: "🧢", priority: "useful", qty: 2, perBaby: true, price: [20, 45, 90], where: ["supermarche", "boutique"],
    name: { fr: "Bonnets de naissance et chaussettes", en: "Newborn hats and socks", ar: "الطاكيات ديال الزيادة والتقاشر" },
    why: { fr: "Bébé perd sa chaleur par la tête les premiers jours.", en: "Babies lose heat through their head in the first days.", ar: "البيبي كيضيّع السخانة من الراس فالأيام الأولى." } },
  { id: "combinaison", category: "vetements", emoji: "🧥", priority: "must", perBaby: true, when: coldish, price: [150, 280, 550], where: ["supermarche", "boutique"],
    name: { fr: "Combinaison chaude pour sortir", en: "Warm pramsuit", ar: "كومبيني سخونة للخرجات" },
    why: { fr: "Pour les sorties en hiver ou en montagne.", en: "For outings in winter or in the mountains.", ar: "للخرجات فالشتا ولا فالجبل." } },
  { id: "chapeau-soleil", category: "vetements", emoji: "👒", priority: "must", perBaby: true, when: warm, price: [40, 80, 150], where: ["supermarche", "boutique"],
    name: { fr: "Chapeau de soleil", en: "Sun hat", ar: "شابو ديال الشمس" },
    why: { fr: "Bébé ne doit pas être exposé au soleil direct.", en: "Babies shouldn't be in direct sun.", ar: "البيبي ما خاصوش يتعرض للشمس نيشان." } },
  { id: "caftan-local", category: "vetements", emoji: "🇲🇦", priority: "bonus", perBaby: true, when: (a) => a.prefs.includes("local"), price: [150, 350, 800], where: ["artisan", "enligne"],
    name: { fr: "Tenue traditionnelle faite au Maroc", en: "Moroccan-made traditional outfit", ar: "لبسة تقليدية صناعة مغربية" },
    why: { fr: "Une jolie idée de cadeau pour les grands-parents.", en: "A lovely gift idea for grandparents.", ar: "فكرة زوينة ديال الهدية للجد والجدة." } },

  // ——— Sorties ———
  { id: "siege-auto", category: "sorties", emoji: "🚗", priority: "must", perBaby: true, price: [700, 1500, 3200], examples: ["Coque groupe 0+ homologuée", "Joie / Chicco", "Maxi-Cosi / Cybex i-Size"], where: ["boutique", "enligne"],
    priorityFor: (a) => (a.car === "yes" ? "must" : "useful"),
    name: { fr: "Siège auto coque (groupe 0+ ou i-Size)", en: "Infant car seat (group 0+ or i-Size)", ar: "كرسي الطوموبيل ديال الزيادة (0+ ولا i-Size)" },
    why: { fr: "Toujours neuf, même pour le trajet de retour de la maternité, y compris en taxi.", en: "Always new, even for the trip home from the maternity ward, taxis included.", ar: "ديما جديد، حتى فالطريق ديال الرجوع من الماطيرنيتي، وحتى فالطاكسي." } },
  { id: "poussette", category: "sorties", emoji: "🚼", priority: "must", reusable: true, secondhandOk: true, price: [1300, 3200, 7500], examples: ["Poussette pliable légère", "Joie / Chicco", "Cybex / Bugaboo"], where: ["boutique", "enligne"],
    priorityFor: (a) => (a.home === "stairs" ? "useful" : "must"),
    name: { fr: "Poussette compatible nouveau-né", en: "Newborn-friendly stroller", ar: "كروسة مناسبة للزيادة" },
    why: { fr: "Vérifiez qu'elle s'allonge complètement et qu'elle passe dans votre coffre ou votre entrée.", en: "Check it lies fully flat and fits your boot or doorway.", ar: "تأكدي بلي كتمدّ مزيان وكتدخل فالكوفر ولا فالباب." } },
  { id: "porte-bebe", category: "sorties", emoji: "🤱", priority: "useful", reusable: true, price: [200, 650, 1500], examples: ["Écharpe de portage", "Porte-bébé physiologique", "Ergobaby / Babybjörn"], where: ["boutique", "enligne"],
    priorityFor: (a) => (a.home === "stairs" ? "must" : "useful"),
    name: { fr: "Porte-bébé ou écharpe", en: "Baby carrier or wrap", ar: "حمّالة البيبي ولا الإيشارب" },
    why: { fr: "Libère les mains et calme bébé. Sans ascenseur, il remplace souvent la poussette.", en: "Frees your hands and soothes baby. Without a lift, it often replaces the stroller.", ar: "كتخلي يديك حرّين وكتهدّن البيبي. بلا أسانسور، غالبا كتعوّض الكروسة." } },
  { id: "sac-langer", category: "sorties", emoji: "🎒", priority: "useful", price: [150, 400, 900], where: ["supermarche", "boutique", "enligne"],
    name: { fr: "Sac à langer", en: "Changing bag", ar: "صاك التبديل" },
    why: { fr: "Un grand sac à dos avec un matelas nomade fait aussi l'affaire.", en: "A big backpack with a travel mat works too.", ar: "حتى صاك كبير ديال الظهر مع ماطلا صغيرة كيقضي الغرض." } },
  { id: "ombrelle", category: "sorties", emoji: "⛱️", priority: "useful", when: warm, price: [70, 130, 250], where: ["boutique", "enligne"],
    name: { fr: "Voile ou ombrelle de poussette", en: "Stroller sunshade", ar: "ظلّالة ديال الكروسة" },
    why: { fr: "Évitez de couvrir la poussette d'un lange : la chaleur monte très vite dessous.", en: "Don't drape a cloth over the stroller: it gets very hot underneath.", ar: "ما تغطّيش الكروسة بإيزار: السخانة كتطلع بزاف لتحت." } },
  { id: "chanceliere", category: "sorties", emoji: "🧣", priority: "useful", when: coldish, price: [150, 300, 600], where: ["boutique", "enligne"],
    name: { fr: "Chancelière de poussette", en: "Stroller footmuff", ar: "صاك سخون ديال الكروسة" },
    why: { fr: "Garde bébé au chaud dehors, sans couverture qui glisse.", en: "Keeps baby warm outside, with no blanket slipping off.", ar: "كيخلي البيبي سخون برا، بلا غطا اللي كيطيح." } },

  // ——— Santé ———
  { id: "thermometre", category: "sante", emoji: "🌡️", priority: "must", price: [80, 220, 500], examples: ["Thermomètre digital", "Thermomètre flexible rapide", "Thermomètre frontal sans contact"], where: ["parapharmacie"],
    name: { fr: "Thermomètre", en: "Thermometer", ar: "ميزان الحرارة" },
    why: { fr: "Avant 3 mois, 38 °C ou plus : appelez le pédiatre sans attendre.", en: "Under 3 months, 38 °C or more: call the paediatrician right away.", ar: "قبل 3 شهور، 38 درجة ولا كثر: عيطي للطبيب ديغيا." } },
  { id: "mouche-bebe", category: "sante", emoji: "👃", priority: "must", price: [40, 90, 220], examples: ["Mouche-bébé à embout", "Mouche-bébé à aspiration buccale", "Mouche-bébé électrique"], where: ["parapharmacie"],
    name: { fr: "Mouche-bébé", en: "Nasal aspirator", ar: "شفّاط النيف" },
    why: { fr: "Bébé ne sait pas se moucher, et respire par le nez.", en: "Babies can't blow their nose, and breathe through it.", ar: "البيبي ما كيعرفش يمخّط، وكيتنفس من النيف." } },
  { id: "trousse-soins", category: "sante", emoji: "🩹", priority: "useful", price: [60, 110, 200], where: ["parapharmacie"],
    name: { fr: "Trousse de base : compresses stériles, antiseptique doux", en: "Basic kit: sterile gauze, gentle antiseptic", ar: "كيت أساسي: كومبريسات معقّمين، مطهّر خفيف" },
    why: { fr: "Pour les soins du cordon, selon les conseils de la maternité.", en: "For cord care, as advised by the maternity ward.", ar: "للعناية بالسرّة، على حساب نصائح الماطيرنيتي." } },
  { id: "humidificateur", category: "sante", emoji: "💨", priority: "bonus", when: (a) => a.region === "hot" || a.season === "winter", price: [250, 500, 1000], where: ["boutique", "enligne"],
    name: { fr: "Humidificateur d'air", en: "Air humidifier", ar: "مرطّب الهوا" },
    why: { fr: "Utile quand l'air est très sec, par forte chaleur ou avec le chauffage.", en: "Useful when the air is very dry, in heat waves or with heating on.", ar: "كينفع منين الهوا ناشف بزاف، فالسخانة ولا مع الشوفاج." } },

  // ——— Éveil ———
  { id: "transat", category: "eveil", emoji: "🪑", priority: "useful", reusable: true, secondhandOk: true, price: [300, 750, 1800], where: ["boutique", "enligne"],
    name: { fr: "Transat", en: "Baby bouncer", ar: "ترانزات (كرسي الهزّان)" },
    why: { fr: "Pour garder bébé près de vous pendant que vous mangez ou cuisinez.", en: "To keep baby near you while you eat or cook.", ar: "باش يبقى البيبي حداك وانتي كتاكلي ولا كتطيبي." } },
  { id: "tapis-eveil", category: "eveil", emoji: "🧩", priority: "bonus", reusable: true, secondhandOk: true, price: [250, 550, 1100], where: ["boutique", "enligne"],
    name: { fr: "Tapis d'éveil", en: "Play gym", ar: "زربية اللعب" },
    why: { fr: "Bébé commence à s'y intéresser vers 2 ou 3 mois.", en: "Babies start enjoying it around 2 or 3 months.", ar: "البيبي كيبدا يتهلّا فيها تقريبا فالشهر 2 ولا 3." } },
  { id: "mobile", category: "eveil", emoji: "🎠", priority: "bonus", reusable: true, price: [150, 350, 700], where: ["boutique", "enligne", "artisan"],
    name: { fr: "Mobile musical", en: "Musical mobile", ar: "موبيل بالموسيقى" },
    why: { fr: "Une jolie idée de cadeau pour la chambre.", en: "A nice gift idea for the nursery.", ar: "فكرة زوينة ديال الهدية للبيت." } },
  { id: "doudou", category: "eveil", emoji: "🐰", priority: "bonus", perBaby: true, price: [60, 150, 350], where: ["boutique", "artisan"],
    name: { fr: "Doudou et hochets", en: "Comforter and rattles", ar: "دودو ولعب الصوت" },
    why: { fr: "Le doudou ne va dans le lit qu'à partir de quelques mois.", en: "The comforter only goes in the bed after a few months.", ar: "الدودو ما كيدخل للناموسية حتى من بعد شي شهور." } },

  // ——— Maman ———
  { id: "ceinture", category: "maman", emoji: "🎗️", priority: "bonus", price: [150, 300, 600], where: ["parapharmacie", "boutique"],
    name: { fr: "Ceinture de soutien post-partum", en: "Postpartum support belt", ar: "الحزام ديال من بعد الولادة" },
    why: { fr: "Demandez l'avis de la sage-femme, surtout après une césarienne.", en: "Ask your midwife, especially after a C-section.", ar: "سولي القابلة، خصوصا من بعد القيصرية." } },
  { id: "bouteille", category: "maman", emoji: "🥤", priority: "useful", price: [50, 120, 250], where: ["supermarche"],
    name: { fr: "Grande gourde", en: "Large water bottle", ar: "قرعة ديال الما كبيرة" },
    why: { fr: "Bien boire aide à récupérer, encore plus quand on allaite.", en: "Drinking plenty helps recovery, even more when breastfeeding.", ar: "شرب الما مزيان كيعاون فالتعافي، كثر منين كترضعي." } },
  { id: "coussin-maman", category: "maman", emoji: "🧸", priority: "bonus", price: [150, 350, 800], where: ["supermarche", "boutique", "artisan"],
    name: { fr: "Coussin de siège ou coussin de confort", en: "Seat or comfort cushion", ar: "مخدة الراحة للقعدة" },
    why: { fr: "Rend les premières semaines plus douces.", en: "Makes the first weeks gentler.", ar: "كتخلي السيمانات الأولى أريح." } },

  // ——— Sbou3 ———
  { id: "sbou3-tenue", category: "sbou3", emoji: "👑", priority: "useful", perBaby: true, when: (a) => a.prefs.includes("sbou3"), price: [200, 500, 1200], where: ["artisan", "boutique"],
    name: { fr: "Tenue de bébé pour le Sbou3", en: "Baby's Sbou3 outfit", ar: "لبسة البيبي ديال السبوع" },
    why: { fr: "Une gandoura ou un petit caftan en coton doux, sans perles qui se détachent.", en: "A soft cotton gandoura or small kaftan, with no loose beads.", ar: "ݣندورة ولا قفطان صغير ديال القطن الرطب، بلا عقيق اللي يقدر يطيح." } },
  { id: "sbou3-maman", category: "sbou3", emoji: "✨", priority: "bonus", when: (a) => a.prefs.includes("sbou3"), price: [500, 1500, 4000], where: ["artisan", "boutique"],
    name: { fr: "Tenue de maman pour le Sbou3", en: "Mum's Sbou3 outfit", ar: "لبسة الماما ديال السبوع" },
    why: { fr: "Choisissez une coupe confortable, qui permet d'allaiter.", en: "Choose a comfortable cut that allows breastfeeding.", ar: "ختاري فصالة مريحة، اللي كتخليك ترضعي." } },
  { id: "sbou3-cadeaux", category: "sbou3", emoji: "🎁", priority: "useful", when: (a) => a.prefs.includes("sbou3"), price: [300, 900, 2500], where: ["artisan", "boutique", "enligne"],
    name: { fr: "Petits cadeaux pour les invités", en: "Small gifts for guests", ar: "هدايا صغار للضياف" },
    why: { fr: "Dragées, boîtes décorées ou petits savons, selon le nombre d'invités.", en: "Sugared almonds, decorated boxes or small soaps, depending on guests.", ar: "الدراجي، علب مزوقين ولا صوابن صغار، على حساب عدد الضياف." } },
  { id: "sbou3-deco", category: "sbou3", emoji: "🎈", priority: "bonus", when: (a) => a.prefs.includes("sbou3"), price: [300, 800, 2000], where: ["boutique", "enligne"],
    name: { fr: "Décoration et coin photo", en: "Decoration and photo corner", ar: "الديكور وركن التصاور" },
    why: { fr: "Une belle idée de participation à plusieurs pour la famille.", en: "A nice group gift idea for the family.", ar: "فكرة زوينة باش تشاركو فيها العائلة بجوج ولا كثر." } },

  // ——— Anniversaire ——— (ado et adulte : pas de jouets ni de tenue d'enfant, les cadeaux sont dans « Cadeaux perso »)
  { id: "anniv-gateau", category: "anniversaire", emoji: "🎂", priority: "must", when: (a) => a.prefs.includes("anniversaire"), price: [250, 500, 1200], where: ["artisan", "boutique"],
    name: { fr: "Gâteau d'anniversaire", en: "Birthday cake", ar: "حلوة عيد الميلاد" },
    why: { fr: "Le cœur de la fête. Commandez-le quelques jours avant chez un pâtissier.", en: "The heart of the party. Order it a few days ahead from a pastry shop.", ar: "هي القلب ديال الحفلة. طلبيها شي أيام قبل عند الحلواني." } },
  { id: "anniv-deco", category: "anniversaire", emoji: "🎈", priority: "useful", when: (a) => a.party !== "no" && a.prefs.includes("anniversaire"), price: [150, 400, 1000], where: ["boutique", "enligne"],
    name: { fr: "Décoration : ballons, guirlande et bougies", en: "Decoration: balloons, banner and candles", ar: "الديكور: البالونات، الݣيرلاند والشمع" },
    why: { fr: "Une belle idée à offrir à plusieurs, pour des photos réussies.", en: "A nice group gift, for great photos.", ar: "فكرة زوينة يهديوها بزوج ولا كثر، باش يخرجو التصاور زوينين." } },
  { id: "anniv-tenue", category: "anniversaire", emoji: "👗", priority: "useful", when: (a) => a.prefs.includes("anniversaire") && isChild(a), price: [150, 350, 800], where: ["boutique", "enligne"],
    name: { fr: "Tenue de fête pour l'enfant", en: "Party outfit for the child", ar: "لبسة الحفلة للدري" },
    why: { fr: "Prenez une taille au-dessus, elle servira plus longtemps.", en: "Take one size up so it lasts longer.", ar: "خودي قياس فوق، باش تبقى تخدم مدة أطول." } },
  { id: "anniv-jouet", category: "anniversaire", emoji: "🧸", priority: "useful", when: (a) => a.prefs.includes("anniversaire") && isChild(a), price: [150, 400, 1000], where: ["boutique", "enligne"],
    name: { fr: "Jouet adapté à son âge", en: "Age-appropriate toy", ar: "لعبة مناسبة للعمر ديالو" },
    why: { fr: "Vérifiez l'âge indiqué sur la boîte et l'absence de petites pièces avant 3 ans.", en: "Check the age on the box, and no small parts under 3.", ar: "شوفي العمر المكتوب فالكارطونة، وبلا طرفات صغار قبل 3 سنين." } },
  { id: "anniv-livres", category: "anniversaire", emoji: "📚", priority: "useful", when: (a) => a.prefs.includes("anniversaire") && isChild(a), price: [80, 200, 450], where: ["boutique", "enligne"],
    name: { fr: "Livres illustrés", en: "Picture books", ar: "كتب مصورة" },
    why: { fr: "Un cadeau qui dure, en français, en arabe ou bilingue.", en: "A lasting gift, in French, Arabic or bilingual.", ar: "هدية كتبقى، بالفرنسية، بالعربية ولا بجوج." } },
  { id: "anniv-porteur", category: "anniversaire", emoji: "🚲", priority: "bonus", when: (a) => a.prefs.includes("anniversaire") && (a.age === "a1" || a.age === "a2"), price: [300, 700, 1500], where: ["boutique", "enligne"],
    name: { fr: "Porteur ou draisienne", en: "Ride-on or balance bike", ar: "بورتور ولا بيكالة بلا بيدالات" },
    why: { fr: "Le grand cadeau à partager entre oncles, tantes et grands-parents.", en: "The big gift to share between uncles, aunts and grandparents.", ar: "الهدية الكبيرة اللي يتشاركو فيها الخوال، العمات والجدود." } },
  { id: "anniv-velo", category: "anniversaire", emoji: "🚲", priority: "bonus", when: (a) => a.prefs.includes("anniversaire") && (a.age === "a3" || a.age === "a4"), price: [400, 900, 1800], where: ["boutique", "enligne"],
    name: { fr: "Draisienne ou premier vélo", en: "Balance bike or first bike", ar: "بيكالة بلا بيدالات ولا أول بيكالة" },
    why: { fr: "Avec un casque à sa taille. Le grand cadeau à partager entre oncles, tantes et grands-parents.", en: "With a helmet that fits. The big gift to share between uncles, aunts and grandparents.", ar: "مع كاسك على قدّو. الهدية الكبيرة اللي يتشاركو فيها الخوال، العمات والجدود." } },
  // À 1 an, les invités sont surtout des adultes : pas de petits cadeaux pour les enfants.
  { id: "anniv-invites", category: "anniversaire", emoji: "🎁", priority: "bonus", when: (a) => a.party !== "no" && a.prefs.includes("anniversaire") && isChild(a) && a.age !== "a1", price: [150, 400, 1000], where: ["boutique", "enligne"],
    name: { fr: "Petits cadeaux pour les enfants invités", en: "Small favours for the children invited", ar: "هدايا صغار للدراري المعروضين" },
    why: { fr: "Un petit sachet par enfant : bonbons, crayons ou bulles.", en: "A small bag per child: sweets, crayons or bubbles.", ar: "ساشي صغير لكل دري: حلوى، أقلام ولا الصابون ديال البوللات." } },
  { id: "anniv-photo", category: "anniversaire", emoji: "📸", priority: "bonus", when: (a) => a.prefs.includes("anniversaire"), price: [300, 800, 2000], where: ["artisan", "enligne"],
    name: { fr: "Séance photo ou album souvenir", en: "Photo shoot or memory album", ar: "سيونس ديال التصاور ولا ألبوم" },
    why: { fr: "Les souvenirs de cet âge passent vite, les photos restent.", en: "These years fly by, the photos stay.", ar: "هاد العمر كيدوز بالزربة، والتصاور كيبقاو." } },
];

export const ITEMS: Item[] = [...BABY_ITEMS, ...GIFT_ITEMS];

export const SHOP_LABEL: Record<Shop, Text> = {
  supermarche: { fr: "Grande surface", en: "Supermarket", ar: "المارشي الكبير" },
  parapharmacie: { fr: "Parapharmacie", en: "Pharmacy", ar: "البارافارماسي" },
  boutique: { fr: "Boutique", en: "Shop", ar: "محل" },
  enligne: { fr: "En ligne", en: "Online", ar: "فالأنترنت" },
  artisan: { fr: "Artisan ou créatrice", en: "Local maker", ar: "صانع ولا صانعة" },
};

export const PRIORITY_LABEL: Record<Priority, Text> = {
  must: { fr: "Indispensable", en: "Must-have", ar: "ضروري" },
  useful: { fr: "Pratique", en: "Handy", ar: "مفيد" },
  bonus: { fr: "Bonus", en: "Nice to have", ar: "زيادة" },
};

export const TIER_LABEL: Record<Tier, Text> = {
  essentiel: { fr: "Essentiel", en: "Essential", ar: "الأساسي" },
  confort: { fr: "Confort", en: "Comfort", ar: "الراحة" },
  premium: { fr: "Premium", en: "Premium", ar: "بريميوم" },
};

export function getItem(id: string): Item | undefined {
  return ITEMS.find((i) => i.id === id);
}
