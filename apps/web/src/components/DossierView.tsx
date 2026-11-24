
import { PhotoCarousel } from "@/components/PhotoCarousel";
import Link from "@/components/Link";
import { useRouter } from "@/lib/router";
import { useCallback, useEffect, useState, useTransition } from "react";
import { addProductAction, searchShops, offerAction, unofferAction, batchAction, batchReceiptAction, cancelClaimAction, cancelContributionAction, claimAction, contributeAction, contributionReceiptAction, deleteDossierAction, finalizeAction, receiptAction, removeItemAction, resetAccessAction, setDeliveryAction, setRestPotAction, setSharedAction } from "@/lib/actions";
import { openCart } from "@/lib/cart";
import { AuthPanel } from "@/components/AccountForms";
import { Icon } from "@/components/Icon";
import { BrowseList } from "@/components/BrowseList";
import { Avatar, AvatarPicker } from "@/components/Avatar";
import { CATEGORIES, occasionOf } from "@mamanona/shared";
import { shortName } from "../lib/shortName";
import { compressImage } from "@/lib/compress";
import { roleLabel } from "@mamanona/shared";
import { formatMad, type Locale } from "@mamanona/shared";
import { fill } from "@/lib/i18n/messages";
import { v2 } from "@/lib/i18n/v2";
import { FREE_SHIPPING, POT_MIN, SALES, type ShopProduct, type DossierView as View, type PotContribution, type ViewItem } from "@mamanona/shared";
import { confetti, NEW_LIST_KEY } from "@/lib/confetti";
import { PayMethods, type Bank } from "@/components/PayMethods";
import { ShareGrid, ShareSheet } from "@/components/ShareSheet";
import { CreatedShare } from "@/components/CreatedShare";
import { createPortal } from "react-dom";
import { CitySelect } from "@/components/CitySelect";
import { useDialogFocus } from "@/lib/useDialogFocus";
import { PrintList } from "@/components/PrintList";

/** Bouton des réglages : la liste en PDF avec un QR code et le code (2026-11-24). */
const PDF_LABEL = { fr: "Ma liste en PDF avec QR code", en: "My list as PDF with QR code", ar: "قائمتي PDF مع رمز QR" } as const;
const PDF_HINT = { fr: "À imprimer ou à envoyer : on scanne le QR code pour ouvrir la liste.", en: "Print it or send it: scan the QR code to open the list.", ar: "للطباعة أو الإرسال: يُمسح الرمز لفتح القائمة." } as const;

type T = ReturnType<typeof v2>;

/**
 * « Passer le reste en cagnotte » et « Finaliser ma liste » (choix d'El Mehdi, 2026-11-14) : seulement la créatrice.
 * Arabe au masculin, comme dans l'espace connecté.
 */
const F = {
  restTitle: { fr: "Cagnotte pour le reste", en: "Group gift for the rest", ar: "صندوق مساهمة للباقي" },
  restText: { fr: "Offre un article de la liste, ou participe du montant que tu veux sur ce qui reste.", en: "Give an item from the list, or chip in any amount towards what is left.", ar: "قدّم شيئًا من القائمة، أو ساهم بما تشاء في الباقي." },
  restProgress: { fr: "{paid} réunis sur {total} restants", en: "{paid} raised of {total} left", ar: "تم جمع {paid} من أصل {total} المتبقية" },
  restOn: { fr: "Passer le reste en cagnotte", en: "Turn the rest into a group gift", ar: "حوّل الباقي إلى صندوق مساهمة" },
  restOnText: { fr: "Tes proches pourront encore offrir un article, ou participer du montant qu’ils veulent sur ce qui reste ({rest}).", en: "Your family can still give an item, or chip in any amount towards what is left ({rest}).", ar: "يمكن للعائلة أن تقدّم شيئًا، أو تساهم بما تشاء في الباقي ({rest})." },
  restIsOn: { fr: "Le reste de ta liste est en cagnotte.", en: "The rest of your list is a group gift.", ar: "أصبح باقي القائمة صندوق مساهمة." },
  restOff: { fr: "Revenir à la liste normale", en: "Back to a normal list", ar: "العودة إلى القائمة العادية" },
  finalize: { fr: "Finaliser ma liste", en: "Finalize my list", ar: "أنهِ قائمتي" },
  finalizeText: { fr: "La liste se ferme, et l’argent de la cagnotte devient un crédit à dépenser dans La boutique.", en: "The list closes, and the group gift money becomes credit to spend in the shop.", ar: "تُغلق القائمة، وتتحول أموال صندوق المساهمة إلى رصيد تستعمله في المتجر." },
  finalizeAsk: { fr: "Finaliser ta liste ?", en: "Finalize your list?", ar: "هل تريد إنهاء القائمة؟" },
  point1: { fr: "Tes proches ne pourront plus réserver ni participer.", en: "Your family will no longer be able to reserve or chip in.", ar: "لن تتمكن العائلة بعد الآن من الحجز أو المساهمة." },
  point2: { fr: "La cagnotte payée ({credit}) devient un crédit pour La boutique : les articles restants de ta liste, ou d’autres.", en: "The paid group gift ({credit}) becomes credit for the shop: the items left on your list, or others.", ar: "يتحول المبلغ المدفوع في صندوق المساهمة ({credit}) إلى رصيد في المتجر: للمنتجات المتبقية في القائمة، أو لمنتجات أخرى." },
  point3: { fr: "Si tu dépasses ton crédit, tu paies la différence. Le crédit n’est pas remboursé en argent.", en: "If you go over your credit, you pay the difference. Credit is not refunded as cash.", ar: "إذا تجاوزت الرصيد، تدفع الفرق. الرصيد غير قابل للاسترداد نقدًا." },
  point4: { fr: "Tout part chez toi en un seul colis : livraison gratuite dès 399 DH, sinon le prix de ta ville.", en: "Everything ships to you in one parcel: free delivery from 399 DH, otherwise your city’s price.", ar: "يصلك كل شيء في طرد واحد: التوصيل مجاني ابتداءً من 399 درهم، أو بسعر مدينتك." },
  whereTo: { fr: "Où livrer ta liste ?", en: "Where should we deliver your list?", ar: "أين نوصل القائمة؟" },
  deliveryMissing: { fr: "Écris l’adresse et le téléphone pour la livraison.", en: "Enter the address and phone for delivery.", ar: "اكتب العنوان والهاتف لنوصلها." },
  confirm: { fr: "Oui, finaliser", en: "Yes, finalize", ar: "نعم، أنهِها" },
  notNow: { fr: "Pas maintenant", en: "Not now", ar: "ليس الآن" },
  pending: { fr: "Une participation attend encore la vérification de son paiement. Réessaie quand elle est confirmée.", en: "A contribution is still waiting for its payment check. Try again once it is confirmed.", ar: "هناك مساهمة ما زلنا نتحقق من دفعها. أعد المحاولة بعد التأكيد." },
  finalized: { fr: "Liste finalisée", en: "List finalized", ar: "انتهت القائمة" },
  credit: { fr: "Ton crédit : {n}", en: "Your credit: {n}", ar: "رصيدك: {n}" },
  creditOf: { fr: "sur {n} de cagnotte", en: "of {n} group gift", ar: "من {n} في صندوق المساهمة" },
  spend: { fr: "Dépenser dans La boutique", en: "Spend in the shop", ar: "استعمل الرصيد في المتجر" },
  spendNoCredit: { fr: "Compléter dans La boutique", en: "Add more from the shop", ar: "أضف من المتجر" },
  takeNote: { fr: "Les articles restants se prennent ici avec « Réserver », puis se paient dans le panier avec ton crédit.", en: "Take the items left here with « Reserve », then pay in the cart with your credit.", ar: "المنتجات المتبقية تحجزها هنا، وتدفع ثمنها في السلة برصيدك." },
  closed: { fr: "Cette liste est finalisée : on ne peut plus réserver ni participer. Merci pour vos cadeaux !", en: "This list is finalized: no more reserving or chipping in. Thank you for your gifts!", ar: "انتهت هذه القائمة: لم يعد الحجز أو المساهمة ممكنًا. شكرًا على الهدايا!" },
  toFree: { fr: "Plus que {n} pour la livraison gratuite", en: "{n} more for free delivery", ar: "تبقّى {n} ويصبح التوصيل مجانيًا" },
  freeDone: { fr: "Livraison offerte", en: "Free delivery", ar: "التوصيل مجاني" },
  shipNote: { fr: "Livraison gratuite dès 399 DH, sinon {fee}.", en: "Free delivery from 399 DH, otherwise {fee}.", ar: "التوصيل مجاني ابتداءً من 399 درهم، أو {fee}." },
  covered: { fr: "Pris par la cagnotte", en: "Covered by the group gift", ar: "مُدرَج في صندوق المساهمة" },
  errPot: { fr: "La cagnotte couvre déjà le reste de la liste : participe plutôt à la cagnotte.", en: "The group gift already covers the rest: chip in instead.", ar: "صندوق المساهمة يغطي الباقي بالفعل: ساهم فيه." },
} as const;
/** MVP « outil seulement » (2026-11-20) : pas de paiement sur le site, la famille dit « Je l'offre » et achète où elle veut. */
/** Onglets de la créatrice (choix d'El Mehdi, 2026-11-23). */
const BROWSE_T = {
  empty: { fr: "Ta liste est vide pour l'instant.", en: "Your list is empty for now.", ar: "قائمتك فارغة حاليًا." },
  mine: { fr: "Ma liste", en: "My list", ar: "قائمتي" },
  browse: { fr: "Parcourir", en: "Browse", ar: "تصفّح" },
  tip: { fr: "Ta liste est prête. Tu veux ajouter ou changer des cadeaux ?", en: "Your list is ready. Want to add or change gifts?", ar: "قائمتك جاهزة. هل تريدين إضافة هدايا أو تغييرها؟" },
} as const;

const M = {
  give: { fr: "Je l’offre", en: "I’ll give it", ar: "سأهديه أنا" },
  mine: { fr: "Tu l’offres", en: "You’re giving it", ar: "أنت من سيهديه" },
  taken: { fr: "Réservé", en: "Reserved", ar: "محجوز" },
  by: { fr: "{name} l’offre", en: "{name} is giving it", ar: "{name} سيهديه" },
  byYou: { fr: "Tu l’offres : personne d’autre ne le prendra.", en: "You’re giving it: nobody else will take it.", ar: "أنت من سيهديه: لن يأخذه أحد غيرك." },
  cancel: { fr: "Je ne l’offre plus", en: "I won’t give it", ar: "لن أهديه بعد الآن" },
  note: { fr: "Le cadeau est mis de côté pour toi : personne d’autre ne le prendra. Tu l’achètes où tu veux et tu le donnes toi-même.", en: "The gift is set aside for you: nobody else will take it. Buy it wherever you like and give it yourself.", ar: "الهدية محجوزة لك: لن يأخذها أحد غيرك. اشترها من حيث تشاء وقدّمها بنفسك." },
  price: { fr: "Prix indicatif", en: "Indicative price", ar: "ثمن تقريبي" },
  link: { fr: "Voir où l’acheter", en: "See where to buy", ar: "أين تشتريها" },
  progress: { fr: "{paid} sur {total} offerts", en: "{paid} of {total} gifted", ar: "تم إهداء {paid} من أصل {total}" },
  welcome: { fr: "{owner} t’invite à faire un cadeau à {name}. Choisis un cadeau, appuie sur « Je l’offre », puis achète-le où tu veux.", en: "{owner} invites you to give {name} a gift. Pick one, tap « I’ll give it », then buy it wherever you like.", ar: "{owner} يدعوك لتقديم هدية لـ{name}. اختر هدية، واضغط على « سأهديه أنا »، واشترها من حيث تشاء." },
  allOffered: { fr: "Tout est offert ! Merci à toute la famille.", en: "Everything is gifted! Thank you, everyone.", ar: "تم إهداء كل شيء! شكرًا للعائلة جميعًا." },
  add: { fr: "Ajouter un cadeau", en: "Add a gift", ar: "أضف هدية" },
  addHint: { fr: "Un cadeau à toi, ou une de nos idées", en: "Your own gift, or one of our ideas", ar: "هديتك، أو فكرة من عندنا" },
  tabMine: { fr: "Mon cadeau", en: "My gift", ar: "هديتي" },
  tabIdeas: { fr: "Nos idées", en: "Our ideas", ar: "أفكارنا" },
  name: { fr: "Nom du cadeau", en: "Gift name", ar: "اسم الهدية" },
  namePh: { fr: "Ex. Robot pâtissier rouge", en: "E.g. Red stand mixer", ar: "مثلًا: روبوت حلويات أحمر" },
  priceLabel: { fr: "Prix indicatif (DH, facultatif)", en: "Indicative price (DH, optional)", ar: "السعر التقريبي (درهم، اختياري)" },
  url: { fr: "Lien où l’acheter (facultatif)", en: "Link where to buy it (optional)", ar: "رابط الشراء (اختياري)" },
  urlPh: { fr: "https://www.jumia.ma/…", en: "https://www.jumia.ma/…", ar: "https://www.jumia.ma/…" },
  urlBad: { fr: "Le lien doit commencer par https://", en: "The link must start with https://", ar: "يجب أن يبدأ الرابط بـ https://" },
  details: { fr: "Précision (facultatif)", en: "Details (optional)", ar: "تفاصيل (اختياري)" },
  detailsPh: { fr: "Couleur, taille, modèle…", en: "Colour, size, model…", ar: "اللون، المقاس، الطراز…" },
  photo: { fr: "Photo (facultatif)", en: "Photo (optional)", ar: "صورة (اختياري)" },
  photoAdd: { fr: "Choisir une photo", en: "Choose a photo", ar: "اختر صورة" },
  save: { fr: "Ajouter à ma liste", en: "Add to my list", ar: "أضفها إلى قائمتي" },
  addShort: { fr: "Ajouter", en: "Add", ar: "أضف" },
  search: { fr: "Chercher un produit", en: "Search a product", ar: "ابحث عن منتج" },
  searchEx: { fr: "Chercher, ex :", en: "Search, e.g.", ar: "ابحث، مثلًا:" },
  pickTopic: { fr: "Choisis un sujet", en: "Pick a topic", ar: "اختر موضوعًا" },
  back: { fr: "Retour aux sujets", en: "Back to topics", ar: "العودة إلى المواضيع" },
  more: { fr: "Voir plus", en: "See more", ar: "عرض المزيد" },
  doneN: { fr: "{n} ajouté(s) à ta liste · Terminé", en: "{n} added to your list · Done", ar: "أُضيف {n} إلى القائمة · انتهينا" },
  inList: { fr: "Déjà dans ta liste", en: "Already on your list", ar: "موجود في القائمة" },
  none: { fr: "Aucun autre produit pour ce sujet.", en: "No other product for this topic.", ar: "لم يتبقَّ أي منتج في هذا الموضوع." },
  mineGroup: { fr: "Mes cadeaux", en: "My gifts", ar: "هداياي" },
  ownerGroup: { fr: "Choisis par {name}", en: "Picked by {name}", ar: "اختارها {name}" },
} as const;

type Step = "detail" | "auth" | "pay" | "thanks";

const field = "mt-1 block w-full rounded-[var(--radius-control)] border border-line-strong bg-surface px-3 py-2.5 text-base font-normal";

/** Ordre d'affichage : d'abord ce qu'on peut offrir, puis réservé, payé, et ce qui n'est pas encore en stock. */
function rank(i: ViewItem): number {
  if (!i.claim) return i.available ? 0 : 3;
  return i.claim.status === "paid" || i.claim.status === "offered" ? 2 : 1;
}

function Picture({ item, className }: { item: ViewItem; className: string }) {
  return item.imageUrl ? (
    <img src={item.imageUrl} alt="" loading="lazy" className={`${className} bg-white object-contain`} />
  ) : (
    <span aria-hidden="true" className={`${className} flex items-center justify-center text-5xl`}>{item.emoji}</span>
  );
}

export function DossierView({ locale, view, bank, signedIn, me, accessCode }: { locale: Locale; view: View; bank: Bank; signedIn: boolean; me?: { id: string; name: string; role: string; avatarUrl: string | null } | null; accessCode?: string | null }) {
  const t = v2(locale);
  const router = useRouter();
  const [pending, start] = useTransition();
  const [tab, setTab] = useState<"list" | "settings">("list");
  // Créatrice : « Ma liste » (ses cadeaux) ou « Parcourir » (tout ce qu'on propose pour ses sujets, à cocher).
  const [browse, setBrowse] = useState(false);
  // Changements faits dans « Parcourir » : écart du nombre d'articles (null = rien changé). Retour à « Ma liste » = page rechargée.
  const [browseDelta, setBrowseDelta] = useState<number | null>(null);
  const [open, setOpen] = useState<{ id: string; step: Step } | null>(null);
  // Virement groupé : plusieurs articles réservés payés en une fois, avec une seule référence.
  const [batch, setBatch] = useState<{ step: "pay" | "thanks"; reference: string } | null>(null);
  const [batchTab, setBatchTab] = useState<"items" | "bank" | "receipt">("items");
  // Onglet Paiement : « Suivant » seulement une fois un moyen de paiement choisi.
  const [chosen, setChosen] = useState(false);
  const [receiptFile, setReceiptFile] = useState<{ file: File; url: string } | null>(null);
  const pickReceipt = (file: File | undefined) => {
    setError(null);
    if (!file) return;
    if (!file.type.startsWith("image/")) return setError(t.payBadFile);
    setReceiptFile((old) => { if (old) URL.revokeObjectURL(old.url); return { file, url: URL.createObjectURL(file) }; });
  };
  const [error, setError] = useState<string | null>(null);
  // Petit mot facultatif écrit avant « Réserver ».
  const [note, setNote] = useState("");
  const [authed, setAuthed] = useState(false);
  const [delivery, setDelivery] = useState({ city: view.delivery?.city ?? "", address: view.delivery?.address ?? "", phone: view.delivery?.phone ?? "" });
  const [deliverySaved, setDeliverySaved] = useState(false);
  const [shareUrl, setShareUrl] = useState("");
  const [password, setPassword] = useState(accessCode ?? null);
  const [printing, setPrinting] = useState(false);
  const stopPrinting = useCallback(() => setPrinting(false), []);
  const [avatarSet, setAvatarSet] = useState(false);
  // Cadeaux payés depuis la dernière visite sur cet appareil : leur tampon « Payé » se pose avec une petite animation.
  const [freshPaid, setFreshPaid] = useState<Set<string>>(new Set());
  const paidKey = view.items.filter((i) => i.claim?.status === "paid").map((i) => i.id).join(",");
  useEffect(() => {
    const key = `mn_seen_paid_${view.code}`;
    const paid = paidKey ? paidKey.split(",") : [];
    try {
      const raw = localStorage.getItem(key);
      // Première visite : on ne fait rien bouger, on retient seulement ce qui est déjà payé.
      if (raw !== null) {
        const seen = new Set(raw ? raw.split(",") : []);
        setFreshPaid(new Set(paid.filter((id) => !seen.has(id))));
      }
      localStorage.setItem(key, paid.join(","));
    } catch { /* stockage bloqué : pas d'animation */ }
  }, [view.code, paidKey]);
  // Liste qui vient d'être créée : écran « Ta liste est créée » avec un seul bouton WhatsApp (CreatedShare).
  const [created, setCreated] = useState(false);
  // Liste tout juste créée : on rappelle qu'elle peut compléter avec « Parcourir ».
  const [newList, setNewList] = useState(false);
  // Confettis : liste qui vient d'être créée, ou cadeau payé depuis la dernière visite.
  useEffect(() => {
    let fresh = freshPaid.size > 0;
    try {
      if (sessionStorage.getItem(NEW_LIST_KEY) === view.code) { sessionStorage.removeItem(NEW_LIST_KEY); fresh = true; if (view.isOwner) { setCreated(true); setNewList(true); } }
    } catch { /* stockage bloqué */ }
    if (fresh) confetti();
  }, [view.code, freshPaid]);

  useEffect(() => setShareUrl(`${window.location.origin}/${locale}/d/${view.code}`), [locale, view.code]);
  const modal = !!open || !!batch;
  const itemBox = useDialogFocus<HTMLDivElement>(!!open);
  const batchBox = useDialogFocus<HTMLDivElement>(!!batch);
  // Après l'envoi du reçu, on recharge la page en fermant, pour voir les articles « en vérification ».
  const closeBatch = () => setBatch((b) => { if (b?.step === "thanks") router.refresh(); return null; });
  useEffect(() => {
    if (!modal) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(null); closeBatch(); } };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [modal]);

  const pot = view.pot;
  // Cagnotte de toute la liste (mode « pot ») ; avec « reste en cagnotte », les articles se réservent toujours.
  const potMode = SALES && view.mode === "pot";
  const ownerShops = !!view.finalized && view.isOwner;
  const [finalizing, setFinalizing] = useState(false);
  const pct = view.progress.total ? Math.min(100, Math.round((view.progress.paid / view.progress.total) * 100)) : 0;
  const bankReady = !!(bank.rib && bank.holder);
  // Liste finalisée : seule la créatrice prend encore les articles restants, payés avec son crédit dans le panier.
  const canClaim = !SALES ? view.shared && !view.isOwner : view.finalized ? view.isOwner : (view.shared || view.isOwner) && !potMode;
  const topicList = CATEGORIES.filter((c) => view.topics.includes(c.id));
  const topicNames = topicList.map((c) => c.name[locale]).join(", ");
  const toPay = view.items.filter((i) => i.claim?.mine && i.claim.status !== "paid");
  // Articles à virer maintenant (le reçu n'est pas encore envoyé) : au-delà d'un, on propose un seul virement.
  const toTransfer = SALES ? toPay.filter((i) => i.claim?.status === "reserved") : [];
  const transferTotal = toTransfer.reduce((sum, i) => sum + (i.claim?.amount ?? 0), 0);
  const transferDeadline = toTransfer.map((i) => i.claim?.expiresAt).filter((d): d is string => !!d).sort()[0];
  const current = open ? view.items.find((i) => i.id === open.id) ?? null : null;
  // Le code voyage dans le lien (#c=…, jamais envoyé au serveur) : le proche ouvre la liste sans rien taper.
  const privateUrl = password && shareUrl ? `${shareUrl}#c=${password}` : shareUrl;
  const shareBody = `${fill(t.shareMessage, { name: view.babyName, topics: topicNames })} ${privateUrl}`;
  const sharePublic = `${fill(t.shareMessage, { name: view.babyName, topics: topicNames })} ${shareUrl}`;
  const [shareOpen, setShareOpen] = useState(false);
  // Guide pas à pas : tant que la créatrice n'a jamais ouvert le partage de cette liste, le bouton « Inviter » s'anime avec sa bulle.
  const SHARED_KEY = `un_shared:${view.code}`;
  const [guideShare, setGuideShare] = useState(false);
  useEffect(() => { try { setGuideShare(view.isOwner && !localStorage.getItem(SHARED_KEY)); } catch { /* stockage bloqué : pas de guide */ } }, [view.isOwner, SHARED_KEY]);
  useEffect(() => { if (shareOpen && guideShare) { setGuideShare(false); try { localStorage.setItem(SHARED_KEY, "1"); } catch { /* rien */ } } }, [shareOpen, guideShare, SHARED_KEY]);
  const [adding, setAdding] = useState(false);
  const shareProps = { t, url: shareUrl, message: shareBody, publicText: sharePublic, hasCode: !!password, privateUrl };

  const dateFmt = (iso: string) =>
    new Intl.DateTimeFormat(locale === "ar" ? "ar-MA" : locale === "en" ? "en-GB" : "fr-FR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
  const run = (fn: () => Promise<unknown>) => start(async () => { await fn(); router.refresh(); });

  function openItem(item: ViewItem) {
    setError(null);
    setNote("");
    // À payer : toujours la fenêtre en 3 étapes (Articles, Virement, Reçu), même pour un seul article.
    if (SALES && item.claim?.mine && item.claim.status === "reserved" && !item.claim.hasReceipt) return ownerShops ? openCart() : payAll();
    setOpen({ id: item.id, step: SALES && item.claim?.mine && item.claim.status !== "paid" ? "pay" : "detail" });
  }

  function reserve(item: ViewItem, justSignedIn = false) {
    setError(null);
    if (!signedIn && !authed && !justSignedIn) {
      setOpen({ id: item.id, step: "auth" });
      return;
    }
    start(async () => {
      const res = SALES ? await claimAction({ code: view.code, itemId: item.id }) : await offerAction({ code: view.code, itemId: item.id, note: note.trim() || undefined });
      if (res.ok) {
        // Pas de fenêtre ici : l'article est sélectionné, on paie avec « Payer » en bas.
        setOpen(null);
      } else {
        setOpen({ id: item.id, step: "detail" });
        setError(res.reason === "taken" ? t.taken : res.reason === "unavailable" ? t.unavailable : res.reason === "locked" ? t.lockedText : res.reason === "pot" ? F.errPot[locale] : res.reason === "closed" ? F.closed[locale] : t.errorGeneric);
      }
      router.refresh();
    });
  }

  function upload(item: ViewItem, file: File | undefined) {
    setError(null);
    if (!file || !file.type.startsWith("image/")) return setError(t.payBadFile);
    start(async () => {
      try {
        const receipt = await compressImage(file);
        const res = await receiptAction({ code: view.code, itemId: item.id, receipt, note: note.trim() || undefined });
        if (res.ok) setOpen({ id: item.id, step: "thanks" });
        else setError(t.errorGeneric);
      } catch {
        setError(t.payBadFile);
      }
      router.refresh();
    });
  }

  function payAll() {
    setError(null);
    setNote("");
    start(async () => {
      const res = await batchAction({ code: view.code });
      // Pas de rechargement ici : la page se recharge entièrement et fermerait la fenêtre.
      if (res.ok) { setBatchTab("items"); setReceiptFile(null); setBatch({ step: "pay", reference: res.reference }); }
      else setError(t.errorGeneric);
    });
  }

  function uploadAll(file: File | undefined = receiptFile?.file) {
    setError(null);
    if (!batch) return;
    if (!file || !file.type.startsWith("image/")) return setError(t.payBadFile);
    start(async () => {
      try {
        const receipt = await compressImage(file);
        const res = await batchReceiptAction({ code: view.code, reference: batch.reference, receipt, note: note.trim() || undefined });
        if (res.ok) setBatch({ ...batch, step: "thanks" });
        else setError(t.errorGeneric);
      } catch {
        setError(t.payBadFile);
      }
    });
  }

  const thanks = (onClose: () => void, isPot = false) => (
    <div className="p-8 text-center">
      <p className="text-5xl" aria-hidden="true">🎁</p>
      <h2 className="page-title mt-4">{t.thanksTitle}</h2>
      <p className="page-sub">{isPot ? t.potThanks : t.thanksText}</p>
      {(!me?.avatarUrl || avatarSet) && (
        <div className="mt-6 rounded-[var(--radius-control)] bg-sand p-4 text-start">
          <p className="mb-3 text-sm text-ink-soft">{isPot ? t.potThanksAvatar : t.thanksAvatar}</p>
          <AvatarPicker name={me?.name ?? ""} url={me?.avatarUrl ?? null} role={me?.role} seed={me?.id} label={me?.avatarUrl ? t.avatarChange : t.avatarAdd} removeLabel={t.avatarRemove} onChange={() => { setAvatarSet(true); router.refresh(); }} />
        </div>
      )}
      <button type="button" onClick={onClose} className="btn btn-primary mt-6 w-full">{t.close}</button>
    </div>
  );

  // Un article plus en stock et que personne n'a pris n'est pas montré (demande d'El Mehdi) ; il revient quand le stock revient.
  const sorted = view.items.filter((i) => potMode || i.claim || i.available).sort((a, b) => rank(a) - rank(b));
  // Les cadeaux libres de la créatrice passent dans leur propre groupe, en premier, quand la liste a plusieurs sujets.
  const own = sorted.filter((i) => !i.productId);
  // Les sujets de la liste, puis les autres sujets des produits ajoutés après : aucun produit ne reste sans groupe.
  const groupTopics = [...topicList, ...CATEGORIES.filter((c) => !view.topics.includes(c.id) && sorted.some((i) => i.productId && i.category === c.id))];
  const known = new Set<string>(groupTopics.map((c) => c.id));
  const rest = sorted.filter((i) => i.productId && !known.has(i.category));
  const groups = groupTopics.length > 1 || rest.length
    ? [{ id: "own", title: view.isOwner ? M.mineGroup[locale] : fill(M.ownerGroup[locale], { name: view.owner.name }), items: [...own, ...rest] }, ...groupTopics.map((c) => ({ id: c.id, title: c.name[locale], items: sorted.filter((i) => i.productId && i.category === c.id) }))].filter((g) => g.items.length)
    : [{ id: "all", title: "", items: sorted }];
  const canAdd = !SALES && view.isOwner && view.status === "open";

  return (
    <div className="mx-auto max-w-5xl">
    <div className={`min-w-0 flex-1 px-4 pt-6 lg:px-8 lg:pt-2 ${toTransfer.length ? "pb-32" : view.isOwner && view.shared && tab === "list" ? "pb-32 sm:pb-16" : "pb-16"}`}>
      {/* ——— En-tête (2026-11-23, revue UX) : un titre, une seule action principale (Inviter), une seule rangée d'onglets ——— */}
      <div className="flex items-center justify-between gap-3">
        <h1 className="page-title min-w-0 truncate">{fill(t.dossierTitle, { name: view.babyName.charAt(0).toLocaleUpperCase(locale) + view.babyName.slice(1) })}</h1>
        {view.isOwner && view.shared && (
          <span className="hidden shrink-0 sm:block"><button type="button" onClick={() => setShareOpen(true)} className={`btn btn-primary btn-sm ${guideShare ? "anim-logo" : ""}`}><Icon name="share" className="me-1.5 size-[1.15rem]" />{t.inviteShort}</button></span>
        )}
      </div>

      {view.isOwner && (
        <div role="tablist" aria-label={view.babyName} className="-mx-4 mt-4 no-scrollbar flex gap-6 overflow-x-auto overflow-y-hidden border-b border-line px-4 lg:mx-0 lg:px-0">
          {([
            ["mine", BROWSE_T.mine[locale], view.items.length + (browseDelta ?? 0)],
            ...(canAdd ? [["browse", BROWSE_T.browse[locale], null]] : []),
            ["settings", t.tabSettings, null],
          ] as [string, string, number | null][]).map(([id, label, n]) => {
            const on = id === "settings" ? tab === "settings" : tab === "list" && browse === (id === "browse");
            return (
              <button key={id} type="button" role="tab" aria-selected={on}
                onClick={() => {
                  if (id === "settings") return setTab("settings");
                  if (id === "mine" && browseDelta !== null) return window.location.reload();
                  setTab("list"); setBrowse(id === "browse"); window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className={`flex shrink-0 items-center gap-1.5 border-b-2 pb-2.5 pt-1 text-[0.95rem] font-semibold transition ${on ? "border-pistache text-ink" : "border-transparent text-muted hover:text-ink"}`}>
                {id === "settings" && <Icon name="settings" className="size-4" />}
                {label}
                {n !== null && <span className={`rounded-full px-1.5 text-xs font-bold ${on ? "bg-pistache text-white" : "bg-sand text-ink-soft"}`}>{n}</span>}
              </button>
            );
          })}
        </div>
      )}
      {canAdd && tab === "list" && newList && !browse && (
        <p className="mt-3 rounded-[var(--radius-control)] bg-blush-soft px-4 py-3 text-sm text-ink-soft">{BROWSE_T.tip[locale]} <button type="button" onClick={() => setBrowse(true)} className="font-semibold text-pistache underline-offset-4 hover:underline">{BROWSE_T.browse[locale]} {locale === "ar" ? "‹" : "›"}</button></p>
      )}
      {/* Avancement : seulement sur « Ma liste », et pour la créatrice seulement quand quelque chose a été offert (0 sur 23 n'aide personne). */}
      {tab === "list" && !browse && (!view.isOwner || view.progress.paid > 0 || (potMode && !!pot?.paid)) && (
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="min-w-[10rem] flex-1">
          <p className="text-sm font-semibold text-ink-soft">{potMode && pot ? fill(t.potProgress, { paid: formatMad(pot.paid, locale), total: formatMad(pot.total, locale) }) : fill(SALES ? t.progress : M.progress[locale], { paid: view.progress.paid, total: view.progress.total })}</p>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-sm bg-sand" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
            <div className="anim-fill h-full rounded-sm bg-pistache" style={{ width: `${pct}%` }} />
          </div>
        </div>
        {view.shared && view.members.length > 1 && (
          <div className="flex -space-x-2 rtl:space-x-reverse" title={view.members.map((m) => `${m.name} · ${roleLabel(m.role)?.[locale] ?? ""}`).join(", ")}>
            {view.members.slice(0, 5).map((m, i) => <Avatar key={i} name={m.name} url={m.avatar} role={m.role} seed={m.id} className="size-8 text-[0.65rem]" star={m.id === view.owner.id} starLabel={t.ownerStar} />)}
            {view.members.length > 5 && <span className="flex size-8 items-center justify-center rounded-full border-2 border-surface bg-sand text-[0.65rem] font-bold text-ink-soft">+{view.members.length - 5}</span>}
          </div>
        )}
      </div>
      )}

      {!view.isOwner && view.finalized && <p className="mt-3 rounded-xl bg-sand px-4 py-3 text-sm text-ink-soft"><Icon name="lock" className="me-1.5 size-4" />{F.closed[locale]}</p>}
      {!view.isOwner && view.shared && view.status === "open" && !view.finalized && (
        <p className="mt-3 text-sm text-ink-soft">{fill(pot && SALES ? t.potWelcome : SALES ? t.inviteWelcome : M.welcome[locale], { owner: view.owner.name, topics: topicNames, name: view.babyName })}</p>
      )}
      {view.status === "open" && !view.finalized && view.progress.total > 0 && view.progress.paid >= view.progress.total && (
        <p className="mt-3 rounded-xl bg-brand-soft px-4 py-3 text-sm font-semibold text-brand"><Icon name="gift" className="me-1.5 size-4" />{SALES ? t.allOffered : M.allOffered[locale]}</p>
      )}
      {view.status !== "open" && (
        <p className="mt-3 rounded-xl bg-brand-soft px-4 py-3 text-sm font-semibold text-brand">
          <Icon name={view.status === "delivered" ? "check" : view.status === "shipped" ? "truck" : "box"} className="me-1.5 size-4" />{view.status === "preparing" ? t.statusPreparing : view.status === "shipped" ? t.statusShipped : t.statusDelivered}
        </p>
      )}


      {tab === "settings" && view.isOwner ? (
        <section className="mt-6 grid gap-6 rounded-[var(--radius-card)] bg-surface p-5 sm:max-w-xl">
          {view.shared ? (
            <div>
              <h2 className="text-lg font-semibold"><Icon name="share" className="me-1.5 text-muted" />{t.shareTitle}</h2>
              <p className="mt-1 text-sm text-ink-soft">{t.shareText}</p>
              <div className="mt-4"><ShareGrid {...shareProps} /></div>
              <button type="button" onClick={() => setPrinting(true)} disabled={!privateUrl} className="btn btn-secondary mt-4 w-full">{PDF_LABEL[locale]}</button>
              <p className="mt-1.5 text-xs text-muted">{PDF_HINT[locale]}</p>
              {password && (
                <div className="mt-5 rounded-[var(--radius-control)] bg-sand p-4">
                  <p className="text-sm font-semibold"><Icon name="lock" className="me-1.5 text-muted" />{t.accessTitle}</p>
                  <p className="mt-1 text-3xl font-semibold tracking-[0.3em]" dir="ltr">{password}</p>
                  <p className="mt-1 text-sm text-ink-soft">{t.accessText}</p>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => start(async () => { const r = await resetAccessAction({ code: view.code }); if (r.ok) setPassword(r.password); })}
                    className="mt-3 text-sm font-semibold text-ink-soft underline-offset-4 hover:underline"
                  >
                    <Icon name="refresh" className="me-1.5" />{t.accessReset}
                  </button>
                  <p className="text-xs text-muted">{t.accessResetNote}</p>
                </div>
              )}
              <button type="button" disabled={pending} onClick={() => run(() => setSharedAction({ code: view.code, shared: false }))} className="mt-4 text-sm font-semibold text-ink-soft underline-offset-4 hover:underline">
                <Icon name="lock" className="me-1.5" />{t.makePrivate}
              </button>
            </div>
          ) : (
            <div>
              <p className="text-ink-soft"><Icon name="lock" className="me-1.5 text-muted" />{t.privateNote}</p>
              <button type="button" disabled={pending} onClick={() => run(() => setSharedAction({ code: view.code, shared: true }))} className="btn btn-primary mt-3">{t.makeShared}</button>
            </div>
          )}
          {SALES && <form
            className="grid gap-3 border-t border-line pt-5"
            onSubmit={(e) => { e.preventDefault(); setDeliverySaved(false); run(async () => { const r = await setDeliveryAction({ code: view.code, ...delivery }); setDeliverySaved(r.ok); }); }}
          >
            <h2 className="text-lg font-semibold"><Icon name="box" className="me-1.5 text-muted" />{t.deliveryTitle}</h2>
            <label className="text-sm font-semibold">{t.deliveryCity}<CitySelect locale={locale} value={delivery.city} onChange={(city) => setDelivery({ ...delivery, city })} className={field} /></label>
            <label className="text-sm font-semibold">{t.deliveryAddress}<textarea maxLength={300} rows={2} value={delivery.address} onChange={(e) => setDelivery({ ...delivery, address: e.target.value })} className={field} /></label>
            <label className="text-sm font-semibold">{t.deliveryPhone}<input type="tel" dir="ltr" maxLength={20} value={delivery.phone} onChange={(e) => setDelivery({ ...delivery, phone: e.target.value })} className={field} /></label>
            <div className="flex items-center gap-3">
              <button type="submit" disabled={pending} className="btn btn-primary">{t.deliverySave}</button>
              {deliverySaved && <span role="status" className="text-sm font-semibold text-brand">{t.deliverySaved}</span>}
            </div>
          </form>}
          <DeleteZone locale={locale} code={view.code} locked={view.items.some((i) => !!i.claim && (i.claim.status === "paid" || i.claim.status === "review" || i.claim.hasReceipt)) || !!pot?.givers.some((g) => g.paid)} />
        </section>
      ) : (
        <>
          {SALES && view.isOwner && view.status === "open" && view.shipping && (
            <OwnerPanel locale={locale} view={view} pending={pending} onRestPot={(on) => run(() => setRestPotAction({ code: view.code, on }))} onFinalize={() => setFinalizing(true)} />
          )}
          {SALES && pot && !(view.restPot && view.finalized) && <PotPanel locale={locale} view={view} bank={bank} signedIn={signedIn || authed} onAuthed={() => setAuthed(true)} thanks={thanks} dateFmt={dateFmt} />}
          {canAdd && browse && <BrowseList locale={locale} code={view.code} items={view.items} onChange={setBrowseDelta} />}
          {/* ——— Grille de produits ——— */}
          {sorted.length === 0 && !canAdd && <p className="mt-10 text-center text-muted">{t.filterEmpty}</p>}
          {sorted.length === 0 && canAdd && !browse && (
            <div className="mt-10 text-center">
              <div aria-hidden="true" className="mx-auto mb-5 flex w-28 flex-col items-center">
                <img src="/illus/cadeau-3d.webp" alt="" width="112" height="112" className="anim-float size-28" />
                <span className="anim-float-shadow mt-1 h-2.5 w-16 rounded-[50%] bg-ink" />
              </div>
              <p className="text-muted">{BROWSE_T.empty[locale]}</p>
              <button type="button" onClick={() => { setBrowse(true); window.scrollTo({ top: 0 }); }} className="btn btn-primary mt-4">{BROWSE_T.browse[locale]} {locale === "ar" ? "‹" : "›"}</button>
            </div>
          )}
          {!(canAdd && browse) && groups.map((g) => (
            <section key={g.id} className="mt-6">
              {g.title && <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted">{g.title}</h2>}
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {g.items.map((item) => {
                  const cl = item.claim;
                  const soldOut = !cl && !item.available;
                  const bought = cl?.status === "paid";
                  const offered = cl?.status === "offered";
                  return (
                    <li key={item.id} className={`flex flex-col overflow-hidden rounded-[var(--radius-card)] border ${bought ? "bg-sand/60 text-muted" : "bg-surface"} ${cl?.mine && cl.status === "reserved" ? "border-pistache" : "border-line"}`}>
                      <button type="button" onClick={() => openItem(item)} className="group relative block text-start" aria-label={item.name[locale]}>
                        <span className={`block ${item.imageUrl ? "bg-white" : "bg-sand"} ${soldOut && !potMode ? "opacity-60" : ""} ${bought ? "opacity-50 grayscale" : ""}`}>
                          <Picture item={item} className="aspect-square w-full transition-transform duration-300 group-hover:scale-[1.03]" />
                        </span>
                        {cl && offered && (
                          <span className={`absolute start-2 top-2 rounded-full px-2.5 py-1 text-xs font-bold ${cl.mine ? "bg-pistache text-white" : "bg-sun-soft text-sun"}`}>{cl.mine ? M.mine[locale] : M.taken[locale]}</span>
                        )}
                        {cl && !offered && (
                          <span className={`absolute start-2 top-2 rounded-full px-2.5 py-1 text-xs font-bold ${cl.status === "paid" ? `bg-brand text-white ${freshPaid.has(item.id) ? "anim-stamp" : ""}` : cl.mine ? (cl.status === "review" ? "bg-blush-soft text-pistache-strong" : "bg-pistache text-white") : "bg-sun-soft text-sun"}`}>
                            {cl.status === "paid" ? t.badgePaid : cl.mine ? (cl.status === "review" ? t.badgeReview : t.badgeMine) : t.badgeReserved}
                          </span>
                        )}
                        {bought && cl && (
                          <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-2 text-center">
                            <Avatar name={cl.mine ? me?.name ?? cl.byName : cl.byName} url={cl.byAvatar} role={cl.byRole} seed={cl.byId} star={cl.byId === view.owner.id} starLabel={t.ownerStar} className={`size-20 text-xl shadow-md sm:size-24 ${freshPaid.has(item.id) ? "anim-hop" : ""}`} />
                          </span>
                        )}
                        {soldOut && !potMode && <span className="absolute start-2 top-2 whitespace-nowrap rounded-full bg-surface/90 px-2 py-1 text-[0.7rem] font-bold text-muted sm:px-2.5 sm:text-xs">⏳ {t.soon}</span>}
                      </button>
                      <div className="flex flex-1 flex-col p-3">
                        <button type="button" onClick={() => openItem(item)} className="text-start">
                          <h3 className="line-clamp-2 text-sm font-semibold leading-snug sm:text-base">{item.productId ? shortName({ id: item.productId, name: item.name }, locale) : item.name[locale]}{item.qty > 1 && <span className="font-normal text-muted"> × {item.qty}</span>}</h3>
                        </button>
                        {/* Option B : le prix sert à choisir ; une fois réservé, on montre la personne, jamais le montant. */}
                        <p className="mt-auto pt-1 text-sm text-ink-soft">
                          {!cl ? (item.unitPrice > 0 ? <span className="font-semibold text-ink">{formatMad(item.qty * item.unitPrice, locale)}</span> : null) : offered ? (cl.mine ? "" : fill(M.by[locale], { name: cl.byName })) : cl.status === "paid" ? fill(t.offeredBy, { name: cl.mine ? t.you : cl.byName }) : cl.mine ? "" : cl.byName}
                        </p>
                        {cl?.note && <p className="mt-1.5 rounded-[var(--radius-small)] bg-sand px-2.5 py-1.5 text-sm italic text-ink-soft" dir="auto"><span className="line-clamp-3">« {cl.note} »</span></p>}
                        {item.url && <a href={item.url} target="_blank" rel="noopener noreferrer nofollow" className="mt-1 text-sm font-semibold text-pistache-strong underline-offset-4 hover:underline">{M.link[locale]} ↗</a>}
                        <div className="pt-3 empty:hidden">
                          {!cl && item.available && canClaim && (
                            view.restPot && !view.finalized && pot && pot.open < item.qty * item.unitPrice
                              ? <p className="text-center text-xs font-semibold text-muted">{F.covered[locale]}</p>
                              : <button type="button" disabled={pending} onClick={() => (SALES ? reserve(item) : openItem(item))} className="btn btn-primary w-full !px-3 !py-2 !text-sm">{SALES ? t.give : M.give[locale]}</button>
                          )}
                          {cl?.mine && offered && (
                            <button type="button" disabled={pending} onClick={() => run(() => unofferAction({ itemId: item.id }))} className="btn btn-secondary btn-sm w-full !font-semibold disabled:opacity-60">{t.cancel}</button>
                          )}
                          {cl?.mine && cl.status === "reserved" && (
                            /* Réservé : on paie avec « Payer » en bas ; sur la carte, seulement l'annulation tant que le reçu n'est pas envoyé. */
                            !cl.hasReceipt && (
                              <button type="button" disabled={pending} onClick={() => run(() => cancelClaimAction({ code: view.code, itemId: item.id }))} className="btn btn-secondary btn-sm w-full !font-semibold disabled:opacity-60">{t.cancel}</button>
                            )
                          )}
                          {/* Reçu envoyé : plus rien à payer, Mamanona vérifie le virement. */}
                          {cl?.mine && cl.status === "review" && (
                            <button type="button" onClick={() => openItem(item)} className="btn btn-sm w-full bg-blush-soft !font-semibold text-pistache-strong">⏳ {t.badgeReview}</button>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}

        </>
      )}

      {/* ——— Barre collée en bas ——— */}
      {!modal && (toTransfer.length > 0 ? (
        <div className="fixed bottom-0 end-0 start-0 z-30 lg:start-[var(--side-w,0px)] border-t border-line bg-surface/95 px-4 py-3 backdrop-blur">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
            <p className="text-sm font-semibold">{fill(toTransfer.length > 1 ? t.toPayMany : t.toPay, { n: toTransfer.length })}</p>
            <button type="button" disabled={pending} onClick={() => (ownerShops ? openCart() : toTransfer.length > 1 ? payAll() : openItem(toTransfer[0]))} className="btn btn-primary !font-semibold disabled:opacity-60">{pending ? "…" : toTransfer.length > 1 && !ownerShops ? `${t.toPayGo} ${formatMad(transferTotal, locale)}` : t.toPayGo}</button>
          </div>
        </div>
      ) : view.isOwner && view.shared && tab === "list" ? (
        <div className="fixed bottom-0 end-0 start-0 z-30 lg:start-[var(--side-w,0px)] border-t border-line bg-surface/95 px-4 py-3 backdrop-blur sm:hidden">
          <div className="mx-auto max-w-5xl">
            <button type="button" onClick={() => setShareOpen(true)} className={`btn w-full bg-blush-soft !py-3.5 !font-semibold text-pistache-strong hover:bg-blush-soft/70 ${guideShare ? "anim-logo" : ""}`}><Icon name="share" className="me-1.5 size-5 align-[-0.3em]" />{t.inviteFamily}</button>
            {password && <p className="mt-1.5 text-center text-xs text-muted"><Icon name="lock" /> {t.accessTitle} : <span className="font-semibold tracking-widest text-ink-soft" dir="ltr">{password}</span></p>}
          </div>
        </div>
      ) : null)}

      <ShareSheet open={shareOpen} onClose={() => setShareOpen(false)} {...shareProps} />
      {printing && privateUrl && (
        <PrintList
          locale={locale}
          name={view.babyName}
          url={privateUrl}
          password={password}
          onDone={stopPrinting}
          groups={groups.map((g) => ({ title: g.title, items: g.items.map((i) => ({ key: i.id, name: i.productId ? shortName({ id: i.productId, name: i.name }, locale) : i.name[locale], qty: i.qty, price: i.unitPrice, taken: !!i.claim })) }))}
        />
      )}
      {created && (
        <CreatedShare locale={locale} name={view.babyName} url={privateUrl} password={null} baby={view.occasion === "naissance"}
          onClose={() => setCreated(false)}
          onSent={() => { setCreated(false); setGuideShare(false); try { localStorage.setItem(SHARED_KEY, "1"); } catch { /* rien */ } }} />
      )}
      {adding && <AddGiftDialog locale={locale} view={view} onClose={(changed) => { setAdding(false); if (changed) router.refresh(); }} />}
      {finalizing && <FinalizeDialog locale={locale} view={view} onClose={() => setFinalizing(false)} />}

      {/* ——— Fenêtre produit / paiement ——— */}
      {/* Portail dans <body> : le voile couvre tout l'écran, barre de gauche comprise. */}
      {open && current && createPortal(
        <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 sm:items-center sm:p-4" onClick={() => setOpen(null)}>
          <div
            ref={itemBox}
            role="dialog"
            aria-modal="true"
            aria-label={current.name[locale]}
            onClick={(e) => e.stopPropagation()}
            className="outline-none max-h-[92vh] w-full overflow-y-auto rounded-t-[var(--radius-card)] bg-surface sm:max-w-lg sm:rounded-[var(--radius-card)]"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-surface px-5 py-3">
              {open.step === "detail" ? (
                <span className="text-sm font-semibold text-muted">{current.productId ? CATEGORIES.find((c) => c.id === current.category)?.name[locale] : view.isOwner ? M.mineGroup[locale] : fill(M.ownerGroup[locale], { name: view.owner.name })}</span>
              ) : (
                <ol className="flex items-center gap-2 text-xs font-semibold">
                  {([["auth", t.stepAccount], ["detail", t.stepReserve], ["pay", t.stepPay]] as const)
                    .filter(([k]) => (k !== "auth" || !signedIn) && (SALES || k !== "pay"))
                    .map(([k, label], i, arr) => {
                      const order = ["auth", "detail", "pay", "thanks"];
                      const done = order.indexOf(open.step) > order.indexOf(k) || (k === "detail" && open.step !== "auth");
                      const active = open.step === k;
                      return (
                        <li key={k} className="flex items-center gap-2">
                          <span className={`flex size-6 items-center justify-center rounded-full ${active ? "bg-ink text-white" : done ? "bg-brand text-white" : "bg-sand text-muted"}`}>{done && !active ? "✓" : i + 1}</span>
                          <span className={active ? "text-ink" : "text-muted"}>{label}</span>
                          {i < arr.length - 1 && <span aria-hidden="true" className="text-line-strong">—</span>}
                        </li>
                      );
                    })}
                </ol>
              )}
              <button type="button" onClick={() => setOpen(null)} aria-label={t.close} className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sand text-lg">×</button>
            </div>

            {open.step === "detail" && (
              <>
                <div className="bg-sand">
                  {current.imageUrl && current.gallery?.length ? (
                    <PhotoCarousel photos={[current.imageUrl, ...current.gallery]} className="aspect-square max-h-[45vh] w-full" />
                  ) : (
                    <Picture item={current} className="aspect-square max-h-[45vh] w-full !object-contain" />
                  )}
                </div>
                <div className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="text-xl font-semibold leading-snug">{current.name[locale]}{current.qty > 1 ? ` × ${current.qty}` : ""}</h2>
                    {!current.claim && current.unitPrice > 0 && <p className="shrink-0 text-end text-xl font-semibold">{formatMad(current.qty * current.unitPrice, locale)}{!SALES && <span className="block text-xs font-normal text-muted">{M.price[locale]}</span>}</p>}
                  </div>
                  {current.url && <a href={current.url} target="_blank" rel="noopener noreferrer nofollow" className="btn btn-secondary btn-sm mt-3 !font-semibold">{M.link[locale]} ↗</a>}
                  {current.why[locale] && <p className="mt-2 text-ink-soft">{current.why[locale]}</p>}

                  {current.claim?.status === "offered" ? (
                    <>
                      <p className={`mt-5 rounded-[var(--radius-control)] px-4 py-3 text-sm font-semibold ${current.claim.mine ? "bg-brand-soft text-brand" : "bg-sun-soft text-sun"}`}>
                        🎁 {current.claim.mine ? M.byYou[locale] : fill(M.by[locale], { name: current.claim.byName })}
                      </p>
                      {current.claim.mine && (
                        <button type="button" disabled={pending} onClick={() => { run(() => unofferAction({ itemId: current.id })); setOpen(null); }} className="mt-3 text-sm font-semibold text-ink-soft underline-offset-4 hover:underline">{M.cancel[locale]}</button>
                      )}
                    </>
                  ) : current.claim ? (
                    <p className={`mt-5 rounded-[var(--radius-control)] px-4 py-3 text-sm font-semibold ${current.claim.status === "paid" ? "bg-brand-soft text-brand" : "bg-sun-soft text-sun"}`}>
                      {current.claim.status === "paid"
                        ? `🟢 ${fill(t.paidBy, { name: current.claim.mine ? t.you : current.claim.byName })}`
                        : `🟡 ${fill(current.claim.status === "review" ? t.reviewBy : t.reservedBy, { name: current.claim.mine ? t.you : current.claim.byName })}`}
                    </p>
                  ) : null}
                  {current.claim?.note ? (
                    <p className="mt-3 rounded-[var(--radius-control)] bg-sand px-4 py-3 italic text-ink-soft" dir="auto">« {current.claim.note} »</p>
                  ) : null}
                  {current.claim ? null : current.available ? (
                    canClaim && (
                      SALES ? (
                      <>
                        <p className="mt-5 text-sm text-muted">{t.reserveNote}</p>
                        <button type="button" disabled={pending} onClick={() => reserve(current)} className="btn btn-primary mt-3 w-full disabled:opacity-50">
                          {pending ? "…" : fill(t.giveFor, { price: formatMad(current.qty * current.unitPrice, locale) })}
                        </button>
                      </>
                      ) : (
                      <>
                        <p className="mt-5 text-sm text-muted">{M.note[locale]}</p>
                        <label className="mt-4 block text-sm font-semibold">
                          {t.giftNote}
                          <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} rows={2} dir="auto" placeholder={t.giftNoteHint} className={field} />
                        </label>
                        <button type="button" disabled={pending} onClick={() => reserve(current)} className="btn btn-primary mt-3 w-full disabled:opacity-50">
                          {pending ? "…" : M.give[locale]}
                        </button>
                      </>
                      )
                    )
                  ) : potMode ? null : (
                    <p className="mt-5 rounded-[var(--radius-control)] bg-sand px-4 py-3 text-sm"><span className="font-semibold">⏳ {t.soon}</span> · {t.soonHint}</p>
                  )}
                  {error && <p role="alert" className="mt-3 text-sm font-semibold text-danger">{error}</p>}
                  {view.isOwner && !current.claim && (
                    <button type="button" disabled={pending} onClick={() => { run(() => removeItemAction({ code: view.code, itemId: current.id })); setOpen(null); }} className="mt-5 text-sm text-muted underline-offset-4 hover:underline">
                      {t.removeItem}
                    </button>
                  )}
                </div>
              </>
            )}

            {open.step === "auth" && (
              <div className="p-5">
                <div className="mb-5 flex items-center gap-3 rounded-[var(--radius-control)] bg-sand p-3">
                  <Picture item={current} className="size-14 shrink-0 rounded-xl bg-surface !text-2xl" />
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{current.name[locale]}</p>
                    <p className="text-sm text-ink-soft">{formatMad(current.qty * current.unitPrice, locale)}</p>
                  </div>
                </div>
                <p className="mb-4 font-semibold">{t.joinTitle}</p>
                <AuthPanel locale={locale} onDone={() => { setAuthed(true); reserve(current, true); }} />
                {pending && <p className="mt-3 text-center text-sm text-muted">…</p>}
              </div>
            )}

            {open.step === "pay" && current.claim?.mine && (
              <div className="p-5">
                <div className="flex items-center gap-3">
                  <Picture item={current} className="size-14 shrink-0 rounded-xl bg-sand !text-2xl" />
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{current.name[locale]}{current.qty > 1 ? ` × ${current.qty}` : ""}</p>
                    <p className="text-sm text-ink-soft">{t.payTitle}</p>
                  </div>
                </div>
                {current.claim.status === "review" ? (
                  <p className="mt-5 rounded-[var(--radius-control)] bg-brand-soft px-4 py-3 font-semibold text-brand">{t.payReview}</p>
                ) : (
                  <>
                    {current.claim.adminNote && <p className="mt-4 text-sm font-semibold text-danger">{fill(t.payRejected, { note: current.claim.adminNote })}</p>}
                    {bankReady ? (
                      <PayMethods bank={bank} t={t} amount={formatMad(current.claim.amount ?? 0, locale)} refLabel={t.payRef} reference={current.claim.reference ?? ""} />
                    ) : (
                      <p className="mt-4 rounded-[var(--radius-control)] bg-sun-soft px-4 py-3 text-sm">{t.payBankMissing}</p>
                    )}
                    {current.claim.expiresAt && <p className="mt-3 text-sm text-ink-soft">⏰ {fill(t.payDeadline, { date: dateFmt(current.claim.expiresAt) })}</p>}
                    {bankReady && (
                      <>
                      <label className="mt-5 block text-sm font-semibold">
                        {t.giftNote}
                        <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} rows={2} dir="auto" placeholder={t.giftNoteHint} className={field} />
                      </label>
                      <label className="btn btn-primary mt-4 w-full cursor-pointer">
                        <Icon name="clip" className="me-1.5" />{pending ? t.payUploading : t.payUpload}
                        <input type="file" accept="image/*" className="sr-only" disabled={pending} onChange={(e) => upload(current, e.target.files?.[0])} />
                      </label>
                      </>
                    )}
                  </>
                )}
                {error && <p role="alert" className="mt-3 text-sm font-semibold text-danger">{error}</p>}
                {/* Reçu envoyé : plus d'annulation, la trace du virement reste pour l'admin. */}
                {current.claim.status === "reserved" && !current.claim.hasReceipt && (
                  <button type="button" disabled={pending} onClick={() => { run(() => cancelClaimAction({ code: view.code, itemId: current.id })); setOpen(null); }} className="mt-5 block text-sm font-semibold text-ink-soft underline-offset-4 hover:underline">
                    {t.payCancel}
                  </button>
                )}
              </div>
            )}

            {open.step === "thanks" && thanks(() => setOpen(null))}
          </div>
        </div>
      , document.body)}

      {/* ——— Fenêtre « un seul virement » pour plusieurs articles ——— */}
      {/* Portail dans <body> : le voile couvre tout l'écran, barre de gauche comprise. */}
      {batch && createPortal(
        <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 sm:items-center sm:p-4" onClick={closeBatch}>
          <div
            ref={batchBox}
            role="dialog"
            aria-modal="true"
            aria-label={t.payAllTitle}
            onClick={(e) => e.stopPropagation()}
            className="outline-none max-h-[92vh] w-full overflow-y-auto rounded-t-[var(--radius-card)] bg-surface sm:max-w-lg sm:rounded-[var(--radius-card)]"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-surface px-5 py-3">
              <span className="text-sm font-semibold">{toTransfer.length > 1 ? t.payAllTitle : t.payTitle}</span>
              <button type="button" onClick={closeBatch} aria-label={t.close} className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sand text-lg">×</button>
            </div>
            {batch.step === "thanks" ? thanks(closeBatch) : (
              <div className="p-5">
                {/* Total toujours visible en haut, puis le détail rangé en trois onglets. */}
                <div className="flex items-center justify-between gap-3 rounded-[var(--radius-control)] bg-blush-soft px-4 py-3">
                  <div>
                    <p className="text-xs font-semibold text-ink-soft">{toTransfer.length > 1 ? fill(t.payAllCount, { n: toTransfer.length }) : t.payOneCount}</p>
                    <p className="text-2xl font-bold tabular-nums">{formatMad(transferTotal, locale)}</p>
                  </div>
                </div>
                <div role="tablist" className="mt-4 grid grid-cols-3 gap-1 rounded-[var(--radius-control)] bg-sand p-1">
                  {(["items", "bank", "receipt"] as const).map((id, n) => (
                    <button key={id} type="button" role="tab" aria-selected={batchTab === id} disabled={id === "receipt" && !chosen && batchTab !== "receipt"} onClick={() => setBatchTab(id)} className={`flex items-center justify-center gap-1.5 rounded-[var(--radius-small)] px-2 py-2 text-sm font-semibold transition disabled:opacity-50 ${batchTab === id ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink"}`}>
                      <span className={`flex size-5 items-center justify-center rounded-full text-xs ${batchTab === id ? "bg-pistache text-white" : "bg-surface text-muted"}`}>{n + 1}</span>
                      {id === "items" ? t.payTabItems : id === "bank" ? t.payTabBank : t.payTabReceipt}
                    </button>
                  ))}
                </div>
                {batchTab === "items" && (
                  <>
                  {/* Au-delà de 5 articles, seule la liste défile (la fenêtre garde sa taille). */}
                  <ul className={`mt-3 divide-y divide-line rounded-[var(--radius-control)] border border-line ${toTransfer.length > 5 ? "max-h-[22.5rem] overflow-y-auto overscroll-contain" : "overflow-hidden"}`}>
                    {toTransfer.map((i) => (
                      <li key={i.id} className="flex items-center gap-3 px-3 py-2.5">
                        <Picture item={i} className="size-11 shrink-0 rounded-lg bg-sand !text-xl" />
                        <p className="min-w-0 flex-1 text-sm leading-snug">
                          <span className="line-clamp-2">{i.name[locale]}</span>
                          {i.qty > 1 && <span className="text-xs text-muted">× {i.qty}</span>}
                        </p>
                        <div className="shrink-0 text-end">
                          <p className="font-semibold tabular-nums">{formatMad(i.claim?.amount ?? 0, locale)}</p>
                          <button type="button" disabled={pending} onClick={() => { closeBatch(); run(() => cancelClaimAction({ code: view.code, itemId: i.id })); }} className="text-xs font-semibold text-muted underline-offset-4 hover:text-ink hover:underline">{t.cancel}</button>
                        </div>
                      </li>
                    ))}
                  </ul>
                  <button type="button" onClick={() => setBatchTab("bank")} className="btn btn-primary mt-4 w-full">{t.payNext}</button>
                  </>
                )}
                {batchTab !== "items" && !bankReady && (
                  <p className="mt-4 rounded-[var(--radius-control)] bg-sun-soft px-4 py-3 text-sm">{t.payBankMissing}</p>
                )}
                {batchTab === "bank" && bankReady && (
                  <>
                  <PayMethods bank={bank} t={t} refLabel={toTransfer.length > 1 ? t.payAllRef : t.payRef} reference={batch.reference} onChoose={setChosen} />
                  {transferDeadline && <p className="mt-3 text-sm text-ink-soft">⏰ {fill(t.payDeadline, { date: dateFmt(transferDeadline) })}</p>}
                  <button type="button" disabled={!chosen} title={chosen ? undefined : t.payHow} onClick={() => setBatchTab("receipt")} className="btn btn-primary mt-4 w-full disabled:opacity-50">{t.payNext}</button>
                  </>
                )}
                {batchTab === "receipt" && bankReady && toTransfer.length > 0 && (
                  <>
                  <label className="mt-4 block text-sm font-semibold">
                    {t.giftNote}
                    <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} rows={2} dir="auto" placeholder={t.giftNoteHint} className={field} />
                  </label>
                  {/* Zone d'envoi : on choisit (ou glisse) la capture, on la voit, puis on l'envoie. */}
                  <p className="mt-4 text-sm font-semibold">{t.receiptLabel}</p>
                  {receiptFile ? (
                    <div className="mt-1.5 flex items-center gap-3 rounded-[var(--radius-control)] border border-line p-2.5">
                      <img src={receiptFile.url} alt="" className="size-16 shrink-0 rounded-lg bg-sand object-cover" />
                      <p className="min-w-0 flex-1 truncate text-sm">{receiptFile.file.name}</p>
                      <label className="shrink-0 cursor-pointer rounded-[var(--radius-control)] border border-line px-3 py-1.5 text-sm font-semibold hover:bg-sand">
                        {t.receiptChange}
                        <input type="file" accept="image/*" className="sr-only" disabled={pending} onChange={(e) => { pickReceipt(e.target.files?.[0]); e.target.value = ""; }} />
                      </label>
                    </div>
                  ) : (
                    <label
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => { e.preventDefault(); pickReceipt(e.dataTransfer.files?.[0]); }}
                      className="mt-1.5 flex cursor-pointer flex-col items-center gap-1.5 rounded-[var(--radius-control)] border-2 border-dashed border-line bg-sand/50 px-4 py-6 text-center transition hover:border-pistache hover:bg-blush-soft"
                    >
                      <span className="flex size-11 items-center justify-center rounded-full bg-blush-soft text-pistache"><Icon name="clip" /></span>
                      <span className="text-sm font-semibold">{t.receiptPick}</span>
                      <span className="text-xs text-muted">{t.receiptHint}</span>
                      <input type="file" accept="image/*" className="sr-only" disabled={pending} onChange={(e) => { pickReceipt(e.target.files?.[0]); e.target.value = ""; }} />
                    </label>
                  )}
                  <button type="button" disabled={!receiptFile || pending} onClick={() => uploadAll()} className="btn btn-primary mt-4 w-full disabled:opacity-50">
                    {pending ? t.payUploading : t.receiptSend}
                  </button>
                  </>
                )}
                {error && <p role="alert" className="mt-3 text-sm font-semibold text-danger">{error}</p>}
              </div>
            )}
          </div>
        </div>
      , document.body)}
    </div>
    </div>
  );
}

/**
 * Cagnotte : chaque proche choisit son montant (au moins POT_MIN), puis fait un virement avec sa référence
 * et envoie le reçu. On montre qui a participé, jamais combien.
 */
function PotPanel({ locale, view, bank, signedIn, onAuthed, thanks, dateFmt }: {
  locale: Locale; view: View; bank: Bank; signedIn: boolean; onAuthed: () => void;
  thanks: (onClose: () => void, isPot?: boolean) => React.ReactNode; dateFmt: (iso: string) => string;
}) {
  const t = v2(locale);
  const router = useRouter();
  const pot = view.pot!;
  const [pending, start] = useTransition();
  const [step, setStep] = useState<null | { kind: "amount" | "auth" } | { kind: "pay"; id: string } | { kind: "thanks" }>(null);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const bankReady = !!(bank.rib && bank.holder);
  const rest = view.restPot;
  const canGive = (view.shared || view.isOwner) && view.status === "open" && !view.finalized && pot.open >= Math.min(POT_MIN, pot.open) && pot.open > 0;
  const mad = (n: number) => formatMad(n, locale);
  // Proposés en un clic : quelques montants ronds qui tiennent dans ce qui reste, et « tout le reste ».
  const quick = [100, 200, 500, 1000].filter((n) => n < pot.open);
  const value = Number.parseInt(amount, 10) || 0;
  const min = Math.min(POT_MIN, pot.open);
  // Participation qu'on vient de créer : gardée ici, car recharger la page fermerait la fenêtre.
  const [fresh, setFresh] = useState<PotContribution | null>(null);
  const current: PotContribution | undefined = step?.kind === "pay" ? (pot.mine.find((c) => c.id === step.id) ?? (fresh?.id === step.id ? fresh : undefined)) : undefined;
  const close = () => { if (step?.kind === "thanks" || fresh) router.refresh(); setFresh(null); setStep(null); };
  const potBox = useDialogFocus<HTMLDivElement>(!!step);

  useEffect(() => {
    if (!step) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  });

  function open() {
    setError(null);
    setAmount("");
    setNote("");
    setStep({ kind: signedIn ? "amount" : "auth" });
  }

  function give() {
    setError(null);
    if (value < min) return setError(fill(t.potMin, { min: mad(min) }));
    if (value > pot.open) return setError(fill(t.potTooMuch, { open: mad(pot.open) }));
    start(async () => {
      const res = await contributeAction({ code: view.code, amount: value });
      if (res.ok) { const { ok: _ok, ...c } = res; setFresh(c); setStep({ kind: "pay", id: c.id }); }
      else setError(res.reason === "toomuch" ? fill(t.potTooMuch, { open: mad(pot.open) }) : res.reason === "full" ? t.potFull : res.reason === "locked" ? t.lockedText : t.errorGeneric);
    });
  }

  function upload(id: string, file: File | undefined) {
    setError(null);
    if (!file || !file.type.startsWith("image/")) return setError(t.payBadFile);
    start(async () => {
      try {
        const receipt = await compressImage(file);
        const res = await contributionReceiptAction({ id, receipt, note: note.trim() || undefined });
        if (res.ok) setStep({ kind: "thanks" });
        else setError(t.errorGeneric);
      } catch {
        setError(t.payBadFile);
      }
    });
  }

  return (
    <section className="mt-6 rounded-[var(--radius-card)] border border-line bg-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 max-w-xl">
          <h2 className="text-lg font-semibold"><Icon name="gift" className="me-1.5 text-muted" />{rest ? F.restTitle[locale] : t.potTitle}</h2>
          <p className="mt-1 text-sm text-ink-soft">{rest ? F.restText[locale] : t.potText}</p>
          {rest ? (
            <div className="mt-3 max-w-sm">
              <p className="text-sm font-semibold">{fill(F.restProgress[locale], { paid: mad(pot.paid), total: mad(pot.total) })}</p>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-sm bg-sand"><div className="h-full rounded-sm bg-pistache transition-[width] duration-500" style={{ width: `${pot.total ? Math.min(100, (pot.paid / pot.total) * 100) : 0}%` }} /></div>
            </div>
          ) : pot.open > 0 && <p className="mt-2 text-sm font-semibold">{fill(t.potOpen, { open: mad(pot.open) })}</p>}
        </div>
        {canGive && (
          <button type="button" onClick={open} className="btn btn-primary shrink-0">{t.potGive}</button>
        )}
      </div>

      {pot.mine.length > 0 && (
        <ul className="mt-4 grid gap-2">
          {pot.mine.map((c) => (
            <li key={c.id} className={`flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-control)] px-4 py-3 text-sm font-semibold ${c.status === "paid" ? "bg-brand-soft text-brand" : c.status === "review" ? "bg-blush-soft text-pistache-strong" : "border border-pistache"}`}>
              <span>{fill(c.status === "paid" ? t.potPaid : c.status === "review" ? t.potReview : t.potToPay, { amount: mad(c.amount) })}</span>
              {c.status === "reserved" && (
                <button type="button" onClick={() => { setError(null); setNote(""); setStep({ kind: "pay", id: c.id }); }} className="btn btn-primary btn-sm !font-semibold">{t.toPayGo}</button>
              )}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-5 border-t border-line pt-4">
        <p className="text-sm font-semibold text-muted">{t.potGivers}</p>
        {pot.givers.length === 0 ? (
          <p className="mt-2 text-sm text-ink-soft">{t.potNobody}</p>
        ) : (
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-3">
            {pot.givers.map((g) => (
              <li key={g.id} className="flex max-w-xs items-start gap-2.5">
                <Avatar name={g.name} url={g.avatar} role={g.role} seed={g.id} className={`size-9 shrink-0 text-xs ${g.paid ? "" : "opacity-50"}`} star={g.id === view.owner.id} starLabel={t.ownerStar} />
                <span className="min-w-0 text-sm">
                  <span className="block font-semibold">{g.name}{g.paid ? " ✓" : ""}</span>
                  {g.note && <span className="line-clamp-2 italic text-ink-soft" dir="auto">« {g.note} »</span>}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Portail dans <body> : le voile couvre tout l'écran, barre de gauche comprise. */}
      {step && createPortal(
        <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 sm:items-center sm:p-4" onClick={close}>
          <div ref={potBox} role="dialog" aria-modal="true" aria-label={t.potTitle} onClick={(e) => e.stopPropagation()} className="outline-none max-h-[92vh] w-full overflow-y-auto rounded-t-[var(--radius-card)] bg-surface sm:max-w-lg sm:rounded-[var(--radius-card)]">
            <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-surface px-5 py-3">
              <span className="text-sm font-semibold">{step.kind === "pay" ? t.potMine : t.potTitle}</span>
              <button type="button" onClick={close} aria-label={t.close} className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sand text-lg">×</button>
            </div>

            {step.kind === "auth" && (
              <div className="p-5">
                <p className="mb-4 font-semibold">{t.joinTitle}</p>
                <AuthPanel locale={locale} onDone={() => { onAuthed(); setStep({ kind: "amount" }); router.refresh(); }} />
              </div>
            )}

            {step.kind === "amount" && (
              <form className="p-5" onSubmit={(e) => { e.preventDefault(); give(); }}>
                <label className="block text-lg font-semibold" htmlFor="pot-amount">{t.potAmount}</label>
                <p className="mt-1 text-sm text-ink-soft">{fill(t.potAmountHint, { min: mad(min) })} {fill(t.potOpen, { open: mad(pot.open) })}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {quick.map((n) => (
                    <button key={n} type="button" onClick={() => setAmount(String(n))} className={`rounded-full border px-4 py-2 text-sm font-semibold tabular-nums ${value === n ? "border-pistache bg-blush-soft text-ink" : "border-line-strong"}`}>{mad(n)}</button>
                  ))}
                  <button type="button" onClick={() => setAmount(String(pot.open))} className={`rounded-full border px-4 py-2 text-sm font-semibold ${value === pot.open ? "border-pistache bg-blush-soft text-ink" : "border-line-strong"}`}>{t.potRest} · {mad(pot.open)}</button>
                </div>
                <div className="relative mt-4">
                  <input id="pot-amount" inputMode="numeric" pattern="[0-9]*" value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder={String(Math.min(200, pot.open))} className={`${field} !pe-14 text-2xl font-semibold tabular-nums`} dir="ltr" />
                  <span className="pointer-events-none absolute end-4 top-1/2 -translate-y-1/2 text-muted" dir="ltr">DH</span>
                </div>
                <p className="mt-4 text-sm text-muted">{t.potNote}</p>
                {error && <p role="alert" className="mt-3 text-sm font-semibold text-danger">{error}</p>}
                <button type="submit" disabled={pending || !value} className="btn btn-primary mt-4 w-full disabled:opacity-50">{pending ? "…" : value ? fill(t.potGo, { amount: mad(value) }) : t.potGive}</button>
              </form>
            )}

            {step.kind === "pay" && current && (
              <div className="p-5">
                <div className="flex items-center justify-between gap-3 rounded-[var(--radius-control)] bg-blush-soft px-4 py-3">
                  <div>
                    <p className="text-xs font-semibold text-ink-soft">{t.potMine}</p>
                    <p className="text-2xl font-bold tabular-nums">{mad(current.amount)}</p>
                  </div>
                </div>
                {current.status === "review" ? (
                  <p className="mt-5 rounded-[var(--radius-control)] bg-brand-soft px-4 py-3 font-semibold text-brand">{t.payReview}</p>
                ) : (
                  <>
                    {current.adminNote && <p className="mt-4 text-sm font-semibold text-danger">{fill(t.payRejected, { note: current.adminNote })}</p>}
                    {bankReady ? (
                      <PayMethods bank={bank} t={t} refLabel={t.payRef} reference={current.reference} />
                    ) : (
                      <p className="mt-4 rounded-[var(--radius-control)] bg-sun-soft px-4 py-3 text-sm">{t.payBankMissing}</p>
                    )}
                    {current.expiresAt && <p className="mt-3 text-sm text-ink-soft">⏰ {fill(t.potDeadline, { date: dateFmt(current.expiresAt) })}</p>}
                    {bankReady && (
                      <>
                        <label className="mt-5 block text-sm font-semibold">
                          {t.giftNote}
                          <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} rows={2} dir="auto" placeholder={t.giftNoteHint} className={field} />
                        </label>
                        <label className="btn btn-primary mt-4 w-full cursor-pointer">
                          <Icon name="clip" className="me-1.5" />{pending ? t.payUploading : t.payUpload}
                          <input type="file" accept="image/*" className="sr-only" disabled={pending} onChange={(e) => upload(current.id, e.target.files?.[0])} />
                        </label>
                      </>
                    )}
                  </>
                )}
                {error && <p role="alert" className="mt-3 text-sm font-semibold text-danger">{error}</p>}
                {current.status === "reserved" && (
                  <button type="button" disabled={pending} onClick={() => start(async () => { await cancelContributionAction({ id: current.id }); setStep(null); router.refresh(); })} className="mt-5 block text-sm font-semibold text-ink-soft underline-offset-4 hover:underline">
                    {t.potCancel}
                  </button>
                )}
              </div>
            )}

            {step.kind === "thanks" && thanks(close, true)}
          </div>
        </div>
      , document.body)}
    </section>
  );
}

/** Rappel « Plus que X pour la livraison gratuite » : tout ce qui part chez la créatrice compte. */
function ShipBar({ locale, value }: { locale: Locale; value: number }) {
  const done = value >= FREE_SHIPPING;
  return (
    <div>
      <p className="flex items-center gap-2 text-sm font-semibold text-pistache">
        <Icon name={done ? "check" : "truck"} className="size-4 shrink-0" />
        {done ? F.freeDone[locale] : fill(F.toFree[locale], { n: formatMad(FREE_SHIPPING - value, locale) })}
      </p>
      <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-sand"><span className="block h-full rounded-full bg-pistache transition-[width] duration-500" style={{ width: `${Math.min(100, (value / FREE_SHIPPING) * 100)}%` }} /></span>
    </div>
  );
}

/**
 * Bloc de la créatrice, au-dessus des articles : rappel de la livraison gratuite, « Passer le reste en cagnotte »
 * et « Finaliser ma liste » ; une fois finalisée, son crédit et le lien vers La boutique.
 */
function OwnerPanel({ locale, view, pending, onRestPot, onFinalize }: { locale: Locale; view: View; pending: boolean; onRestPot: (on: boolean) => void; onFinalize: () => void }) {
  const ship = view.shipping!;
  const mad = (n: number) => formatMad(n, locale);
  const rest = view.items.filter((i) => !i.claim).reduce((n, i) => n + i.qty * i.unitPrice, 0);
  if (view.finalized) {
    const f = view.finalized;
    return (
      <section className="mt-6 grid gap-4 rounded-[var(--radius-card)] border border-line bg-surface p-5 sm:grid-cols-[1fr_auto] sm:items-center">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-muted"><Icon name="check" className="me-1.5 size-4" />{F.finalized[locale]}</p>
          <p className="mt-1 text-2xl font-bold tabular-nums">{fill(F.credit[locale], { n: mad(f.creditLeft) })}</p>
          {f.credit > 0 && f.creditLeft !== f.credit && <p className="text-sm text-ink-soft">{fill(F.creditOf[locale], { n: mad(f.credit) })}</p>}
          {rest > 0 && <p className="mt-1 text-sm text-ink-soft">{F.takeNote[locale]}</p>}
        </div>
        <Link href={`/${locale}/acheter?liste=${view.code}`} className="btn btn-primary">{f.creditLeft > 0 ? F.spend[locale] : F.spendNoCredit[locale]}</Link>
        <div className="sm:col-span-2"><ShipBar locale={locale} value={ship.value} /></div>
      </section>
    );
  }
  return (
    <section className="mt-6 grid gap-4 rounded-[var(--radius-card)] border border-line bg-surface p-5">
      <div>
        <ShipBar locale={locale} value={ship.value} />
        {ship.left > 0 && ship.fee > 0 && <p className="mt-1.5 text-xs text-muted">{fill(F.shipNote[locale], { fee: mad(ship.fee) })}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-line pt-4">
        <div className="min-w-0 flex-1 basis-64">
          {view.mode === "items" && !view.restPot && view.shared && rest > 0 && <p className="text-sm text-ink-soft">{fill(F.restOnText[locale], { rest: mad(rest) })}</p>}
          {view.restPot && (
            <p className="text-sm text-ink-soft">
              {F.restIsOn[locale]}{" "}
              {!view.pot?.givers.length && <button type="button" disabled={pending} onClick={() => onRestPot(false)} className="font-semibold text-ink-soft underline underline-offset-4 hover:text-ink">{F.restOff[locale]}</button>}
            </p>
          )}
          <p className="mt-1 text-sm text-ink-soft">{F.finalizeText[locale]}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {view.mode === "items" && !view.restPot && view.shared && rest > 0 && (
            <button type="button" disabled={pending} onClick={() => onRestPot(true)} className="btn btn-secondary disabled:opacity-50"><Icon name="gift" className="me-1.5 size-4" />{F.restOn[locale]}</button>
          )}
          <button type="button" disabled={pending} onClick={onFinalize} className="btn btn-primary disabled:opacity-50">{F.finalize[locale]}</button>
        </div>
      </div>
    </section>
  );
}

/** Confirmation de « Finaliser ma liste » : ce qui change, et l'adresse de livraison si elle manque encore. */
function FinalizeDialog({ locale, view, onClose }: { locale: Locale; view: View; onClose: () => void }) {
  const t = v2(locale);
  const router = useRouter();
  const box = useDialogFocus<HTMLDivElement>(true);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const missing = !view.delivery?.address || !view.delivery?.phone;
  const [delivery, setDelivery] = useState({ city: view.delivery?.city ?? "", address: view.delivery?.address ?? "", phone: view.delivery?.phone ?? "" });
  const credit = view.pot?.paid ?? 0;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [onClose]);
  function confirm() {
    setError(null);
    if (missing && (!delivery.address.trim() || !delivery.phone.trim())) return setError(F.deliveryMissing[locale]);
    start(async () => {
      if (missing) {
        const d = await setDeliveryAction({ code: view.code, city: delivery.city.trim(), address: delivery.address.trim(), phone: delivery.phone.trim() });
        if (!d.ok) return setError(t.errorGeneric);
      }
      const r = await finalizeAction({ code: view.code });
      if (r.ok || r.reason === "done") { onClose(); router.refresh(); return; }
      setError(r.reason === "pending" ? F.pending[locale] : r.reason === "delivery" ? F.deliveryMissing[locale] : t.errorGeneric);
    });
  }
  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 sm:items-center sm:p-4" onClick={onClose}>
      <div ref={box} role="dialog" aria-modal="true" aria-label={F.finalizeAsk[locale]} onClick={(e) => e.stopPropagation()} className="outline-none max-h-[92vh] w-full overflow-y-auto rounded-t-[var(--radius-card)] bg-surface sm:max-w-lg sm:rounded-[var(--radius-card)]">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-surface px-5 py-3">
          <span className="text-sm font-semibold">{F.finalize[locale]}</span>
          <button type="button" onClick={onClose} aria-label={t.close} className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sand text-lg">×</button>
        </div>
        <div className="p-5">
          <h2 className="page-title !text-2xl">{F.finalizeAsk[locale]}</h2>
          <ul className="mt-4 grid gap-2.5 text-sm text-ink-soft">
            {[F.point1[locale], fill(F.point2[locale], { credit: formatMad(credit, locale) }), F.point3[locale], F.point4[locale]].map((x, i) => (
              <li key={i} className="flex gap-2.5"><span aria-hidden="true" className="mt-1.5 size-1.5 shrink-0 rounded-full bg-pistache" />{x}</li>
            ))}
          </ul>
          {missing && (
            <div className="mt-5 grid gap-3 border-t border-line pt-4">
              <p className="font-semibold">{F.whereTo[locale]}</p>
              <label className="text-sm font-semibold">{t.deliveryCity}<CitySelect locale={locale} value={delivery.city} onChange={(city) => setDelivery({ ...delivery, city })} className={field} /></label>
              <label className="text-sm font-semibold">{t.deliveryAddress}<textarea maxLength={300} rows={2} value={delivery.address} onChange={(e) => setDelivery({ ...delivery, address: e.target.value })} className={field} /></label>
              <label className="text-sm font-semibold">{t.deliveryPhone}<input type="tel" dir="ltr" maxLength={20} value={delivery.phone} onChange={(e) => setDelivery({ ...delivery, phone: e.target.value })} className={field} /></label>
            </div>
          )}
          {error && <p role="alert" className="mt-3 text-sm font-semibold text-danger">{error}</p>}
          <div className="mt-5 flex flex-wrap gap-2">
            <button type="button" disabled={pending} onClick={confirm} className="btn btn-primary flex-1 disabled:opacity-50">{pending ? "…" : F.confirm[locale]}</button>
            <button type="button" onClick={onClose} className="btn btn-secondary">{F.notNow[locale]}</button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/** Zone de suppression dans Réglages, avec confirmation. Bloquée dès qu'un proche a payé ou envoyé un reçu. */
function DeleteZone({ locale, code, locked }: { locale: Locale; code: string; locked: boolean }) {
  const t = v2(locale);
  const router = useRouter();
  const [ask, setAsk] = useState(false);
  const [refused, setRefused] = useState(locked);
  const [pending, start] = useTransition();
  return (
    <div className="border-t border-line pt-5">
      {refused ? (
        <p className="text-sm text-muted"><Icon name="trash" className="me-1.5" />{t.deleteLocked}</p>
      ) : !ask ? (
        <button type="button" onClick={() => setAsk(true)} className="text-sm font-semibold text-danger underline-offset-4 hover:underline"><Icon name="trash" className="me-1.5" />{t.deleteTitle}</button>
      ) : (
        <div className="rounded-[var(--radius-control)] border border-danger-line bg-danger-soft p-4">
          <p className="font-semibold text-danger">{t.deleteTitle} ?</p>
          <p className="mt-1 text-sm text-ink-soft">{t.deleteText}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={pending}
              onClick={() => start(async () => {
                const r = await deleteDossierAction({ code });
                if (r.ok) router.push(`/${locale}/moi`);
                else setRefused(true);
              })}
              className="btn btn-danger btn-sm !font-semibold disabled:opacity-50"
            >
              {t.deleteConfirm}
            </button>
            <button type="button" onClick={() => setAsk(false)} className="btn btn-secondary btn-sm !font-semibold">{t.deleteCancel}</button>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * La créatrice choisit d'abord un sujet, puis voit les produits de ce sujet qui ne sont pas encore sur sa liste.
 */
function AddGiftDialog({ locale, view, onClose }: { locale: Locale; view: View; onClose: (changed: boolean) => void }) {
  const box = useDialogFocus<HTMLDivElement>(true);
  const [pending, start] = useTransition();
  const [changed, setChanged] = useState(false);
  const [topic, setTopic] = useState<string | null>(null);
  const [count, setCount] = useState(0);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(0);
  const [items, setItems] = useState<ShopProduct[] | null>(null);
  const [more, setMore] = useState(false);
  const [added, setAdded] = useState<Set<string>>(new Set(view.items.map((i) => i.productId).filter((id): id is string => !!id)));
  const close = () => onClose(changed);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  });
  // Produits du sujet choisi, cherchés sur le serveur un peu après la frappe.
  useEffect(() => {
    if (!topic) return;
    let live = true;
    const t = setTimeout(() => searchShops(q.trim(), topic, page).then((r) => {
      if (!live) return;
      setMore((r?.length ?? 0) >= 48);
      setItems((old) => (page ? [...(old ?? []), ...(r ?? [])] : r ?? []));
    }), page || !q ? 0 : 250);
    return () => { live = false; clearTimeout(t); };
  }, [topic, q, page]);
  const pick = (id: string | null) => { setTopic(id); setQ(""); setPage(0); setItems(null); };
  // Le champ de recherche écrit tout seul des exemples pris dans les produits du sujet.
  const examples = [...new Set((items ?? []).slice(0, 12).map((p) => p.name[locale].split(/\s+/).slice(0, 2).join(" ").replace(/[^\p{L}\p{N}' ]/gu, "").trim().toLowerCase()).filter((w) => w.length > 3))].slice(0, 5);
  const exKey = examples.join("|");
  const [typed, setTyped] = useState("");
  useEffect(() => {
    const list = exKey ? exKey.split("|") : [];
    if (!list.length || q || window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setTyped(""); return; }
    let word = 0, n = 0, dir = 1, timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const w = list[word];
      n += dir;
      setTyped(w.slice(0, n));
      let wait = dir > 0 ? 90 : 40;
      if (n >= w.length) { dir = -1; wait = 1400; }
      else if (n <= 0) { dir = 1; word = (word + 1) % list.length; wait = 350; }
      timer = setTimeout(tick, wait);
    };
    timer = setTimeout(tick, 600);
    return () => clearTimeout(timer);
  }, [exKey, q]);

  function addIdea(id: string) {
    start(async () => {
      const r = await addProductAction({ code: view.code, productId: id });
      if (r.ok) { setAdded((s) => new Set(s).add(id)); setChanged(true); setCount((n) => n + 1); }
    });
  }

  // Les sujets de la liste d'abord, puis les autres sujets de la même occasion.
  const ids = [...new Set([...view.topics, ...occasionOf(view.occasion).topics])];
  const topics = ids.map((id) => CATEGORIES.find((c) => c.id === id)).filter((c): c is (typeof CATEGORIES)[number] => !!c);
  const current = topics.find((c) => c.id === topic);
  const list = (items ?? []).filter((p) => !added.has(p.id));

  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 sm:items-center sm:p-4" onClick={close}>
      <div ref={box} role="dialog" aria-modal="true" aria-label={M.add[locale]} onClick={(e) => e.stopPropagation()} className="outline-none flex h-[88dvh] max-h-[88dvh] w-full flex-col sm:h-auto overflow-hidden rounded-t-[var(--radius-card)] bg-surface sm:max-w-lg sm:rounded-[var(--radius-card)]">
        <div className="flex items-center gap-3 border-b border-line px-5 py-3">
          {current && <button type="button" onClick={() => pick(null)} aria-label={M.back[locale]} className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sand text-lg rtl:rotate-180">‹</button>}
          <span className="min-w-0 flex-1 truncate font-semibold">{current ? current.name[locale] : M.pickTopic[locale]}</span>
          <button type="button" onClick={close} aria-label={v2(locale).close} className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sand text-lg">×</button>
        </div>
        {!current ? (
          <ul className="grid grid-cols-3 gap-2 overflow-y-auto p-5 sm:grid-cols-4">
            {topics.map((c) => (
              <li key={c.id}>
                <button type="button" onClick={() => pick(c.id)} className="anim-press flex h-full w-full flex-col items-center gap-1.5 rounded-[var(--radius-control)] p-2 text-center text-[13px] font-semibold leading-tight hover:bg-sand">
                  <img src={`/illus/${c.id}.webp`} alt="" width={52} height={52} className="size-13" />
                  {c.name[locale]}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col px-4 pb-4 pt-3">
            <input type="search" value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} placeholder={typed ? `${M.searchEx[locale]} ${typed}` : M.search[locale]} className={`${field} !mt-0 !text-base`} />
            <div className="mt-3 min-h-0 flex-1 overflow-y-auto overscroll-contain">
              {!items && <p className="py-6 text-center text-sm text-muted">…</p>}
              {items && !list.length && !more && <p className="py-6 text-center text-sm text-muted">{M.none[locale]}</p>}
              <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {list.map((p) => (
                  <li key={p.id}>
                    <button type="button" disabled={pending} onClick={() => addIdea(p.id)} aria-label={`${M.addShort[locale]} : ${p.name[locale]}`} className="anim-press relative flex h-full w-full flex-col overflow-hidden rounded-[var(--radius-control)] border border-line bg-surface text-start hover:border-pistache">
                      <img src={p.image ?? ""} alt="" loading="lazy" width="320" height="320" className="aspect-square w-full bg-white object-contain" />
                      <span aria-hidden="true" className="absolute end-1.5 top-1.5 flex size-7 items-center justify-center rounded-full bg-pistache text-lg leading-none text-white shadow-sm">+</span>
                      <span className="block px-2 pb-2 pt-1"><span className="line-clamp-2 text-xs font-semibold leading-snug">{p.name[locale]}</span></span>
                    </button>
                  </li>
                ))}
              </ul>
              {more && <button type="button" onClick={() => setPage((n) => n + 1)} className="btn btn-secondary btn-sm mx-auto mt-4 block !font-semibold">{M.more[locale]}</button>}
            </div>
            {changed && <button type="button" onClick={close} className="btn btn-primary mt-3 w-full">✓ {fill(M.doneN[locale], { n: count })}</button>}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
