import type { CategoryId, Locale } from "@mamanona/shared";

/**
 * Page « liste de naissance » : les indispensables par pièce, avec le prix habituel au Maroc
 * (prix médian des vrais modèles de nos boutiques partenaires, relevé le 2026-11-24 sur apps/api/data/boutiques.json).
 * Analyse Google du 2026-11-24 : 7 premiers résultats sur 10 ont une checklist par pièce ; aucun n'a de prix en dirhams.
 */
export const PRIX_DATE = "2026-11-24";
export const PRIX_PRODUITS = 12348;
export const PRIX_BOUTIQUES = 6;

/** id de l'idée (catalogue partagé), quantité conseillée, nombre de modèles trouvés, prix médian en DH. */
export const NAISSANCE_PRIX: { cat: CategoryId; rows: { id: string; qty?: number; n: number; med: number }[] }[] = [
  { cat: "valise", rows: [ { id: "valise-pyjamas-bebe", qty: 3, n: 219, med: 229 }, { id: "valise-serviettes", qty: 2, n: 18, med: 68 } ] },
  { cat: "sommeil", rows: [ { id: "lit-barreaux", qty: 1, n: 33, med: 1190 }, { id: "matelas", qty: 1, n: 16, med: 700 }, { id: "draps", qty: 3, n: 43, med: 130 }, { id: "gigoteuse", qty: 2, n: 14, med: 280 } ] },
  { cat: "repas", rows: [ { id: "biberons", n: 515, med: 139 }, { id: "goupillon", qty: 1, n: 58, med: 90 }, { id: "coussinets", qty: 2, n: 39, med: 105 } ] },
  { cat: "change", rows: [ { id: "couches", n: 208, med: 135 }, { id: "creme-change", qty: 1, n: 54, med: 79 }, { id: "liniment", qty: 1, n: 45, med: 117 } ] },
  { cat: "vetements", rows: [ { id: "bodies", qty: 8, n: 154, med: 160 }, { id: "pyjamas", qty: 6, n: 219, med: 229 }, { id: "combinaison", qty: 1, n: 16, med: 289 } ] },
  { cat: "sorties", rows: [ { id: "siege-auto", qty: 1, n: 68, med: 2200 }, { id: "poussette", qty: 1, n: 117, med: 2390 } ] },
  { cat: "sante", rows: [ { id: "thermometre", qty: 1, n: 66, med: 76 }, { id: "mouche-bebe", qty: 1, n: 24, med: 67 }, { id: "serum-phy", qty: 2, n: 27, med: 44 } ] },
];

type T = Record<Locale, string>;
export const PRIX_T: Record<"h" | "lead" | "qty" | "price" | "models" | "source" | "updated" | "pdf" | "pdfTitle" | "pdfSub" | "total" | "cta" | "study", T> = {
  study: { fr: "Étude : le budget naissance au Maroc en 2026", en: "Study: baby budget in Morocco in 2026", ar: "دراسة: ميزانية الولادة في المغرب سنة 2026" },
  updated: { fr: "Mis à jour le 24 novembre 2026", en: "Updated on 24 November 2026", ar: "آخر تحديث: 24 نونبر 2026" },
  pdf: { fr: "Télécharger la checklist (PDF)", en: "Download the checklist (PDF)", ar: "حمّلي القائمة (PDF)" },
  pdfTitle: { fr: "Ma checklist de naissance", en: "My baby checklist", ar: "قائمتي لاستقبال المولود" },
  pdfSub: {
    fr: "Les indispensables pour bébé, pièce par pièce, avec la quantité conseillée et le prix habituel au Maroc.",
    en: "Baby essentials, room by room, with the suggested quantity and the usual price in Morocco.",
    ar: "أساسيات المولود، قسمًا قسمًا، مع الكمية المقترحة والسعر المعتاد في المغرب.",
  },
  total: { fr: "Budget indicatif pour tout", en: "Rough budget for everything", ar: "الميزانية التقريبية للكل" },
  cta: {
    fr: "Crée ta liste gratuite et partage-la sur WhatsApp : unkado.com",
    en: "Create your free list and share it on WhatsApp: unkado.com",
    ar: "أنشئي قائمتك مجانًا وشاركيها عبر واتساب: unkado.com",
  },
  h: { fr: "Les indispensables de la liste de naissance, avec les prix au Maroc", en: "Baby registry essentials, with prices in Morocco", ar: "أساسيات قائمة الولادة، مع الأسعار في المغرب" },
  lead: {
    fr: "Ce qu'il faut vraiment pour bébé, pièce par pièce, avec la quantité conseillée et le prix habituel en dirhams.",
    en: "What baby really needs, room by room, with the suggested quantity and the usual price in dirhams.",
    ar: "ما يحتاجه المولود فعلًا، قسمًا قسمًا، مع الكمية المقترحة والسعر المعتاد بالدرهم.",
  },
  qty: { fr: "Quantité", en: "Qty", ar: "الكمية" },
  price: { fr: "Prix habituel", en: "Usual price", ar: "السعر المعتاد" },
  models: { fr: "modèles", en: "models", ar: "نموذجًا" },
  source: {
    fr: `Prix habituel = prix du milieu des modèles trouvés dans ${PRIX_BOUTIQUES} boutiques au Maroc (${PRIX_PRODUITS.toLocaleString("fr-FR")} produits), relevé le 24 novembre 2026.`,
    en: `Usual price = middle price of the models found in ${PRIX_BOUTIQUES} shops in Morocco (${PRIX_PRODUITS.toLocaleString("en-US")} products), checked on 24 November 2026.`,
    ar: `السعر المعتاد = السعر الأوسط للنماذج الموجودة في ${PRIX_BOUTIQUES} متاجر في المغرب (${PRIX_PRODUITS} منتجًا)، بتاريخ 24 نونبر 2026.`,
  },
};

/** Questions en plus pour la page naissance, posées comme sur Google. */
export const NAISSANCE_FAQ: Record<Locale, { q: string; a: string }[]> = {
  fr: [
    { q: "Quand faire sa liste de naissance ?", a: "Vers le 5e ou le 6e mois de grossesse. Tu as le temps de choisir, et tes proches ont le temps d'offrir avant l'arrivée de bébé, valise maternité comprise." },
    { q: "Combien d'articles mettre sur une liste de naissance ?", a: "Une vingtaine d'indispensables suffit pour commencer : sommeil, repas, change, vêtements, sorties et santé. Tu peux en ajouter à tout moment." },
    { q: "Quel budget prévoir pour une liste de naissance au Maroc ?", a: "Les petits articles coûtent souvent moins de 300 DH (bodies, biberons, draps). Les gros achats comme la poussette ou le siège auto tournent autour de 2 200 à 2 400 DH : c'est là qu'une liste partagée aide le plus." },
    { q: "Comment partager sa liste de naissance sur WhatsApp ?", a: "Une fois la liste créée, appuie sur « Inviter » puis WhatsApp : le message est déjà écrit, avec le lien et le code de la liste. Tes proches ouvrent le lien, choisissent un cadeau et appuient sur « Je l'offre ». Tu peux aussi imprimer la liste avec un QR code." },
    { q: "Que mettre sur une liste pour le Sbou3 ?", a: "Pour le Sbou3, on pense aux tenues de bébé pour la fête, à une gandoura ou un caftan pour la maman, aux petits cadeaux pour les invités et à la décoration. Sur unkado, coche le sujet « Sbou3 » dans le quiz pour avoir ces idées dans ta liste." },
  ],
  en: [
    { q: "When should I make my baby registry?", a: "Around the 5th or 6th month of pregnancy. You have time to choose, and your loved ones have time to give before baby arrives, hospital bag included." },
    { q: "How many items should a baby registry have?", a: "About twenty essentials is enough to start: sleep, feeding, changing, clothes, outings and health. You can add more at any time." },
    { q: "What budget should I plan for a baby registry in Morocco?", a: "Small items often cost under 300 DH (bodysuits, bottles, sheets). Big buys like the stroller or car seat are around 2,200 to 2,400 DH: that is where a shared list helps most." },
    { q: "How do I share my baby registry on WhatsApp?", a: "Once your list is created, tap “Invite” then WhatsApp: the message is already written, with the link and the list code. Your loved ones open the link, pick a gift and tap “I'll give it”. You can also print the list with a QR code." },
    { q: "What should I put on a Sbou3 list?", a: "For the Sbou3, think of baby's outfits for the party, a gandoura or caftan for the mother, small gifts for the guests and the decoration. On unkado, tick the “Sbou3” topic in the quiz to get these ideas in your list." },
  ],
  ar: [
    { q: "متى أُعِدّ قائمة الولادة؟", a: "في الشهر الخامس أو السادس من الحمل تقريبًا. يكون لديك وقت للاختيار، ولأحبّتك وقت للإهداء قبل قدوم المولود، بما في ذلك حقيبة الولادة." },
    { q: "كم عدد المنتجات في قائمة الولادة؟", a: "يكفي نحو عشرين منتجًا أساسيًا للبداية: النوم، التغذية، تغيير الحفاض، الملابس، النزهات والصحة. ويمكنك الإضافة في أي وقت." },
    { q: "ما الميزانية المناسبة لقائمة الولادة في المغرب؟", a: "كثير من المنتجات الصغيرة تكلّف أقل من 300 درهم (الملابس الداخلية، الرضّاعات، الأغطية). أما المشتريات الكبيرة كعربة الأطفال أو كرسي السيارة فتتراوح بين 2200 و2400 درهم تقريبًا: وهنا تفيد القائمة المشتركة أكثر." },
    { q: "كيف أشارك قائمة الولادة عبر واتساب؟", a: "بعد إنشاء القائمة، اضغطي على « دعوة » ثم واتساب: الرسالة مكتوبة مسبقًا مع الرابط ورمز القائمة. يفتح أحبّتك الرابط، ويختارون هدية ويضغطون على « سأهديها ». ويمكنك أيضًا طباعة القائمة مع رمز QR." },
    { q: "ماذا أضع في قائمة السبوع؟", a: "للسبوع، فكّري في ملابس المولود للحفل، وقندورة أو قفطان للأم، وهدايا صغيرة للضيوف، والديكور. على unkado، اختاري موضوع « السبوع » في الأسئلة لتظهر هذه الأفكار في قائمتك." },
  ],
};
