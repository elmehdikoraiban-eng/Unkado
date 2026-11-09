
import { PhotoCarousel } from "@/components/PhotoCarousel";
import Link from "@/components/Link";
import { useRouter } from "@/lib/router";
import { useEffect, useState, useTransition } from "react";
import { batchAction, batchReceiptAction, cancelClaimAction, cancelContributionAction, claimAction, contributeAction, contributionReceiptAction, deleteDossierAction, receiptAction, removeItemAction, resetAccessAction, setDeliveryAction, setSharedAction } from "@/lib/actions";
import { AuthPanel } from "@/components/AccountForms";
import { Icon } from "@/components/Icon";
import { SocialIcon } from "@/components/SocialIcon";
import { Avatar, AvatarPicker } from "@/components/Avatar";
import { CATEGORIES } from "@mamanona/shared";
import { compressImage } from "@/lib/compress";
import { roleLabel } from "@mamanona/shared";
import { formatMad, type Locale } from "@mamanona/shared";
import { fill } from "@/lib/i18n/messages";
import { v2 } from "@/lib/i18n/v2";
import { POT_MIN, type DossierView as View, type PotContribution, type ViewItem } from "@mamanona/shared";
import { confetti, NEW_LIST_KEY } from "@/lib/confetti";

type Bank = { holder: string; name: string; rib: string };
type T = ReturnType<typeof v2>;
type Step = "detail" | "auth" | "pay" | "thanks";

const field = "mt-1 block w-full rounded-[var(--radius-control)] border border-line-strong bg-surface px-3 py-2.5 text-base font-normal";

/** Ordre d'affichage : d'abord ce qu'on peut offrir, puis réservé, payé, et ce qui n'est pas encore en stock. */
function rank(i: ViewItem): number {
  if (!i.claim) return i.available ? 0 : 3;
  return i.claim.status === "paid" ? 2 : 1;
}

function CopyButton({ value, t, className = "" }: { value: string; t: T; className?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className={`shrink-0 rounded-[var(--radius-control)] border border-line-strong bg-surface px-3 py-1.5 text-sm font-semibold ${className}`}
      onClick={async () => {
        try { await navigator.clipboard.writeText(value); setCopied(true); } catch { setCopied(false); }
      }}
    >
      {copied ? t.payCopied : t.payCopy}
    </button>
  );
}

function CopyRow({ label, value, t }: { label: string; value: string; t: T }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-line py-2.5 last:border-0">
      <div className="min-w-0">
        <p className="text-xs text-muted">{label}</p>
        <p className="break-words font-semibold" dir="ltr">{value}</p>
      </div>
      <CopyButton value={value} t={t} />
    </div>
  );
}

function Picture({ item, className }: { item: ViewItem; className: string }) {
  return item.imageUrl ? (
    <img src={item.imageUrl} alt="" loading="lazy" className={`${className} object-cover`} />
  ) : (
    <span aria-hidden="true" className={`${className} flex items-center justify-center text-5xl`}>{item.emoji}</span>
  );
}

export function DossierView({ locale, view, bank, signedIn, me, accessCode }: { locale: Locale; view: View; bank: Bank; signedIn: boolean; me?: { id: string; name: string; role: string; avatarUrl: string | null } | null; accessCode?: string | null }) {
  const t = v2(locale);
  const router = useRouter();
  const [pending, start] = useTransition();
  const [tab, setTab] = useState<"list" | "settings">("list");
  const [open, setOpen] = useState<{ id: string; step: Step } | null>(null);
  // Virement groupé : plusieurs articles réservés payés en une fois, avec une seule référence.
  const [batch, setBatch] = useState<{ step: "pay" | "thanks"; reference: string } | null>(null);
  const [batchTab, setBatchTab] = useState<"items" | "bank" | "receipt">("items");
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
  const [copied, setCopied] = useState(false);
  const [delivery, setDelivery] = useState({ city: view.delivery?.city ?? "", address: view.delivery?.address ?? "", phone: view.delivery?.phone ?? "" });
  const [deliverySaved, setDeliverySaved] = useState(false);
  const [shareUrl, setShareUrl] = useState("");
  const [password, setPassword] = useState(accessCode ?? null);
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
  // Confettis : liste qui vient d'être créée, ou cadeau payé depuis la dernière visite.
  useEffect(() => {
    let fresh = freshPaid.size > 0;
    try {
      if (sessionStorage.getItem(NEW_LIST_KEY) === view.code) { sessionStorage.removeItem(NEW_LIST_KEY); fresh = true; }
    } catch { /* stockage bloqué */ }
    if (fresh) confetti();
  }, [view.code, freshPaid]);

  useEffect(() => setShareUrl(`${window.location.origin}/${locale}/d/${view.code}`), [locale, view.code]);
  const modal = !!open || !!batch;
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
  const pct = view.progress.total ? Math.min(100, Math.round((view.progress.paid / view.progress.total) * 100)) : 0;
  const bankReady = !!(bank.rib && bank.holder);
  const canClaim = (view.shared || view.isOwner) && !pot;
  const topicList = CATEGORIES.filter((c) => view.topics.includes(c.id));
  const topicNames = topicList.map((c) => c.name[locale]).join(", ");
  const toPay = view.items.filter((i) => i.claim?.mine && i.claim.status !== "paid");
  // Articles à virer maintenant (le reçu n'est pas encore envoyé) : au-delà d'un, on propose un seul virement.
  const toTransfer = toPay.filter((i) => i.claim?.status === "reserved");
  const transferTotal = toTransfer.reduce((sum, i) => sum + (i.claim?.amount ?? 0), 0);
  const transferDeadline = toTransfer.map((i) => i.claim?.expiresAt).filter((d): d is string => !!d).sort()[0];
  const current = open ? view.items.find((i) => i.id === open.id) ?? null : null;
  const shareBody = `${fill(t.shareMessage, { name: view.babyName, topics: topicNames })} ${shareUrl}${password ? `\n${fill(t.sharePasswordLine, { password })}` : ""}`;
  const waLink = `https://wa.me/?text=${encodeURIComponent(shareBody)}`;

  const dateFmt = (iso: string) =>
    new Intl.DateTimeFormat(locale === "ar" ? "ar-MA" : locale === "en" ? "en-GB" : "fr-FR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
  const run = (fn: () => Promise<unknown>) => start(async () => { await fn(); router.refresh(); });

  function openItem(item: ViewItem) {
    setError(null);
    setNote("");
    // À payer : toujours la fenêtre en 3 étapes (Articles, Virement, Reçu), même pour un seul article.
    if (item.claim?.mine && item.claim.status === "reserved" && !item.claim.hasReceipt) return payAll();
    setOpen({ id: item.id, step: item.claim?.mine && item.claim.status !== "paid" ? "pay" : "detail" });
  }

  function reserve(item: ViewItem, justSignedIn = false) {
    setError(null);
    if (!signedIn && !authed && !justSignedIn) {
      setOpen({ id: item.id, step: "auth" });
      return;
    }
    start(async () => {
      const res = await claimAction({ code: view.code, itemId: item.id });
      if (res.ok) {
        // Pas de fenêtre ici : l'article est sélectionné, on paie avec « Payer » en bas.
        setOpen(null);
      } else {
        setOpen({ id: item.id, step: "detail" });
        setError(res.reason === "taken" ? t.taken : res.reason === "unavailable" ? t.unavailable : res.reason === "locked" ? t.lockedText : t.errorGeneric);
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
      <h2 className="display mt-4 text-3xl">{t.thanksTitle}</h2>
      <p className="mt-3 text-ink-soft">{isPot ? t.potThanks : t.thanksText}</p>
      {(!me?.avatarUrl || avatarSet) && (
        <div className="mt-6 rounded-[var(--radius-control)] bg-sand p-4 text-start">
          <p className="mb-3 text-sm text-ink-soft">{isPot ? t.potThanksAvatar : t.thanksAvatar}</p>
          <AvatarPicker name={me?.name ?? ""} url={me?.avatarUrl ?? null} role={me?.role} seed={me?.id} label={me?.avatarUrl ? t.avatarChange : t.avatarAdd} removeLabel={t.avatarRemove} onChange={() => { setAvatarSet(true); router.refresh(); }} />
        </div>
      )}
      <button type="button" onClick={onClose} className="btn btn-primary mt-6 w-full">{t.close}</button>
    </div>
  );

  const sorted = [...view.items].sort((a, b) => rank(a) - rank(b));
  const groups = topicList.length > 1
    ? topicList.map((c) => ({ id: c.id, title: c.name[locale], items: sorted.filter((i) => i.category === c.id) })).filter((g) => g.items.length)
    : [{ id: "all", title: "", items: sorted }];

  return (
    <div className="mx-auto max-w-5xl">
    <div className={`min-w-0 flex-1 px-4 pt-6 lg:px-8 lg:pt-2 ${toTransfer.length ? "pb-32" : view.isOwner && view.shared && tab === "list" ? "pb-32 sm:pb-16" : "pb-16"}`}>
      {/* ——— En-tête : titre discret, la liste reste au premier plan ——— */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-semibold tracking-tight">{fill(t.dossierTitle, { name: view.babyName.charAt(0).toLocaleUpperCase(locale) + view.babyName.slice(1) })}</h1>
          <ul className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
            {topicList.map((c) => (
              <li key={c.id} className="flex items-center gap-1">
                <img src={`/illus/${c.id}.webp`} alt="" width={20} height={20} className="size-5" />
                {c.name[locale]}
              </li>
            ))}
          </ul>
        </div>
        {view.isOwner && (
          <div role="tablist" className="inline-flex shrink-0 gap-1 rounded-[var(--radius-control)] bg-sand p-1">
            {(["list", "settings"] as const).map((id) => (
              <button key={id} type="button" role="tab" aria-selected={tab === id} aria-label={id === "list" ? t.tabList : t.tabSettings} title={id === "list" ? t.tabList : t.tabSettings} onClick={() => setTab(id)} className={`flex size-9 items-center justify-center rounded-[var(--radius-small)] transition ${tab === id ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink"}`}>
                <Icon name={id === "list" ? "list" : "settings"} className="size-5" />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3 rounded-xl border border-line bg-surface px-4 py-3">
        <div className="min-w-[10rem] flex-1">
          <p className="text-sm font-semibold">{pot ? fill(t.potProgress, { paid: formatMad(pot.paid, locale), total: formatMad(pot.total, locale) }) : fill(t.progress, { paid: view.progress.paid, total: view.progress.total })}</p>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-sm bg-sand" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
            <div className="anim-fill h-full rounded-sm bg-pistache" style={{ width: `${pct}%` }} />
          </div>
        </div>
        {view.shared && view.members.length > 0 && (
          <div className="flex -space-x-2 rtl:space-x-reverse" title={view.members.map((m) => `${m.name} · ${roleLabel(m.role)?.[locale] ?? ""}`).join(", ")}>
            {view.members.slice(0, 5).map((m, i) => <Avatar key={i} name={m.name} url={m.avatar} role={m.role} seed={m.id} className="size-8 text-[0.65rem]" star={m.id === view.owner.id} starLabel={t.ownerStar} />)}
            {view.members.length > 5 && <span className="flex size-8 items-center justify-center rounded-full border-2 border-surface bg-sand text-[0.65rem] font-bold text-ink-soft">+{view.members.length - 5}</span>}
          </div>
        )}
        {view.isOwner && view.shared && tab === "list" && (
          <div className="hidden items-center gap-3 border-s border-line ps-5 sm:flex">
            {password && <span className="text-sm text-muted" title={t.accessTitle}><Icon name="lock" /> <span className="font-semibold tracking-widest text-ink-soft" dir="ltr">{password}</span></span>}
            <a href={waLink} target="_blank" rel="noopener noreferrer" className="rounded-[var(--radius-control)] bg-whatsapp/15 px-4 py-2 text-sm font-bold text-whatsapp hover:bg-whatsapp/25"><SocialIcon name="whatsapp" className="me-1.5 size-[1.15rem] align-[-0.25em]" />{t.inviteShort}</a>
          </div>
        )}
      </div>

      {!view.isOwner && view.shared && view.status === "open" && (
        <p className="mt-3 text-sm text-ink-soft">{fill(pot ? t.potWelcome : t.inviteWelcome, { owner: view.owner.name, topics: topicNames, name: view.babyName })}</p>
      )}
      {view.status === "open" && view.progress.total > 0 && view.progress.paid >= view.progress.total && (
        <p className="mt-3 rounded-xl bg-brand-soft px-4 py-3 text-sm font-semibold text-brand"><Icon name="gift" className="me-1.5 size-4" />{t.allOffered}</p>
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
              <div className="mt-3 flex flex-wrap gap-2">
                <a href={waLink} target="_blank" rel="noopener noreferrer" className="rounded-[var(--radius-control)] bg-whatsapp/15 px-5 py-2.5 font-bold text-whatsapp hover:bg-whatsapp/25"><SocialIcon name="whatsapp" className="me-1.5 size-5 align-[-0.3em]" />{t.shareWhatsapp}</a>
                <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(shareBody); setCopied(true); } catch { setCopied(false); } }} className="rounded-[var(--radius-control)] border border-line-strong px-5 py-2.5 font-bold">
                  {copied ? t.shareCopied : password ? t.shareCopyBoth : t.shareCopy}
                </button>
              </div>
              {password && (
                <div className="mt-5 rounded-[var(--radius-control)] bg-sand p-4">
                  <p className="text-sm font-semibold"><Icon name="lock" className="me-1.5 text-muted" />{t.accessTitle}</p>
                  <p className="mt-1 text-3xl font-semibold tracking-[0.3em]" dir="ltr">{password}</p>
                  <p className="mt-1 text-sm text-ink-soft">{t.accessText}</p>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => start(async () => { const r = await resetAccessAction({ code: view.code }); if (r.ok) { setPassword(r.password); setCopied(false); } })}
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
          <form
            className="grid gap-3 border-t border-line pt-5"
            onSubmit={(e) => { e.preventDefault(); setDeliverySaved(false); run(async () => { const r = await setDeliveryAction({ code: view.code, ...delivery }); setDeliverySaved(r.ok); }); }}
          >
            <h2 className="text-lg font-semibold"><Icon name="box" className="me-1.5 text-muted" />{t.deliveryTitle}</h2>
            <label className="text-sm font-semibold">{t.deliveryCity}<input maxLength={60} value={delivery.city} onChange={(e) => setDelivery({ ...delivery, city: e.target.value })} className={field} /></label>
            <label className="text-sm font-semibold">{t.deliveryAddress}<textarea maxLength={300} rows={2} value={delivery.address} onChange={(e) => setDelivery({ ...delivery, address: e.target.value })} className={field} /></label>
            <label className="text-sm font-semibold">{t.deliveryPhone}<input type="tel" dir="ltr" maxLength={20} value={delivery.phone} onChange={(e) => setDelivery({ ...delivery, phone: e.target.value })} className={field} /></label>
            <div className="flex items-center gap-3">
              <button type="submit" disabled={pending} className="btn btn-primary">{t.deliverySave}</button>
              {deliverySaved && <span role="status" className="text-sm font-semibold text-brand">{t.deliverySaved}</span>}
            </div>
          </form>
          <DeleteZone locale={locale} code={view.code} locked={view.items.some((i) => !!i.claim && (i.claim.status === "paid" || i.claim.status === "review" || i.claim.hasReceipt)) || !!pot?.givers.some((g) => g.paid)} />
        </section>
      ) : (
        <>
          {pot && <PotPanel locale={locale} view={view} bank={bank} signedIn={signedIn || authed} onAuthed={() => setAuthed(true)} thanks={thanks} dateFmt={dateFmt} />}
          {/* ——— Grille de produits ——— */}
          {sorted.length === 0 && <p className="mt-10 text-center text-muted">{t.filterEmpty}</p>}
          {groups.map((g) => (
            <section key={g.id} className="mt-6">
              {g.title && <h2 className="mb-3 section-title">{g.title}</h2>}
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {g.items.map((item) => {
                  const cl = item.claim;
                  const soldOut = !cl && !item.available;
                  const bought = cl?.status === "paid";
                  return (
                    <li key={item.id} className={`flex flex-col overflow-hidden rounded-[var(--radius-card)] border ${bought ? "bg-sand/60 text-muted" : "bg-surface"} ${cl?.mine && cl.status === "reserved" ? "border-brand" : "border-line"}`}>
                      <button type="button" onClick={() => openItem(item)} className="group relative block text-start" aria-label={item.name[locale]}>
                        <span className={`block bg-sand ${soldOut && !pot ? "opacity-60" : ""} ${bought ? "opacity-50 grayscale" : ""}`}>
                          <Picture item={item} className="aspect-square w-full transition-transform duration-300 group-hover:scale-[1.03]" />
                        </span>
                        {cl && (
                          <span className={`absolute start-2 top-2 rounded-full px-2.5 py-1 text-xs font-bold ${cl.status === "paid" ? `bg-brand text-white ${freshPaid.has(item.id) ? "anim-stamp" : ""}` : cl.mine ? (cl.status === "review" ? "bg-brand-soft text-brand" : "bg-brand text-white") : "bg-sun-soft text-sun"}`}>
                            {cl.status === "paid" ? t.badgePaid : cl.mine ? (cl.status === "review" ? t.badgeReview : t.badgeMine) : t.badgeReserved}
                          </span>
                        )}
                        {bought && cl && (
                          <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-2 text-center">
                            <Avatar name={cl.mine ? me?.name ?? cl.byName : cl.byName} url={cl.byAvatar} role={cl.byRole} seed={cl.byId} star={cl.byId === view.owner.id} starLabel={t.ownerStar} className={`size-20 text-xl shadow-md sm:size-24 ${freshPaid.has(item.id) ? "anim-hop" : ""}`} />
                          </span>
                        )}
                        {soldOut && !pot && <span className="absolute start-2 top-2 whitespace-nowrap rounded-full bg-surface/90 px-2 py-1 text-[0.7rem] font-bold text-muted sm:px-2.5 sm:text-xs">⏳ {t.soon}</span>}
                      </button>
                      <div className="flex flex-1 flex-col p-3">
                        <button type="button" onClick={() => openItem(item)} className="text-start">
                          <h3 className="line-clamp-2 text-sm font-semibold leading-snug sm:text-base">{item.name[locale]}{item.qty > 1 ? ` × ${item.qty}` : ""}</h3>
                        </button>
                        {/* Option B : le prix sert à choisir ; une fois réservé, on montre la personne, jamais le montant. */}
                        <p className="mt-1 text-sm text-ink-soft">
                          {!cl ? <span className="font-semibold text-ink">{formatMad(item.qty * item.unitPrice, locale)}</span> : cl.status === "paid" ? fill(t.offeredBy, { name: cl.mine ? t.you : cl.byName }) : cl.mine ? "" : cl.byName}
                        </p>
                        {cl?.note && <p className="mt-1.5 rounded-[var(--radius-small)] bg-sand px-2.5 py-1.5 text-sm italic text-ink-soft" dir="auto"><span className="line-clamp-3">« {cl.note} »</span></p>}
                        <div className="mt-auto pt-3">
                          {!cl && item.available && canClaim && (
                            <button type="button" disabled={pending} onClick={() => reserve(item)} className="btn btn-primary w-full !px-3 !py-2 !text-sm">{t.give}</button>
                          )}
                          {cl?.mine && cl.status === "reserved" && (
                            /* Réservé : on paie avec « Payer » en bas ; sur la carte, seulement l'annulation tant que le reçu n'est pas envoyé. */
                            !cl.hasReceipt && (
                              <button type="button" disabled={pending} onClick={() => run(() => cancelClaimAction({ code: view.code, itemId: item.id }))} className="w-full rounded-[var(--radius-control)] border border-line bg-surface px-3 py-2 text-sm font-bold text-ink-soft hover:bg-sand disabled:opacity-60">{t.cancel}</button>
                            )
                          )}
                          {/* Reçu envoyé : plus rien à payer, Mamanona vérifie le virement. */}
                          {cl?.mine && cl.status === "review" && (
                            <button type="button" onClick={() => openItem(item)} className="w-full rounded-[var(--radius-control)] bg-brand-soft px-3 py-2 text-sm font-bold text-brand">⏳ {t.badgeReview}</button>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}

          {!view.isOwner && (
            <div className="mt-12 rounded-[var(--radius-card)] bg-sand p-6 text-center">
              <Link href={`/${locale}/quiz`} className="btn btn-primary">{t.makeMine}</Link>
            </div>
          )}
        </>
      )}

      {/* ——— Barre collée en bas ——— */}
      {!modal && (toTransfer.length > 0 ? (
        <div className="fixed bottom-0 end-0 start-0 z-30 lg:start-[var(--side-w,0px)] border-t border-line bg-surface/95 px-4 py-3 backdrop-blur">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
            <p className="text-sm font-semibold">{fill(toTransfer.length > 1 ? t.toPayMany : t.toPay, { n: toTransfer.length })}</p>
            <button type="button" disabled={pending} onClick={() => (toTransfer.length > 1 ? payAll() : openItem(toTransfer[0]))} className="rounded-[var(--radius-control)] bg-brand px-6 py-2.5 font-bold text-white hover:bg-brand-strong disabled:opacity-60">{pending ? "…" : toTransfer.length > 1 ? `${t.toPayGo} ${formatMad(transferTotal, locale)}` : t.toPayGo}</button>
          </div>
        </div>
      ) : view.isOwner && view.shared && tab === "list" ? (
        <div className="fixed bottom-0 end-0 start-0 z-30 lg:start-[var(--side-w,0px)] border-t border-line bg-surface/95 px-4 py-3 backdrop-blur sm:hidden">
          <div className="mx-auto max-w-5xl">
            <a href={waLink} target="_blank" rel="noopener noreferrer" className="block w-full rounded-[var(--radius-control)] bg-whatsapp/15 px-6 py-3.5 text-center font-bold text-whatsapp hover:bg-whatsapp/25"><SocialIcon name="whatsapp" className="me-1.5 size-5 align-[-0.3em]" />{t.inviteFamily}</a>
            {password && <p className="mt-1.5 text-center text-xs text-muted"><Icon name="lock" /> {t.accessTitle} : <span className="font-semibold tracking-widest text-ink-soft" dir="ltr">{password}</span></p>}
          </div>
        </div>
      ) : null)}

      {/* ——— Fenêtre produit / paiement ——— */}
      {open && current && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4" onClick={() => setOpen(null)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label={current.name[locale]}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] w-full overflow-y-auto rounded-t-[var(--radius-card)] bg-surface sm:max-w-lg sm:rounded-[var(--radius-card)]"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-surface px-5 py-3">
              {open.step === "detail" ? (
                <span className="text-sm font-semibold text-muted">{CATEGORIES.find((c) => c.id === current.category)?.name[locale]}</span>
              ) : (
                <ol className="flex items-center gap-2 text-xs font-semibold">
                  {([["auth", t.stepAccount], ["detail", t.stepReserve], ["pay", t.stepPay]] as const)
                    .filter(([k]) => k !== "auth" || !signedIn)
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
                    {!current.claim && <p className="shrink-0 text-xl font-semibold">{formatMad(current.qty * current.unitPrice, locale)}</p>}
                  </div>
                  {current.why[locale] && <p className="mt-2 text-ink-soft">{current.why[locale]}</p>}

                  {current.claim ? (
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
                      <>
                        <p className="mt-5 text-sm text-muted">{t.reserveNote}</p>
                        <button type="button" disabled={pending} onClick={() => reserve(current)} className="btn btn-primary mt-3 w-full disabled:opacity-50">
                          {pending ? "…" : fill(t.giveFor, { price: formatMad(current.qty * current.unitPrice, locale) })}
                        </button>
                      </>
                    )
                  ) : pot ? null : (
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
                      <div className="mt-4 rounded-[var(--radius-control)] border border-line px-4">
                        <CopyRow label={t.payAmount} value={formatMad(current.claim.amount ?? 0, locale)} t={t} />
                        <CopyRow label={t.payHolder} value={bank.holder} t={t} />
                        {bank.name && <CopyRow label={t.payBank} value={bank.name} t={t} />}
                        <CopyRow label={t.payRib} value={bank.rib} t={t} />
                        <CopyRow label={t.payRef} value={current.claim.reference ?? ""} t={t} />
                      </div>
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
      )}

      {/* ——— Fenêtre « un seul virement » pour plusieurs articles ——— */}
      {batch && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4" onClick={closeBatch}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t.payAllTitle}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] w-full overflow-y-auto rounded-t-[var(--radius-card)] bg-surface sm:max-w-lg sm:rounded-[var(--radius-card)]"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-surface px-5 py-3">
              <span className="text-sm font-semibold">{toTransfer.length > 1 ? t.payAllTitle : t.payTitle}</span>
              <button type="button" onClick={closeBatch} aria-label={t.close} className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sand text-lg">×</button>
            </div>
            {batch.step === "thanks" ? thanks(closeBatch) : (
              <div className="p-5">
                {/* Total toujours visible en haut, puis le détail rangé en trois onglets. */}
                <div className="flex items-center justify-between gap-3 rounded-[var(--radius-control)] bg-brand-soft px-4 py-3">
                  <div>
                    <p className="text-xs font-semibold text-brand">{toTransfer.length > 1 ? fill(t.payAllCount, { n: toTransfer.length }) : t.payOneCount}</p>
                    <p className="text-2xl font-bold tabular-nums">{formatMad(transferTotal, locale)}</p>
                  </div>
                  {bankReady && <CopyButton value={formatMad(transferTotal, locale)} t={t} />}
                </div>
                <div role="tablist" className="mt-4 grid grid-cols-3 gap-1 rounded-[var(--radius-control)] bg-sand p-1">
                  {(["items", "bank", "receipt"] as const).map((id, n) => (
                    <button key={id} type="button" role="tab" aria-selected={batchTab === id} onClick={() => setBatchTab(id)} className={`flex items-center justify-center gap-1.5 rounded-[var(--radius-small)] px-2 py-2 text-sm font-semibold transition ${batchTab === id ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink"}`}>
                      <span className={`flex size-5 items-center justify-center rounded-full text-xs ${batchTab === id ? "bg-brand text-white" : "bg-surface text-muted"}`}>{n + 1}</span>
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
                  <div className="mt-3 rounded-[var(--radius-control)] border border-line px-4">
                    <CopyRow label={t.payHolder} value={bank.holder} t={t} />
                    {bank.name && <CopyRow label={t.payBank} value={bank.name} t={t} />}
                    <CopyRow label={t.payRib} value={bank.rib} t={t} />
                    <CopyRow label={toTransfer.length > 1 ? t.payAllRef : t.payRef} value={batch.reference} t={t} />
                  </div>
                  {transferDeadline && <p className="mt-3 text-sm text-ink-soft">⏰ {fill(t.payDeadline, { date: dateFmt(transferDeadline) })}</p>}
                  <button type="button" onClick={() => setBatchTab("receipt")} className="btn btn-primary mt-4 w-full">{t.payNext}</button>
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
                      className="mt-1.5 flex cursor-pointer flex-col items-center gap-1.5 rounded-[var(--radius-control)] border-2 border-dashed border-line bg-sand/50 px-4 py-6 text-center transition hover:border-brand hover:bg-brand-soft"
                    >
                      <span className="flex size-11 items-center justify-center rounded-full bg-brand-soft text-brand"><Icon name="clip" /></span>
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
      )}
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
  const canGive = (view.shared || view.isOwner) && view.status === "open" && pot.open >= Math.min(POT_MIN, pot.open) && pot.open > 0;
  const mad = (n: number) => formatMad(n, locale);
  // Proposés en un clic : quelques montants ronds qui tiennent dans ce qui reste, et « tout le reste ».
  const quick = [100, 200, 500, 1000].filter((n) => n < pot.open);
  const value = Number.parseInt(amount, 10) || 0;
  const min = Math.min(POT_MIN, pot.open);
  // Participation qu'on vient de créer : gardée ici, car recharger la page fermerait la fenêtre.
  const [fresh, setFresh] = useState<PotContribution | null>(null);
  const current: PotContribution | undefined = step?.kind === "pay" ? (pot.mine.find((c) => c.id === step.id) ?? (fresh?.id === step.id ? fresh : undefined)) : undefined;
  const close = () => { if (step?.kind === "thanks" || fresh) router.refresh(); setFresh(null); setStep(null); };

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
          <h2 className="text-lg font-semibold"><Icon name="gift" className="me-1.5 text-muted" />{t.potTitle}</h2>
          <p className="mt-1 text-sm text-ink-soft">{t.potText}</p>
          {pot.open > 0 && <p className="mt-2 text-sm font-semibold">{fill(t.potOpen, { open: mad(pot.open) })}</p>}
        </div>
        {canGive && (
          <button type="button" onClick={open} className="btn btn-primary shrink-0">{t.potGive}</button>
        )}
      </div>

      {pot.mine.length > 0 && (
        <ul className="mt-4 grid gap-2">
          {pot.mine.map((c) => (
            <li key={c.id} className={`flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-control)] px-4 py-3 text-sm font-semibold ${c.status === "paid" ? "bg-brand-soft text-brand" : c.status === "review" ? "bg-brand-soft text-brand" : "border border-brand"}`}>
              <span>{fill(c.status === "paid" ? t.potPaid : c.status === "review" ? t.potReview : t.potToPay, { amount: mad(c.amount) })}</span>
              {c.status === "reserved" && (
                <button type="button" onClick={() => { setError(null); setNote(""); setStep({ kind: "pay", id: c.id }); }} className="rounded-[var(--radius-control)] bg-brand px-4 py-2 font-bold text-white hover:bg-brand-strong">{t.toPayGo}</button>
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

      {step && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4" onClick={close}>
          <div role="dialog" aria-modal="true" aria-label={t.potTitle} onClick={(e) => e.stopPropagation()} className="max-h-[92vh] w-full overflow-y-auto rounded-t-[var(--radius-card)] bg-surface sm:max-w-lg sm:rounded-[var(--radius-card)]">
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
                    <button key={n} type="button" onClick={() => setAmount(String(n))} className={`rounded-[var(--radius-control)] border px-4 py-2 text-sm font-semibold tabular-nums ${value === n ? "border-brand bg-brand-soft text-brand" : "border-line-strong"}`}>{mad(n)}</button>
                  ))}
                  <button type="button" onClick={() => setAmount(String(pot.open))} className={`rounded-[var(--radius-control)] border px-4 py-2 text-sm font-semibold ${value === pot.open ? "border-brand bg-brand-soft text-brand" : "border-line-strong"}`}>{t.potRest} · {mad(pot.open)}</button>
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
                <div className="flex items-center justify-between gap-3 rounded-[var(--radius-control)] bg-brand-soft px-4 py-3">
                  <div>
                    <p className="text-xs font-semibold text-brand">{t.potMine}</p>
                    <p className="text-2xl font-bold tabular-nums">{mad(current.amount)}</p>
                  </div>
                  {bankReady && <CopyButton value={mad(current.amount)} t={t} />}
                </div>
                {current.status === "review" ? (
                  <p className="mt-5 rounded-[var(--radius-control)] bg-brand-soft px-4 py-3 font-semibold text-brand">{t.payReview}</p>
                ) : (
                  <>
                    {current.adminNote && <p className="mt-4 text-sm font-semibold text-danger">{fill(t.payRejected, { note: current.adminNote })}</p>}
                    {bankReady ? (
                      <div className="mt-4 rounded-[var(--radius-control)] border border-line px-4">
                        <CopyRow label={t.payHolder} value={bank.holder} t={t} />
                        {bank.name && <CopyRow label={t.payBank} value={bank.name} t={t} />}
                        <CopyRow label={t.payRib} value={bank.rib} t={t} />
                        <CopyRow label={t.payRef} value={current.reference} t={t} />
                      </div>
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
      )}
    </section>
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
              className="rounded-[var(--radius-control)] bg-danger px-5 py-2.5 text-sm font-bold text-white hover:opacity-90 disabled:opacity-50"
            >
              {t.deleteConfirm}
            </button>
            <button type="button" onClick={() => setAsk(false)} className="rounded-[var(--radius-control)] border border-line-strong px-5 py-2.5 text-sm font-bold">{t.deleteCancel}</button>
          </div>
        </div>
      )}
    </div>
  );
}
