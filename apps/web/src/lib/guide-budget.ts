import type { Guide } from "@/lib/guides";

/**
 * Étude « Budget naissance au Maroc 2026 » (pour la presse et les liens entrants), 2026-11-24.
 * Calcul : pour chaque indispensable, les vrais modèles trouvés dans les 6 boutiques partenaires (12 348 produits,
 * mêmes correspondances que le quiz, table mn_idea_models), prix au 20e, 50e et 80e centile, multipliés par la quantité conseillée.
 */
type Row = { id: string; fr: string; ar: string; qty: number; n: number; low: number; mid: number; high: number };
type Group = { fr: string; ar: string; rows: Row[] };

export const BUDGET_DATE = "2026-11-24";
export const BUDGET: Group[] = [
  { fr: "Sommeil", ar: "النوم", rows: [
    { id: "lit-barreaux", fr: "Lit bébé", ar: "سرير الرضيع", qty: 1, n: 22, low: 1117, mid: 1274, high: 1990 },
    { id: "matelas", fr: "Matelas", ar: "فراش السرير", qty: 1, n: 13, low: 290, mid: 700, high: 930 },
    { id: "draps", fr: "Draps housses", ar: "أغطية الفراش", qty: 3, n: 43, low: 110, mid: 130, high: 226 },
    { id: "gigoteuse", fr: "Gigoteuses", ar: "أكياس النوم", qty: 2, n: 14, low: 229, mid: 280, high: 299 },
    { id: "babyphone", fr: "Babyphone", ar: "جهاز مراقبة الرضيع", qty: 1, n: 37, low: 1350, mid: 1800, high: 2372 },
  ] },
  { fr: "Repas", ar: "الرضاعة", rows: [
    { id: "biberons", fr: "Biberons", ar: "رضّاعات", qty: 4, n: 515, low: 89, mid: 139, high: 185 },
    { id: "sterilisateur", fr: "Stérilisateur", ar: "جهاز التعقيم", qty: 1, n: 47, low: 580, mid: 750, high: 1257 },
    { id: "tire-lait", fr: "Tire-lait", ar: "شفّاط الحليب", qty: 1, n: 83, low: 394, mid: 890, high: 1930 },
    { id: "coussin-allaitement", fr: "Coussin d'allaitement", ar: "وسادة الرضاعة", qty: 1, n: 60, low: 558, mid: 801, high: 890 },
  ] },
  { fr: "Change et bain", ar: "التغيير والاستحمام", rows: [
    { id: "couches", fr: "Paquets de couches", ar: "علب الحفاضات", qty: 4, n: 208, low: 81, mid: 132, high: 190 },
    { id: "lingettes", fr: "Paquets de lingettes", ar: "علب المناديل المبللة", qty: 6, n: 81, low: 49, mid: 86, high: 170 },
    { id: "creme-change", fr: "Crème pour le change", ar: "كريم الحفاض", qty: 1, n: 54, low: 44, mid: 78, high: 108 },
    { id: "liniment", fr: "Liniment", ar: "لينيمنت", qty: 1, n: 45, low: 88, mid: 117, high: 168 },
    { id: "baignoire", fr: "Baignoire", ar: "حوض الاستحمام", qty: 1, n: 91, low: 447, mid: 1049, high: 1599 },
    { id: "matelas-langer", fr: "Matelas ou table à langer", ar: "فرشة أو طاولة التغيير", qty: 1, n: 51, low: 590, mid: 1390, high: 1950 },
  ] },
  { fr: "Vêtements", ar: "الملابس", rows: [
    { id: "bodies", fr: "Bodies", ar: "بودي", qty: 8, n: 154, low: 75, mid: 160, high: 339 },
    { id: "pyjamas", fr: "Pyjamas", ar: "بيجامات", qty: 6, n: 219, low: 114, mid: 229, high: 249 },
    { id: "gilets", fr: "Gilets", ar: "سترات", qty: 2, n: 27, low: 305, mid: 349, high: 391 },
    { id: "bonnets", fr: "Bonnets et chaussettes", ar: "قبعات وجوارب", qty: 2, n: 90, low: 65, mid: 130, high: 199 },
    { id: "combinaison", fr: "Combinaison chaude", ar: "بذلة دافئة", qty: 1, n: 16, low: 140, mid: 284, high: 420 },
  ] },
  { fr: "Sorties", ar: "الخروج", rows: [
    { id: "poussette", fr: "Poussette", ar: "عربة الأطفال", qty: 1, n: 106, low: 1499, mid: 2599, high: 5999 },
    { id: "siege-auto", fr: "Siège auto", ar: "مقعد السيارة", qty: 1, n: 64, low: 1454, mid: 2400, high: 3936 },
    { id: "porte-bebe", fr: "Porte-bébé", ar: "حامل الرضيع", qty: 1, n: 60, low: 270, mid: 380, high: 482 },
    { id: "sac-langer", fr: "Sac à langer", ar: "حقيبة التغيير", qty: 1, n: 64, low: 391, mid: 594, high: 1080 },
  ] },
  { fr: "Santé", ar: "الصحة", rows: [
    { id: "thermometre", fr: "Thermomètre", ar: "ميزان الحرارة", qty: 1, n: 66, low: 46, mid: 74, high: 260 },
    { id: "mouche-bebe", fr: "Mouche-bébé", ar: "شفّاط الأنف", qty: 1, n: 24, low: 38, mid: 63, high: 1550 },
    { id: "serum-phy", fr: "Sérum physiologique", ar: "محلول ملحي", qty: 2, n: 27, low: 22, mid: 44, high: 68 },
  ] },
];

const sum = (rows: Row[], k: "low" | "mid" | "high") => rows.reduce((s, r) => s + r.qty * r[k], 0);
const all = BUDGET.flatMap((g) => g.rows);
export const BUDGET_TOTAL = { low: sum(all, "low"), mid: sum(all, "mid"), high: sum(all, "high") };
const models = all.reduce((s, r) => s + r.n, 0);
const round = (n: number) => Math.round(n / 100) * 100;
const dh = (n: number, lang: "fr" | "ar") => (lang === "ar" ? `${n} درهم` : `${n.toLocaleString("fr-FR").replace(/ /g, " ")} DH`);
const big = ["poussette", "siege-auto", "lit-barreaux", "matelas", "babyphone"];
const bigShare = Math.round((100 * sum(all.filter((r) => big.includes(r.id)), "mid")) / BUDGET_TOTAL.mid);
const sorties = BUDGET.find((g) => g.fr === "Sorties")!.rows;
const poussette = sorties[0];

function table(lang: "fr" | "ar") {
  const head = lang === "ar" ? ["المنتج", "الكمية", "ذكي", "متوازن", "مميز"] : ["Article", "Qté", "Malin", "Équilibré", "Premium"];
  const n = (v: number) => lang === "ar" ? String(v) : v.toLocaleString("fr-FR").replace(/[\u202f\u00a0]/g, " ");
  const rows = BUDGET.flatMap((g) => [
    [`**${g[lang]}**`, "", "", "", ""],
    ...g.rows.map((r) => [r[lang], String(r.qty), n(r.qty * r.low), n(r.qty * r.mid), n(r.qty * r.high)]),
  ]);
  rows.push([lang === "ar" ? "**المجموع**" : "**Total**", "", `**${n(BUDGET_TOTAL.low)}**`, `**${n(BUDGET_TOTAL.mid)}**`, `**${n(BUDGET_TOTAL.high)}**`]);
  return { head, rows };
}

export const BUDGET_GUIDES: Guide[] = [
  {
    slug: "budget-naissance-maroc",
    image: "liste-de-naissance-maroc",
    cta: "/liste-de-naissance",
    title: "Budget naissance au Maroc 2026 : combien coûte l'arrivée de bébé ?",
    description: `Étude sur ${models.toLocaleString("fr-FR")} prix réels relevés dans 6 boutiques bébé au Maroc : de ${dh(round(BUDGET_TOTAL.low), "fr")} à ${dh(round(BUDGET_TOTAL.high), "fr")} pour les 27 indispensables.`,
    emoji: "📊",
    updated: BUDGET_DATE,
    minutes: 5,
    body: [
      { p: `Combien faut-il prévoir pour accueillir un bébé au Maroc ? Pour répondre avec des chiffres plutôt qu'avec des impressions, nous avons relevé les prix de **${models.toLocaleString("fr-FR")} modèles** correspondant aux 27 indispensables d'une liste de naissance, dans 6 boutiques bébé marocaines en ligne, le 24 novembre 2026.` },
      { h2: "Les chiffres clés" },
      { ul: [
        `**${dh(round(BUDGET_TOTAL.low), "fr")}** pour tout équiper en choix malin (les petits prix bien choisis).`,
        `**${dh(round(BUDGET_TOTAL.mid), "fr")}** en choix équilibré (le prix du milieu de chaque article).`,
        `**${dh(round(BUDGET_TOTAL.high), "fr")}** en premium (les beaux modèles).`,
        `**${bigShare} %** du budget équilibré part dans 5 gros achats : poussette, siège auto, lit, matelas et babyphone.`,
        `La poussette a l'écart le plus fort : de ${dh(poussette.low, "fr")} à ${dh(poussette.high, "fr")}, soit **${Math.round(poussette.high / poussette.low)} fois plus**.`,
      ] },
      { h2: "Le détail, article par article" },
      { p: "Prix en dirhams pour la quantité conseillée." },
      { table: table("fr") },
      { h2: "Méthode" },
      { p: `Pour chaque article, nous gardons les vrais modèles en vente (prix supérieur à zéro), en excluant les accessoires et pièces de rechange (un drap housse n'est pas un berceau, une valve n'est pas un tire-lait). **Malin** = prix au 20e centile, **Équilibré** = prix médian, **Premium** = prix au 80e centile, multipliés par la quantité conseillée. Les prix varient selon les villes et les promotions : ce sont des repères, pas des devis.` },
      { h2: "Comment réduire la facture" },
      { ul: [
        "**Partagez les gros achats** : une poussette ou un siège auto peut être offert par plusieurs proches ensemble.",
        "**Mélangez les gammes** : premium pour le siège auto et le matelas, malin pour les bodies et les draps.",
        "**La seconde main** marche bien pour la poussette, le lit ou la baignoire. Le siège auto et le matelas, eux, s'achètent neufs.",
        "**Une liste de naissance** évite les doublons : chacun voit ce qui est déjà offert.",
      ] },
      { p: "Journalistes et blogueurs : vous pouvez reprendre ces chiffres en citant unkado.com comme source, avec un lien vers cette page." },
    ],
  },
  {
    slug: "budget-naissance-maroc",
    lang: "ar",
    image: "liste-de-naissance-maroc",
    cta: "/liste-de-naissance",
    title: "ميزانية الولادة في المغرب 2026: كم يكلّف استقبال المولود؟",
    description: `دراسة على ${models} سعرًا حقيقيًا من 6 متاجر للرضّع في المغرب: من ${dh(round(BUDGET_TOTAL.low), "ar")} إلى ${dh(round(BUDGET_TOTAL.high), "ar")} لـ27 غرضًا أساسيًا.`,
    emoji: "📊",
    updated: BUDGET_DATE,
    minutes: 5,
    body: [
      { p: `كم ينبغي أن نخصّص لاستقبال مولود في المغرب؟ لنجيب بالأرقام لا بالانطباعات، جمعنا أسعار **${models} نموذجًا** تقابل 27 غرضًا أساسيًا في قائمة الولادة، من 6 متاجر مغربية للرضّع على الإنترنت، بتاريخ 24 نونبر 2026.` },
      { h2: "أهم الأرقام" },
      { ul: [
        `**${dh(round(BUDGET_TOTAL.low), "ar")}** لتجهيز كل شيء باختيار ذكي (أسعار منخفضة مختارة بعناية).`,
        `**${dh(round(BUDGET_TOTAL.mid), "ar")}** باختيار متوازن (السعر الأوسط لكل غرض).`,
        `**${dh(round(BUDGET_TOTAL.high), "ar")}** باختيار مميز (أجمل النماذج).`,
        `**${bigShare}٪** من الميزانية المتوازنة تذهب إلى 5 مشتريات كبيرة: العربة، ومقعد السيارة، والسرير، والفراش، وجهاز المراقبة.`,
        `أكبر فرق في عربة الأطفال: من ${dh(poussette.low, "ar")} إلى ${dh(poussette.high, "ar")}، أي **${Math.round(poussette.high / poussette.low)} أضعاف**.`,
      ] },
      { h2: "التفاصيل غرضًا غرضًا" },
      { p: "الأسعار بالدرهم للكمية المقترحة." },
      { table: table("ar") },
      { h2: "المنهجية" },
      { p: "لكل غرض نحتفظ بالنماذج المعروضة للبيع فعلًا، ونستبعد الإكسسوارات وقطع الغيار (غطاء الفراش ليس مهدًا، والصمام ليس شفّاط حليب). **اختيار ذكي** = سعر المئين العشرين، **متوازن** = السعر الوسيط، **مميز** = سعر المئين الثمانين، مضروبًا في الكمية المقترحة. تختلف الأسعار حسب المدن والتخفيضات، فهي مؤشرات لا عروض أسعار." },
      { h2: "كيف نخفّض التكلفة" },
      { ul: [
        "**تقاسم المشتريات الكبيرة**: يمكن لعدّة أقارب أن يهدوا العربة أو مقعد السيارة معًا.",
        "**المزج بين الفئات**: مميز لمقعد السيارة والفراش، وذكي للبودي والأغطية.",
        "**المستعمل** مناسب للعربة والسرير وحوض الاستحمام. أما مقعد السيارة والفراش فيُشتريان جديدين.",
        "**قائمة الولادة** تمنع تكرار الهدايا: يرى الجميع ما قُدّم من قبل.",
      ] },
      { p: "للصحفيين والمدوّنين: يمكنكم نقل هذه الأرقام مع ذكر unkado.com مصدرًا ووضع رابط إلى هذه الصفحة." },
    ],
  },
];
