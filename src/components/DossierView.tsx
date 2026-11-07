"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { cancelClaimAction, claimAction, deleteDossierAction, receiptAction, removeItemAction, resetAccessAction, setDeliveryAction, setSharedAction } from "@/app/dossier-actions";
import { AuthPanel } from "@/components/AccountForms";
import { Avatar, AvatarPicker } from "@/components/Avatar";
import { CATEGORIES } from "@/lib/catalog";
import { compressImage } from "@/lib/compress";
import { roleLabel } from "@/lib/dossier";
import { formatMad, type Locale } from "@/lib/i18n/locales";
import { fill } from "@/lib/i18n/messages";
import { v2 } from "@/lib/i18n/v2";
import type { DossierSummary, DossierView as View, ViewItem } from "@/lib/server/dossiers";

type Bank = { holder: string; name: string; rib: string };
type T = ReturnType<typeof v2>;
type Step = "detail" | "auth" | "pay" | "thanks";

const field = "mt-1 block w-full rounded-[var(--radius-control)] border border-line-strong bg-surface px-3 py-2.5 text-base font-normal";

/** Ordre d'affichage : d'abord ce qu'on peut offrir, puis réservé, payé, et ce qui n'est pas encore en stock. */
function rank(i: ViewItem): number {
  if (!i.claim) return i.available ? 0 : 3;
  return i.claim.status === "paid" ? 2 : 1;
}

function CopyRow({ label, value, t }: { label: string; value: string; t: T }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex items-center justify-between gap-3 border-b border-line py-2.5 last:border-0">
      <div className="min-w-0">
        <p className="text-xs text-muted">{label}</p>
        <p className="break-words font-semibold" dir="ltr">{value}</p>
      </div>
      <button
        type="button"
        className="shrink-0 rounded-full border border-line-strong px-3 py-1.5 text-sm font-semibold"
        onClick={async () => {
          try { await navigator.clipboard.writeText(value); setCopied(true); } catch { setCopied(false); }
        }}
      >
        {copied ? t.payCopied : t.payCopy}
      </button>
    </div>
  );
}

function Picture({ item, className }: { item: ViewItem; className: string }) {
  return item.imageUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={item.imageUrl} alt="" loading="lazy" className={`${className} object-cover`} />
  ) : (
    <span aria-hidden="true" className={`${className} flex items-center justify-center text-5xl`}>{item.emoji}</span>
  );
}

export function DossierView({ locale, view, bank, signedIn, me, accessCode, mine = [] }: { locale: Locale; view: View; bank: Bank; signedIn: boolean; me?: { id: string; name: string; role: string; avatarUrl: string | null } | null; accessCode?: string | null; mine?: DossierSummary[] }) {
  const t = v2(locale);
  const router = useRouter();
  const [pending, start] = useTransition();
  const [tab, setTab] = useState<"list" | "settings">("list");
  const [open, setOpen] = useState<{ id: string; step: Step } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [authed, setAuthed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [delivery, setDelivery] = useState({ city: view.delivery?.city ?? "", address: view.delivery?.address ?? "", phone: view.delivery?.phone ?? "" });
  const [deliverySaved, setDeliverySaved] = useState(false);
  const [shareUrl, setShareUrl] = useState("");
  const [password, setPassword] = useState(accessCode ?? null);
  const [avatarSet, setAvatarSet] = useState(false);

  useEffect(() => setShareUrl(`${window.location.origin}/${locale}/d/${view.code}`), [locale, view.code]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  const pct = view.progress.total ? Math.round((view.progress.paid / view.progress.total) * 100) : 0;
  const bankReady = !!(bank.rib && bank.holder);
  const canClaim = view.shared || view.isOwner;
  const topicList = CATEGORIES.filter((c) => view.topics.includes(c.id));
  const topicNames = topicList.map((c) => c.name[locale]).join(", ");
  const toPay = view.items.filter((i) => i.claim?.mine && i.claim.status !== "paid");
  const current = open ? view.items.find((i) => i.id === open.id) ?? null : null;
  const shareBody = `${fill(t.shareMessage, { name: view.babyName, topics: topicNames })} ${shareUrl}${password ? `\n${fill(t.sharePasswordLine, { password })}` : ""}`;
  const waLink = `https://wa.me/?text=${encodeURIComponent(shareBody)}`;

  const dateFmt = (iso: string) =>
    new Intl.DateTimeFormat(locale === "ar" ? "ar-MA" : locale === "en" ? "en-GB" : "fr-FR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
  const run = (fn: () => Promise<unknown>) => start(async () => { await fn(); router.refresh(); });

  function openItem(item: ViewItem) {
    setError(null);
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
      if (res.ok) setOpen({ id: item.id, step: "pay" });
      else {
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
        const res = await receiptAction({ code: view.code, itemId: item.id, receipt });
        if (res.ok) setOpen({ id: item.id, step: "thanks" });
        else setError(t.errorGeneric);
      } catch {
        setError(t.payBadFile);
      }
      router.refresh();
    });
  }

  const sorted = [...view.items].sort((a, b) => rank(a) - rank(b));
  const groups = topicList.length > 1
    ? topicList.map((c) => ({ id: c.id, title: c.name[locale], items: sorted.filter((i) => i.category === c.id) })).filter((g) => g.items.length)
    : [{ id: "all", title: "", items: sorted }];

  return (
    <div className={`mx-auto ${mine.length ? "max-w-6xl lg:flex lg:gap-10 lg:px-8" : "max-w-5xl"}`}>
      {mine.length > 0 && <DossierSidebar locale={locale} current={view.code} list={mine} />}
    <div className={`min-w-0 flex-1 px-4 pt-6 ${mine.length ? "lg:px-0" : ""} ${toPay.length ? "pb-32" : view.isOwner && view.shared && tab === "list" ? "pb-32 sm:pb-16" : "pb-16"}`}>
      {/* ——— En-tête : titre discret, la liste reste au premier plan ——— */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-semibold tracking-tight">{fill(t.dossierTitle, { name: view.babyName.charAt(0).toLocaleUpperCase(locale) + view.babyName.slice(1) })}</h1>
          <ul className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
            {topicList.map((c) => (
              <li key={c.id} className="flex items-center gap-1">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/illus/${c.id}.webp`} alt="" width={20} height={20} className="size-5" />
                {c.name[locale]}
              </li>
            ))}
          </ul>
        </div>
        {view.isOwner && (
          <div role="tablist" className="inline-flex shrink-0 gap-1 rounded-full bg-sand p-1">
            {(["list", "settings"] as const).map((id) => (
              <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${tab === id ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink"}`}>
                {id === "list" ? t.tabList : t.tabSettings}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3 rounded-[var(--radius-card)] bg-surface px-4 py-3">
        <div className="min-w-[10rem] flex-1">
          <p className="text-sm font-semibold">{fill(t.progress, { paid: view.progress.paid, total: view.progress.total })}</p>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-sand" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full rounded-full bg-pistache transition-all" style={{ width: `${pct}%` }} />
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
            {password && <span className="text-sm text-muted" title={t.accessTitle}>🔐 <span className="font-semibold tracking-widest text-ink-soft" dir="ltr">{password}</span></span>}
            <a href={waLink} target="_blank" rel="noopener noreferrer" className="rounded-full bg-[#1f8f4e] px-4 py-2 text-sm font-bold text-white hover:opacity-90">💬 {t.inviteShort}</a>
          </div>
        )}
      </div>

      {!view.isOwner && view.shared && view.status === "open" && (
        <p className="mt-3 text-sm text-ink-soft">👋 {fill(t.inviteWelcome, { owner: view.owner.name, topics: topicNames, name: view.babyName })}</p>
      )}
      {view.status === "open" && view.progress.total > 0 && view.progress.paid === view.progress.total && (
        <p className="mt-3 rounded-[var(--radius-card)] bg-brand-soft px-4 py-3 text-sm font-semibold text-brand">🎉 {t.allOffered}</p>
      )}
      {view.status !== "open" && (
        <p className="mt-3 rounded-[var(--radius-card)] bg-brand-soft px-4 py-3 text-sm font-semibold text-brand">
          📦 {view.status === "preparing" ? t.statusPreparing : view.status === "shipped" ? t.statusShipped : t.statusDelivered}
        </p>
      )}


      {tab === "settings" && view.isOwner ? (
        <section className="mt-6 grid gap-6 rounded-[var(--radius-card)] bg-surface p-5 sm:max-w-xl">
          {view.shared ? (
            <div>
              <h2 className="text-lg font-semibold">💬 {t.shareTitle}</h2>
              <p className="mt-1 text-sm text-ink-soft">{t.shareText}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <a href={waLink} target="_blank" rel="noopener noreferrer" className="rounded-full bg-[#1f8f4e] px-5 py-2.5 font-bold text-white hover:opacity-90">{t.shareWhatsapp}</a>
                <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(shareBody); setCopied(true); } catch { setCopied(false); } }} className="rounded-full border border-line-strong px-5 py-2.5 font-bold">
                  {copied ? t.shareCopied : password ? t.shareCopyBoth : t.shareCopy}
                </button>
              </div>
              {password && (
                <div className="mt-5 rounded-[var(--radius-control)] bg-sand p-4">
                  <p className="text-sm font-semibold">🔐 {t.accessTitle}</p>
                  <p className="mt-1 text-3xl font-semibold tracking-[0.3em]" dir="ltr">{password}</p>
                  <p className="mt-1 text-sm text-ink-soft">{t.accessText}</p>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => start(async () => { const r = await resetAccessAction({ code: view.code }); if (r.ok) { setPassword(r.password); setCopied(false); } })}
                    className="mt-3 text-sm font-semibold text-ink-soft underline-offset-4 hover:underline"
                  >
                    🔄 {t.accessReset}
                  </button>
                  <p className="text-xs text-muted">{t.accessResetNote}</p>
                </div>
              )}
              <button type="button" disabled={pending} onClick={() => run(() => setSharedAction({ code: view.code, shared: false }))} className="mt-4 text-sm font-semibold text-ink-soft underline-offset-4 hover:underline">
                🔒 {t.makePrivate}
              </button>
            </div>
          ) : (
            <div>
              <p className="text-ink-soft">🔒 {t.privateNote}</p>
              <button type="button" disabled={pending} onClick={() => run(() => setSharedAction({ code: view.code, shared: true }))} className="btn-pill btn-sage mt-3 !text-white">{t.makeShared}</button>
            </div>
          )}
          <form
            className="grid gap-3 border-t border-line pt-5"
            onSubmit={(e) => { e.preventDefault(); setDeliverySaved(false); run(async () => { const r = await setDeliveryAction({ code: view.code, ...delivery }); setDeliverySaved(r.ok); }); }}
          >
            <h2 className="text-lg font-semibold">📦 {t.deliveryTitle}</h2>
            <label className="text-sm font-semibold">{t.deliveryCity}<input maxLength={60} value={delivery.city} onChange={(e) => setDelivery({ ...delivery, city: e.target.value })} className={field} /></label>
            <label className="text-sm font-semibold">{t.deliveryAddress}<textarea maxLength={300} rows={2} value={delivery.address} onChange={(e) => setDelivery({ ...delivery, address: e.target.value })} className={field} /></label>
            <label className="text-sm font-semibold">{t.deliveryPhone}<input type="tel" dir="ltr" maxLength={20} value={delivery.phone} onChange={(e) => setDelivery({ ...delivery, phone: e.target.value })} className={field} /></label>
            <div className="flex items-center gap-3">
              <button type="submit" disabled={pending} className="btn-pill btn-sage !text-white">{t.deliverySave}</button>
              {deliverySaved && <span role="status" className="text-sm font-semibold text-brand">{t.deliverySaved}</span>}
            </div>
          </form>
          <DeleteZone locale={locale} code={view.code} locked={view.items.some((i) => !!i.claim && (i.claim.status === "paid" || i.claim.status === "review" || i.claim.hasReceipt))} />
        </section>
      ) : (
        <>
          {/* ——— Grille de produits ——— */}
          {sorted.length === 0 && <p className="mt-10 text-center text-muted">{t.filterEmpty}</p>}
          {groups.map((g) => (
            <section key={g.id} className="mt-6">
              {g.title && <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-muted">{g.title}</h2>}
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {g.items.map((item) => {
                  const cl = item.claim;
                  const soldOut = !cl && !item.available;
                  const bought = cl?.status === "paid";
                  return (
                    <li key={item.id} className={`flex flex-col overflow-hidden rounded-[var(--radius-card)] border ${bought ? "bg-sand/60 text-muted" : "bg-surface"} ${cl?.mine && cl.status !== "paid" ? "border-blush" : "border-line"}`}>
                      <button type="button" onClick={() => openItem(item)} className="group relative block text-start" aria-label={item.name[locale]}>
                        <span className={`block bg-sand ${soldOut ? "opacity-60" : ""} ${bought ? "opacity-50 grayscale" : ""}`}>
                          <Picture item={item} className="aspect-square w-full transition-transform duration-300 group-hover:scale-[1.03]" />
                        </span>
                        {cl && (
                          <span className={`absolute start-2 top-2 rounded-full px-2.5 py-1 text-xs font-bold ${cl.status === "paid" ? "bg-brand text-white" : cl.mine ? "bg-blush text-ink" : "bg-sun-soft text-sun"}`}>
                            {cl.status === "paid" ? t.badgePaid : cl.mine ? t.badgeMine : t.badgeReserved}
                          </span>
                        )}
                        {bought && cl && (
                          <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-2 text-center">
                            <Avatar name={cl.mine ? me?.name ?? cl.byName : cl.byName} url={cl.byAvatar} role={cl.byRole} seed={cl.byId} star={cl.byId === view.owner.id} starLabel={t.ownerStar} className="size-20 text-xl shadow-md sm:size-24" />
                          </span>
                        )}
                        {soldOut && <span className="absolute start-2 top-2 rounded-full bg-surface/90 px-2.5 py-1 text-xs font-bold text-muted">⏳ {t.soon}</span>}
                      </button>
                      <div className="flex flex-1 flex-col p-3">
                        <button type="button" onClick={() => openItem(item)} className="text-start">
                          <h3 className="line-clamp-2 text-sm font-semibold leading-snug sm:text-base">{item.name[locale]}{item.qty > 1 ? ` × ${item.qty}` : ""}</h3>
                        </button>
                        {/* Option B : le prix sert à choisir ; une fois réservé, on montre la personne, jamais le montant. */}
                        <p className="mt-1 text-sm text-ink-soft">
                          {!cl ? <span className="font-semibold text-ink">{formatMad(item.qty * item.unitPrice, locale)}</span> : cl.status === "paid" ? fill(t.offeredBy, { name: cl.mine ? t.you : cl.byName }) : cl.mine ? "" : cl.byName}
                        </p>
                        <div className="mt-auto pt-3">
                          {!cl && item.available && canClaim && (
                            <button type="button" disabled={pending} onClick={() => reserve(item)} className="btn-pill btn-sage w-full !px-3 !py-2 !text-sm !text-white">{t.give}</button>
                          )}
                          {cl?.mine && cl.status !== "paid" && (
                            <button type="button" onClick={() => openItem(item)} className="w-full rounded-full bg-blush px-3 py-2 text-sm font-bold text-ink">{t.toPayGo}</button>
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
              <Link href={`/${locale}/quiz`} className="btn-pill btn-sage !text-white">{t.makeMine}</Link>
            </div>
          )}
        </>
      )}

      {/* ——— Barre collée en bas ——— */}
      {!open && (toPay.length > 0 ? (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 px-4 py-3 backdrop-blur">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
            <p className="text-sm font-semibold">{fill(toPay.length > 1 ? t.toPayMany : t.toPay, { n: toPay.length })}</p>
            <button type="button" onClick={() => openItem(toPay[0])} className="rounded-full bg-blush px-6 py-2.5 font-bold text-ink">{t.toPayGo}</button>
          </div>
        </div>
      ) : view.isOwner && view.shared && tab === "list" ? (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 px-4 py-3 backdrop-blur sm:hidden">
          <div className="mx-auto max-w-5xl">
            <a href={waLink} target="_blank" rel="noopener noreferrer" className="block w-full rounded-full bg-[#1f8f4e] px-6 py-3.5 text-center font-bold text-white hover:opacity-90">💬 {t.inviteFamily}</a>
            {password && <p className="mt-1.5 text-center text-xs text-muted">🔐 {t.accessTitle} : <span className="font-semibold tracking-widest text-ink-soft" dir="ltr">{password}</span></p>}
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
            className="max-h-[92vh] w-full overflow-y-auto rounded-t-[28px] bg-surface sm:max-w-lg sm:rounded-[28px]"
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
                <div className="bg-sand"><Picture item={current} className="aspect-square max-h-[45vh] w-full !object-contain" /></div>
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
                  ) : current.available ? (
                    canClaim && (
                      <>
                        <p className="mt-5 text-sm text-muted">{t.reserveNote}</p>
                        <button type="button" disabled={pending} onClick={() => reserve(current)} className="btn-pill btn-sage mt-3 w-full !text-white disabled:opacity-50">
                          {pending ? "…" : fill(t.giveFor, { price: formatMad(current.qty * current.unitPrice, locale) })}
                        </button>
                      </>
                    )
                  ) : (
                    <p className="mt-5 rounded-[var(--radius-control)] bg-sand px-4 py-3 text-sm"><span className="font-semibold">⏳ {t.soon}</span> · {t.soonHint}</p>
                  )}
                  {error && <p role="alert" className="mt-3 text-sm font-semibold text-[#a63d2f]">{error}</p>}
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
                    {current.claim.adminNote && <p className="mt-4 text-sm font-semibold text-[#a63d2f]">{fill(t.payRejected, { note: current.claim.adminNote })}</p>}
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
                      <label className="btn-pill btn-sage mt-5 w-full cursor-pointer !text-white">
                        📎 {pending ? t.payUploading : t.payUpload}
                        <input type="file" accept="image/*" className="sr-only" disabled={pending} onChange={(e) => upload(current, e.target.files?.[0])} />
                      </label>
                    )}
                  </>
                )}
                {error && <p role="alert" className="mt-3 text-sm font-semibold text-[#a63d2f]">{error}</p>}
                <button type="button" disabled={pending} onClick={() => { run(() => cancelClaimAction({ code: view.code, itemId: current.id })); setOpen(null); }} className="mt-5 block text-sm font-semibold text-ink-soft underline-offset-4 hover:underline">
                  {t.payCancel}
                </button>
              </div>
            )}

            {open.step === "thanks" && (
              <div className="p-8 text-center">
                <p className="text-5xl" aria-hidden="true">🎁</p>
                <h2 className="display mt-4 text-3xl">{t.thanksTitle}</h2>
                <p className="mt-3 text-ink-soft">{t.thanksText}</p>
                {(!me?.avatarUrl || avatarSet) && (
                  <div className="mt-6 rounded-[var(--radius-control)] bg-sand p-4 text-start">
                    <p className="mb-3 text-sm text-ink-soft">{t.thanksAvatar}</p>
                    <AvatarPicker name={me?.name ?? ""} url={me?.avatarUrl ?? null} role={me?.role} seed={me?.id} label={me?.avatarUrl ? t.avatarChange : t.avatarAdd} removeLabel={t.avatarRemove} onChange={() => { setAvatarSet(true); router.refresh(); }} />
                  </div>
                )}
                <button type="button" onClick={() => setOpen(null)} className="btn-pill btn-sage mt-6 w-full !text-white">{t.close}</button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
    </div>
  );
}

/** Liste des dossiers de la personne : colonne à gauche sur grand écran, bande déroulante en haut sur mobile. */
function DossierSidebar({ locale, current, list }: { locale: Locale; current: string; list: DossierSummary[] }) {
  const t = v2(locale);
  const cap = (n: string) => n.charAt(0).toLocaleUpperCase(locale) + n.slice(1);
  const day = (iso: string) => new Date(iso).toLocaleDateString(locale === "ar" ? "ar-MA" : locale === "en" ? "en-GB" : "fr-FR", { day: "numeric", month: "short" });
  return (
    <>
      <nav aria-label={t.sideTitle} className="sticky top-28 hidden max-h-[calc(100vh-8rem)] w-60 shrink-0 self-start overflow-y-auto pt-6 [scrollbar-width:none] lg:block [&::-webkit-scrollbar]:hidden">
        <div className="flex items-center justify-between px-3">
          <p className="text-xs font-bold uppercase tracking-wider text-muted">{t.sideTitle}</p>
          <Link href={`/${locale}/quiz`} title={t.sideNew} aria-label={t.sideNew} className="flex size-7 items-center justify-center rounded-full text-ink-soft hover:bg-surface hover:text-ink">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" className="size-4"><path d="M12 5v14M5 12h14" /></svg>
          </Link>
        </div>
        <ul className="mt-2 grid gap-1">
          {list.map((d) => {
            const on = d.code === current;
            const first = CATEGORIES.find((c) => d.topics.includes(c.id));
            const names = d.topics.map((id) => CATEGORIES.find((c) => c.id === id)?.name[locale]).filter(Boolean).join(", ");
            const pct = d.total ? Math.round((d.paid / d.total) * 100) : 0;
            return (
              <li key={d.code}>
                <Link href={`/${locale}/d/${d.code}`} aria-current={on ? "page" : undefined} className={`flex items-center gap-3 rounded-2xl p-2.5 transition ${on ? "bg-surface shadow-sm" : "hover:bg-surface/60"}`}>
                  <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${on ? "bg-sand" : "bg-surface/70"}`}>
                    {first ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={`/illus/${first.id}.webp`} alt="" width={32} height={32} className="size-8" />
                    ) : <span aria-hidden="true">🍼</span>}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className={`truncate text-[0.95rem] ${on ? "font-semibold text-ink" : "font-medium text-ink-soft"}`}>{cap(d.babyName)}</span>
                      <span className="shrink-0 text-[0.7rem] text-muted">{day(d.createdAt)}</span>
                    </span>
                    <span className="block truncate text-xs text-muted">{names || (d.owner ? t.meOwner : t.meGuest)}{!d.owner && names ? ` · ${t.meGuest}` : ""}</span>
                    <span className="mt-1.5 flex items-center gap-2">
                      <span className="h-1 flex-1 overflow-hidden rounded-full bg-sand"><span className="block h-full rounded-full bg-pistache" style={{ width: `${pct}%` }} /></span>
                      <span className="text-[0.7rem] font-semibold text-muted" dir="ltr">{d.paid}/{d.total}</span>
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      {list.length > 1 && (
        <nav aria-label={t.sideTitle} className="flex gap-2 overflow-x-auto px-4 pt-4 [scrollbar-width:none] lg:hidden [&::-webkit-scrollbar]:hidden">
          {list.map((d) => (
            <Link key={d.code} href={`/${locale}/d/${d.code}`} aria-current={d.code === current ? "page" : undefined} className={`shrink-0 rounded-full border px-4 py-1.5 text-sm ${d.code === current ? "border-ink bg-ink font-semibold text-white" : "border-line-strong bg-surface text-ink-soft"}`}>
              {d.babyName.charAt(0).toLocaleUpperCase(locale) + d.babyName.slice(1)} <span className="opacity-70" dir="ltr">{d.paid}/{d.total}</span>
            </Link>
          ))}
          <Link href={`/${locale}/quiz`} className="shrink-0 rounded-full border border-dashed border-line-strong px-4 py-1.5 text-sm font-semibold text-ink-soft">＋</Link>
        </nav>
      )}
    </>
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
        <p className="text-sm text-muted">🗑️ {t.deleteLocked}</p>
      ) : !ask ? (
        <button type="button" onClick={() => setAsk(true)} className="text-sm font-semibold text-[#a63d2f] underline-offset-4 hover:underline">🗑️ {t.deleteTitle}</button>
      ) : (
        <div className="rounded-[var(--radius-control)] border border-[#e8c4bd] bg-[#fbf1ee] p-4">
          <p className="font-semibold text-[#a63d2f]">{t.deleteTitle} ?</p>
          <p className="mt-1 text-sm text-ink-soft">{t.deleteText}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={pending}
              onClick={() => start(async () => {
                const r = await deleteDossierAction({ code });
                if (r.ok) { router.push(`/${locale}/moi`); router.refresh(); }
                else setRefused(true);
              })}
              className="rounded-full bg-[#a63d2f] px-5 py-2.5 text-sm font-bold text-white hover:opacity-90 disabled:opacity-50"
            >
              {t.deleteConfirm}
            </button>
            <button type="button" onClick={() => setAsk(false)} className="rounded-full border border-line-strong px-5 py-2.5 text-sm font-bold">{t.deleteCancel}</button>
          </div>
        </div>
      )}
    </div>
  );
}
