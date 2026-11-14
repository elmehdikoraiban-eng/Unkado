import { useEffect, useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { formatMad, type CartGroup, type CartItem, type Locale } from "@mamanona/shared";
import Link from "@/components/Link";
import { Icon } from "@/components/Icon";
import { CitySelect } from "@/components/CitySelect";
import { bankFrom, PayMethods, type Bank } from "@/components/PayMethods";
import { addSelfAction, addToListAction, cancelClaimAction, cartBatchAction, removeOneSelfAction, cartReceiptAction, fetchBank, setDeliveryAction } from "@/lib/actions";
import { cartCount, refreshCart, useCart, FREE_SHIPPING } from "@/lib/cart";
import { useDialogFocus } from "@/lib/useDialogFocus";
import { compressImage } from "@/lib/compress";
import { fill } from "@/lib/i18n/messages";
import { v2 } from "@/lib/i18n/v2";
import { useRouter } from "@/lib/router";

/**
 * Panier unique, ouvert depuis l'icône en haut à droite : les cadeaux réservés sur des listes (partie rose)
 * et les achats pour soi (partie verte), payés en un seul virement avec un seul reçu.
 * Darija au masculin : on est dans l'espace connecté.
 */
const C = {
  cart: { fr: "Mon panier", en: "My cart", ar: "السلة ديالي" },
  open: { fr: "Ouvrir le panier", en: "Open cart", ar: "حل السلة" },
  forList: { fr: "Pour la liste « {name} »", en: "For the list “{name}”", ar: "لليستة ديال {name}" },
  forListNote: { fr: "Livré avec le reste de la liste", en: "Delivered with the rest of the list", ar: "كيوصل مع باقي الليستة" },
  forMe: { fr: "Pour moi", en: "For me", ar: "ليا أنا" },
  less: { fr: "Un de moins", en: "One less", ar: "وحدة قل" },
  more: { fr: "Un de plus", en: "One more", ar: "وحدة زايدة" },
  noMore: { fr: "Il n’y en a plus en stock pour l’instant.", en: "No more in stock for now.", ar: "ما بقاش فالستوك دابا." },
  forMeNote: { fr: "Livré chez toi", en: "Delivered to you", ar: "كيوصلك لدارك" },
  shipInfo: { fr: "Livraison gratuite partout au Maroc à partir de 399 DH", en: "Free delivery across Morocco from 399 DH", ar: "التوصيل فابور فكل المغرب من 399 درهم" },
  empty: { fr: "Ton panier est vide.", en: "Your cart is empty.", ar: "السلة خاوية." },
  emptyText: { fr: "Les cadeaux que tu réserves sur une liste et ce que tu achètes pour toi arrivent ici.", en: "Gifts you reserve on a list and what you buy for yourself show up here.", ar: "الهدايا لي كتحجز فشي ليستة و الحوايج لي كتشري لراسك كيبانو هنا." },
  shop: { fr: "La boutique", en: "The shop", ar: "الحانوت" },
  total: { fr: "Total", en: "Total", ar: "المجموع" },
  shipping: { fr: "Livraison", en: "Delivery", ar: "التوصيل" },
  inclShipping: { fr: "dont livraison {n}", en: "incl. delivery {n}", ar: "فيهم التوصيل {n}" },
  freeDelivery: { fr: "Livraison offerte", en: "Free delivery", ar: "التوصيل فابور" },
  toFree: { fr: "Plus que {n} pour la livraison gratuite", en: "{n} more for free delivery", ar: "باقي {n} و التوصيل فابور" },
  pay: { fr: "Payer en une seule fois", en: "Pay all at once", ar: "خلّص مرة وحدة" },
  tabDelivery: { fr: "Livraison", en: "Delivery", ar: "التوصيل" },
  deliveryText: { fr: "Où veux-tu recevoir tes achats ?", en: "Where should we deliver your order?", ar: "فين بغيتي توصلك الطلبية؟" },
  city: { fr: "Ville", en: "City", ar: "المدينة" },
  address: { fr: "Adresse", en: "Address", ar: "العنوان" },
  phone: { fr: "Téléphone", en: "Phone", ar: "التيليفون" },
  deliveryMissing: { fr: "Écris ton adresse et ton téléphone pour la livraison.", en: "Enter your address and phone for delivery.", ar: "كتب العنوان و التيليفون باش نوصلوك." },
  deliveryNote: { fr: "Les cadeaux des listes, eux, sont livrés avec la liste.", en: "Gifts for lists are delivered with the list.", ar: "الهدايا ديال الليستات كيوصلو مع الليستة." },
  thanksSelf: { fr: "On vérifie ton paiement, puis on prépare ta commande et on te la livre.", en: "We check your payment, then prepare and deliver your order.", ar: "غادي نتأكدو من الخلاص، نوجدو الطلبية ديالك و نوصلوها ليك." },
  thanksList: { fr: "On vérifie ton paiement. Merci pour ce cadeau !", en: "We check your payment. Thanks for this gift!", ar: "غادي نتأكدو من الخلاص. شكرا على الهدية!" },
  items: { fr: "{n} articles", en: "{n} items", ar: "{n} حوايج" },
  item: { fr: "1 article", en: "1 item", ar: "حاجة وحدة" },
  myList: { fr: "Ma liste « {name} »", en: "My list “{name}”", ar: "الليستة ديالي « {name} »" },
  myListNote: { fr: "Payé avec ton crédit, livré avec ta liste", en: "Paid with your credit, delivered with your list", ar: "بالكريدي ديالك، كيوصل مع الليستة" },
  credit: { fr: "Crédit de la cagnotte", en: "Group gift credit", ar: "الكريدي ديال الكاغنوط" },
  listShipping: { fr: "Livraison de la liste", en: "List delivery", ar: "التوصيل ديال الليستة" },
  payCredit: { fr: "Valider avec mon crédit", en: "Confirm with my credit", ar: "كمّل بالكريدي ديالي" },
  thanksCredit: { fr: "C’est payé avec ton crédit. On prépare ta liste et on te la livre.", en: "Paid with your credit. We prepare your list and deliver it.", ar: "تخلّص بالكريدي ديالك. غادي نوجدو الليستة و نوصلوها ليك." },
  listDeliveryMissing: { fr: "Ajoute l’adresse de livraison dans les réglages de ta liste.", en: "Add the delivery address in your list settings.", ar: "زيد العنوان فالإعدادات ديال الليستة." },
} as const;

type Step = "cart" | "delivery" | "bank" | "receipt" | "thanks";
/** Bouton vert « Payer », le même que dans la barre du bas des listes. */
/** Posé avant un rechargement de page pour rouvrir le panier juste après. */
const REOPEN = "mn-cart-reopen";
const PAY = "btn btn-primary !py-3.5 !font-semibold";
const field = "mt-1 block w-full rounded-[var(--radius-control)] border border-line-strong bg-surface px-3 py-2.5 text-base font-normal";

export function CartButton({ locale }: { locale: Locale }) {
  const cart = useCart();
  const btn = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    // La barre du haut existe deux fois (ordinateur, mobile) : seule celle qui est visible ouvre le panneau.
    const onOpen = () => { if (btn.current?.offsetParent) setOpen(true); };
    window.addEventListener("mn:cart-open", onOpen);
    return () => window.removeEventListener("mn:cart-open", onOpen);
  }, []);
  const loaded = !!cart;
  useEffect(() => {
    if (!loaded || !btn.current?.offsetParent) return;
    try { if (sessionStorage.getItem(REOPEN)) { sessionStorage.removeItem(REOPEN); setOpen(true); } } catch { /* navigation privée */ }
  }, [loaded]);
  if (!cart) return null;
  const n = cartCount(cart);
  return (
    <>
      <button ref={btn} data-tour="cart" type="button" onClick={() => setOpen(true)} aria-label={`${C.open[locale]}${n ? ` (${n})` : ""}`} title={C.cart[locale]}
        className="relative flex size-10 items-center justify-center rounded-full text-ink transition hover:bg-sand">
        <Icon name="cart" className="size-[1.4rem]" />
        {n > 0 && <span className="absolute -end-0.5 -top-0.5 flex min-w-[1.15rem] items-center justify-center rounded-full bg-logo-pink px-1 text-[0.68rem] font-bold leading-[1.15rem] text-white tabular-nums">{n}</span>}
      </button>
      {/* Rendu à la racine de la page : la barre du haut floutée (backdrop-filter) enfermerait sinon le panneau dans sa hauteur. */}
      {open && createPortal(<CartPanel locale={locale} onClose={() => setOpen(false)} />, document.body)}
    </>
  );
}

function Thumb({ item }: { item: CartItem }) {
  return item.imageUrl
    ? <img src={item.imageUrl} alt="" loading="lazy" className="size-11 shrink-0 rounded-lg bg-surface object-cover" />
    : <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-surface text-xl">{item.emoji}</span>;
}

function CartPanel({ locale, onClose }: { locale: Locale; onClose: () => void }) {
  const t = v2(locale);
  const box = useDialogFocus<HTMLDivElement>(true);
  const cart = useCart();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [step, setStep] = useState<Step>("cart");
  const [reference, setReference] = useState<string | null>(null);
  const [bank, setBank] = useState<Bank | null>(null);
  const [delivery, setDelivery] = useState(cart?.delivery ?? { city: "", address: "", phone: "" });
  const [note, setNote] = useState("");
  const [receipt, setReceipt] = useState<{ file: File; url: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Ce qu'on paie : figé au moment de « Payer », pour que le total ne bouge pas pendant le virement.
  const [paying, setPaying] = useState<{ groups: CartGroup[]; total: number; shipping: number } | null>(null);
  const [paidWithCredit, setPaidWithCredit] = useState(false);
  // Onglet Paiement : « Suivant » seulement une fois un moyen de paiement choisi.
  const [chosen, setChosen] = useState(false);

  useEffect(() => {
    fetchBank().then((s) => s && setBank(bankFrom(s)));
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, []);
  useEffect(() => { if (cart && step === "cart") setDelivery(cart.delivery); }, [cart?.delivery.address, cart?.delivery.city, cart?.delivery.phone]);

  function close() {
    if (step === "thanks") router.refresh();
    onClose();
  }

  const groups = paying?.groups ?? cart?.groups ?? [];
  const total = paying?.total ?? cart?.total ?? 0;
  const shipping = paying?.shipping ?? (cart ? cart.shipping + cart.listShipping : 0);
  const credit = groups.reduce((n, g) => n + (g.finalized?.credit ?? 0), 0);
  const listShipping = groups.reduce((n, g) => n + (g.finalized?.shipping ?? 0), 0);
  const selfShipping = (cart?.shipping ?? 0);
  const self = groups.find((g) => g.kind === "self");
  // Petit mot et délai de réservation : seulement pour les cadeaux offerts sur la liste de quelqu'un d'autre.
  const hasList = groups.some((g) => g.kind === "list" && !g.finalized);
  const bankReady = !!(bank?.rib && bank.holder);
  // « Réservé pour toi jusqu'au … » ne concerne que les cadeaux d'une liste : un achat pour soi dans La boutique n'affiche pas ce délai.
  const deadline = groups.filter((g) => g.kind === "list" && !g.finalized).flatMap((g) => g.items.map((i) => i.expiresAt)).filter((d): d is string => !!d).sort()[0];
  const dateFmt = (iso: string) =>
    new Intl.DateTimeFormat(locale === "ar" ? "ar-MA" : locale === "en" ? "en-GB" : "fr-FR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
  const steps: Step[] = self ? ["delivery", "bank", "receipt"] : ["bank", "receipt"];
  const stepLabel = (s: Step) => (s === "delivery" ? C.tabDelivery[locale] : s === "bank" ? t.payTabBank : t.payTabReceipt);

  const cancel = (g: CartGroup, i: CartItem) => start(async () => {
    await cancelClaimAction({ code: g.code, itemId: i.itemId });
    await refreshCart();
    // Sur une page de liste, la page se recharge pour libérer l'article : le panier se rouvre ensuite.
    // Ailleurs, pas de rechargement : le panier reste ouvert.
    if (/\/d\//.test(window.location.pathname)) {
      try { sessionStorage.setItem(REOPEN, "1"); } catch { /* navigation privée */ }
      router.refresh();
    }
  });

  // Achats pour soi : quantité réglable (x2, x3…) directement dans le panier.
  const changeQty = (g: CartGroup, i: CartItem, delta: 1 | -1) => start(async () => {
    setError(null);
    const res = delta < 0 ? await removeOneSelfAction(i.itemId)
      : g.finalized ? await addToListAction({ code: g.code, productId: i.productId }) : await addSelfAction({ productId: i.productId, lang: locale });
    if (!res.ok) setError(res.reason === "unavailable" || res.reason === "limit" ? C.noMore[locale] : t.errorGeneric);
    await refreshCart();
  });

  const batch = () => start(async () => {
    setError(null);
    const res = await cartBatchAction();
    // Le total revient du serveur : il compte la livraison de la ville qu'on vient d'écrire.
    // Tout payé avec le crédit de la cagnotte : pas de virement, c'est fini.
    if (res.ok && res.paid) { setPaidWithCredit(true); setStep("thanks"); await refreshCart(); }
    else if (res.ok) { setReference(res.reference); setPaying((p) => p && { ...p, total: res.total, shipping: res.shipping }); setStep("bank"); }
    else setError(res.reason === "delivery" ? C.deliveryMissing[locale] : res.reason === "listdelivery" ? C.listDeliveryMissing[locale] : t.errorGeneric);
  });

  function pay() {
    if (!cart?.groups.length) return;
    setPaying({ groups: cart.groups, total: cart.total, shipping: cart.shipping + cart.listShipping });
    setError(null);
    if (cart.groups.some((g) => g.kind === "self")) setStep("delivery");
    else batch();
  }

  function saveDelivery() {
    if (!self) return batch();
    if (!delivery.address.trim() || !delivery.phone.trim()) return setError(C.deliveryMissing[locale]);
    start(async () => {
      const r = await setDeliveryAction({ code: self.code, city: delivery.city.trim(), address: delivery.address.trim(), phone: delivery.phone.trim() });
      if (!r.ok) return setError(t.errorGeneric);
      batch();
    });
  }

  function pick(file: File | undefined) {
    setError(null);
    if (!file) return;
    if (!file.type.startsWith("image/")) return setError(t.payBadFile);
    setReceipt((old) => { if (old) URL.revokeObjectURL(old.url); return { file, url: URL.createObjectURL(file) }; });
  }

  function send() {
    if (!reference || !receipt) return;
    start(async () => {
      try {
        const data = await compressImage(receipt.file);
        const r = await cartReceiptAction({ reference, receipt: data, note: hasList ? note.trim() || undefined : undefined });
        if (!r.ok) return setError(t.errorGeneric);
        setStep("thanks");
        await refreshCart();
      } catch {
        setError(t.payBadFile);
      }
    });
  }

  return (
    <div ref={box} className="fixed inset-0 z-50 outline-none" role="dialog" aria-modal="true" aria-label={C.cart[locale]}>
      <button type="button" aria-label={t.close} onClick={close} className="drawer-backdrop absolute inset-0 bg-ink/35 backdrop-blur-[2px]" />
      <div className="absolute inset-y-0 end-0 flex w-full flex-col bg-surface shadow-2xl sm:max-w-md">
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <h2 className="text-lg font-semibold">{C.cart[locale]}</h2>
          <button type="button" onClick={close} aria-label={t.close} className="flex size-9 items-center justify-center rounded-full bg-sand text-lg">×</button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          {step === "thanks" ? (
            <div className="py-10 text-center">
              <p className="text-5xl" aria-hidden="true">🎁</p>
              <p className="page-title mt-4">{t.thanksTitle}</p>
              <p className="page-sub">{paidWithCredit ? C.thanksCredit[locale] : self ? C.thanksSelf[locale] : C.thanksList[locale]}</p>
              <button type="button" onClick={close} className="btn btn-primary mt-6 w-full">{t.close}</button>
            </div>
          ) : step === "cart" ? (
            !cart ? null : groups.length === 0 ? (
              <div className="py-10 text-center">
                <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-sand text-muted"><Icon name="cart" className="size-7" /></span>
                <p className="mt-4 font-semibold">{C.empty[locale]}</p>
                <p className="mt-1 text-sm text-ink-soft">{C.emptyText[locale]}</p>
                <Link href={`/${locale}/acheter`} onClick={onClose} className="btn btn-primary mt-5">{C.shop[locale]}</Link>
              </div>
            ) : (
              <div className="grid gap-3">
                {/* Livraison gratuite : bien visible en haut du panier, avec la progression vers 399 DH. */}
                {self && (() => {
                  const mine = self.items.reduce((n, i) => n + i.amount, 0);
                  const done = mine >= FREE_SHIPPING;
                  return (
                    <div className="rounded-xl border border-line px-4 py-3 text-center">
                      <p className="flex items-center justify-center gap-2 text-sm font-semibold text-pistache">
                        <Icon name={done ? "check" : "truck"} className="size-4 shrink-0" />
                        {done ? C.freeDelivery[locale] : fill(C.toFree[locale], { n: formatMad(FREE_SHIPPING - mine, locale) })}
                      </p>
                      <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-sand"><span className="block h-full rounded-full bg-pistache transition-[width] duration-500" style={{ width: `${Math.min(100, (mine / FREE_SHIPPING) * 100)}%` }} /></span>
                    </div>
                  );
                })()}
                {groups.map((g) => {
                  // Sa liste finalisée se remplit comme ses achats pour soi : quantités réglables, crédit et livraison de la liste.
                  const fin = g.finalized;
                  const mine = g.kind === "self" || !!fin;
                  const sum = g.items.reduce((s, i) => s + i.amount, 0);
                  return (
                    <section key={g.code} className={`rounded-xl px-4 py-3 ${mine ? "bg-blush-soft" : "bg-lilac-soft"}`}>
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="flex items-center gap-1.5 font-semibold">
                            <Icon name={fin ? "gift" : mine ? "bag" : "gift"} className={`size-[1.1rem] shrink-0 ${mine ? "text-pistache" : "text-lilac"}`} />
                            <span className="truncate">{fin ? fill(C.myList[locale], { name: g.title }) : mine ? C.forMe[locale] : fill(C.forList[locale], { name: g.title })}</span>
                          </p>
                          <p className="mt-0.5 text-xs text-muted">{fin ? C.myListNote[locale] : mine ? `${C.forMeNote[locale]}${delivery.city ? ` · ${delivery.city}` : ""}` : C.forListNote[locale]}</p>
                        </div>
                        <p className="shrink-0 font-semibold tabular-nums">{formatMad(sum, locale)}</p>
                      </div>
                      <ul className="mt-2 divide-y divide-ink/10">
                        {g.items.map((i) => (
                          <li key={i.itemId} className="flex items-center gap-3 py-2.5">
                            <Thumb item={i} />
                            <p className="min-w-0 flex-1 text-sm leading-snug">
                              <span className="line-clamp-2">{i.name[locale]}</span>
                              <span className="text-xs text-muted tabular-nums">{i.qty > 1 ? `${i.qty} × ${formatMad(i.amount / i.qty, locale)}` : formatMad(i.amount, locale)}</span>
                            </p>
                            {mine && !paying && (
                              <span className="flex shrink-0 items-center gap-1 rounded-full bg-pistache/10 p-1" dir="ltr">
                                <button type="button" aria-label={C.less[locale]} disabled={pending || i.qty <= 1} onClick={() => changeQty(g, i, -1)} className="anim-press grid size-7 place-items-center rounded-full bg-surface text-lg font-semibold leading-none text-pistache shadow-sm disabled:opacity-40">−</button>
                                <span className="min-w-[1.5rem] text-center text-sm font-semibold tabular-nums text-pistache">{i.qty}</span>
                                <button type="button" aria-label={C.more[locale]} disabled={pending} onClick={() => changeQty(g, i, 1)} className="anim-press grid size-7 place-items-center rounded-full bg-pistache text-lg font-semibold leading-none text-on-pistache shadow-sm disabled:opacity-50">+</button>
                              </span>
                            )}
                            <button type="button" disabled={pending} onClick={() => cancel(g, i)} className="shrink-0 text-xs font-semibold text-danger underline-offset-4 hover:underline disabled:opacity-50">{t.removeItem}</button>
                          </li>
                        ))}
                      </ul>
                      {fin && (
                        <div className="mt-1 grid gap-1 border-t border-ink/10 pt-2.5 text-sm">
                          {fin.shipping > 0 && <p className="flex justify-between text-ink-soft"><span>{C.listShipping[locale]}</span><span className="tabular-nums">{formatMad(fin.shipping, locale)}</span></p>}
                          {fin.credit > 0 && <p className="flex justify-between font-semibold text-pistache"><span>{C.credit[locale]}</span><span className="tabular-nums" dir="ltr">−{formatMad(fin.credit, locale)}</span></p>}
                          <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-pistache">
                            <Icon name={fin.freeLeft ? "truck" : "check"} className="size-3.5 shrink-0" />
                            {fin.freeLeft ? fill(C.toFree[locale], { n: formatMad(fin.freeLeft, locale) }) : C.freeDelivery[locale]}
                          </p>
                        </div>
                      )}
                    </section>
                  );
                })}
              </div>
            )
          ) : (
            <>
              <div className="rounded-[var(--radius-control)] bg-blush-soft px-4 py-3">
                <p className="text-xs font-semibold text-ink-soft">{(() => { const n = groups.reduce((s, g) => s + g.items.reduce((m, i) => m + i.qty, 0), 0); return n > 1 ? fill(C.items[locale], { n }) : C.item[locale]; })()}</p>
                <p className="text-2xl font-bold tabular-nums">{formatMad(total, locale)}</p>
                {shipping > 0 && <p className="text-xs text-ink-soft">{fill(C.inclShipping[locale], { n: formatMad(shipping, locale) })}</p>}
              </div>
              <ol className="mt-4 grid gap-1 rounded-[var(--radius-control)] bg-sand p-1" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
                {steps.map((s, n) => (
                  <li key={s} aria-current={s === step ? "step" : undefined} className={`flex items-center justify-center gap-1.5 rounded-[var(--radius-small)] px-2 py-2 text-sm font-semibold ${s === step ? "bg-surface text-ink shadow-sm" : "text-muted"}`}>
                    <span className={`flex size-5 items-center justify-center rounded-full text-xs ${s === step ? "bg-pistache text-white" : "bg-surface text-muted"}`}>{n + 1}</span>
                    {stepLabel(s)}
                  </li>
                ))}
              </ol>

              {step === "delivery" && (
                <div className="mt-4">
                  <p className="text-sm text-ink-soft">{C.deliveryText[locale]}</p>
                  <label className="mt-3 block text-sm font-semibold">{C.city[locale]}<CitySelect locale={locale} value={delivery.city} onChange={(city) => setDelivery({ ...delivery, city })} className={field} /></label>
                  <label className="mt-3 block text-sm font-semibold">{C.address[locale]}<input value={delivery.address} onChange={(e) => setDelivery({ ...delivery, address: e.target.value })} maxLength={300} autoComplete="street-address" className={field} /></label>
                  <label className="mt-3 block text-sm font-semibold">{C.phone[locale]}<input value={delivery.phone} onChange={(e) => setDelivery({ ...delivery, phone: e.target.value })} maxLength={20} inputMode="tel" autoComplete="tel" dir="ltr" className={field} /></label>
                  {hasList && <p className="mt-3 text-xs text-muted">{C.deliveryNote[locale]}</p>}
                </div>
              )}

              {step !== "delivery" && !bankReady && <p className="mt-4 rounded-[var(--radius-control)] bg-sun-soft px-4 py-3 text-sm">{t.payBankMissing}</p>}

              {step === "bank" && bankReady && bank && reference && (
                <>
                  <PayMethods bank={bank} t={t} refLabel={t.payAllRef} reference={reference} onChoose={setChosen} />
                  {deadline && <p className="mt-3 text-sm text-ink-soft">⏰ {fill(t.payDeadline, { date: dateFmt(deadline) })}</p>}
                </>
              )}

              {step === "receipt" && bankReady && (
                <>
                  {hasList && (
                    <label className="mt-4 block text-sm font-semibold">
                      {t.giftNote}
                      <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} rows={2} dir="auto" placeholder={t.giftNoteHint} className={field} />
                    </label>
                  )}
                  <p className="mt-4 text-sm font-semibold">{t.receiptLabel}</p>
                  {receipt ? (
                    <div className="mt-1.5 flex items-center gap-3 rounded-[var(--radius-control)] border border-line p-2.5">
                      <img src={receipt.url} alt="" className="size-16 shrink-0 rounded-lg bg-sand object-cover" />
                      <p className="min-w-0 flex-1 truncate text-sm">{receipt.file.name}</p>
                      <label className="shrink-0 cursor-pointer rounded-[var(--radius-control)] border border-line px-3 py-1.5 text-sm font-semibold hover:bg-sand">
                        {t.receiptChange}
                        <input type="file" accept="image/*" className="sr-only" disabled={pending} onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
                      </label>
                    </div>
                  ) : (
                    <label onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files?.[0]); }}
                      className="mt-1.5 flex cursor-pointer flex-col items-center gap-1.5 rounded-[var(--radius-control)] border-2 border-dashed border-line bg-sand/50 px-4 py-6 text-center transition hover:border-pistache hover:bg-blush-soft">
                      <span className="flex size-11 items-center justify-center rounded-full bg-blush-soft text-pistache"><Icon name="clip" /></span>
                      <span className="text-sm font-semibold">{t.receiptPick}</span>
                      <span className="text-xs text-muted">{t.receiptHint}</span>
                      <input type="file" accept="image/*" className="sr-only" disabled={pending} onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
                    </label>
                  )}
                </>
              )}
            </>
          )}
          {error && <p role="alert" className="mt-3 text-sm font-semibold text-danger">{error}</p>}
        </div>

        {/* Bas du panneau : le total et le bouton de l'étape. */}
        {step !== "thanks" && groups.length > 0 && (
          <div className="border-t border-line px-5 py-4">
            {step === "cart" ? (
              <>
                {groups.length > 1 && <p className="text-sm tabular-nums text-ink-soft" dir="ltr">{groups.map((g) => g.items.reduce((s, i) => s + i.amount, 0)).join(" + ")}</p>}
                {selfShipping > 0 && <div className="mt-1 flex items-center justify-between text-sm text-ink-soft"><span>{C.shipping[locale]}{delivery.city ? ` · ${delivery.city}` : ""}</span><span className="tabular-nums">{formatMad(selfShipping, locale)}</span></div>}
                {listShipping > 0 && <div className="mt-1 flex items-center justify-between text-sm text-ink-soft"><span>{C.listShipping[locale]}</span><span className="tabular-nums">{formatMad(listShipping, locale)}</span></div>}
                {credit > 0 && <div className="mt-1 flex items-center justify-between text-sm font-semibold text-pistache"><span>{C.credit[locale]}</span><span className="tabular-nums" dir="ltr">−{formatMad(credit, locale)}</span></div>}
                <div className="mt-1 flex items-center justify-between text-xl font-bold"><span>{C.total[locale]}</span><span className="tabular-nums">{formatMad(total, locale)}</span></div>
                <button type="button" disabled={pending} onClick={pay} className={`${PAY} mt-3 w-full disabled:opacity-50`}>{total <= 0 && credit > 0 ? C.payCredit[locale] : C.pay[locale]}</button>
                <p className="mt-2.5 flex items-center justify-center gap-1.5 text-center text-xs text-ink-soft"><Icon name="truck" className="size-4 shrink-0 text-muted" />{C.shipInfo[locale]}</p>
              </>
            ) : (
              <div className="flex gap-2">
                <button type="button" disabled={pending} onClick={() => { setError(null); const i = steps.indexOf(step); setStep(i > 0 ? steps[i - 1]! : "cart"); if (i <= 0) setPaying(null); }} className="btn btn-secondary">{t.back}</button>
                {step === "delivery" && <button type="button" disabled={pending} onClick={saveDelivery} className="btn btn-primary flex-1 disabled:opacity-50">{t.payNext}</button>}
                {step === "bank" && <button type="button" disabled={pending || !reference || !chosen} title={chosen ? undefined : t.payHow} onClick={() => setStep("receipt")} className="btn btn-primary flex-1 disabled:opacity-50">{t.payNext}</button>}
                {step === "receipt" && <button type="button" disabled={!receipt || pending || !bankReady} onClick={send} className={`${PAY} flex-1 disabled:opacity-50`}>{pending ? t.payUploading : t.receiptSend}</button>}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
