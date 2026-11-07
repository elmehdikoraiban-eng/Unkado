"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { cancelClaimAction, claimAction, receiptAction, removeItemAction, setDeliveryAction, setSharedAction } from "@/app/dossier-actions";
import { CATEGORIES } from "@/lib/catalog";
import { compressImage } from "@/lib/compress";
import { roleLabel, ROLES } from "@/lib/dossier";
import { formatMad, type Locale } from "@/lib/i18n/locales";
import { fill } from "@/lib/i18n/messages";
import { v2 } from "@/lib/i18n/v2";
import type { DossierView as View, ViewItem } from "@/lib/server/dossiers";

type Bank = { holder: string; name: string; rib: string };

const field = "mt-1 block w-full rounded-[var(--radius-control)] border border-line-strong bg-surface px-3 py-2.5 text-base font-normal";

function CopyRow({ label, value, t }: { label: string; value: string; t: ReturnType<typeof v2> }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex items-center justify-between gap-3 border-b border-line py-2 last:border-0">
      <div className="min-w-0">
        <p className="text-xs text-muted">{label}</p>
        <p className="break-all font-semibold" dir="ltr">{value}</p>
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

export function DossierView({ locale, view, bank, signedIn }: { locale: Locale; view: View; bank: Bank; signedIn: boolean }) {
  const t = v2(locale);
  const router = useRouter();
  const [pending, start] = useTransition();
  const [notice, setNotice] = useState<{ id: string; text: string } | null>(null);
  const [joining, setJoining] = useState<string | null>(null);
  const [joinName, setJoinName] = useState("");
  const [zoom, setZoom] = useState<ViewItem | null>(null);
  const [joinRole, setJoinRole] = useState("tante");
  const [copied, setCopied] = useState(false);
  const [delivery, setDelivery] = useState({ city: view.delivery?.city ?? "", address: view.delivery?.address ?? "", phone: view.delivery?.phone ?? "" });
  const [deliverySaved, setDeliverySaved] = useState(false);

  const shareUrl = typeof window === "undefined" ? "" : `${window.location.origin}/${locale}/d/${view.code}`;
  const pct = view.progress.total ? Math.round((view.progress.paid / view.progress.total) * 100) : 0;
  const bankReady = !!(bank.rib && bank.holder);

  function take(item: ViewItem) {
    if (!signedIn && joining !== item.id) {
      setJoining(item.id);
      setNotice(null);
      return;
    }
    start(async () => {
      const res = await claimAction({ code: view.code, itemId: item.id, me: signedIn ? undefined : { name: joinName.trim(), role: joinRole } });
      if (!res.ok) setNotice({ id: item.id, text: res.reason === "taken" ? t.taken : res.reason === "unavailable" ? t.unavailable : t.errorGeneric });
      else setJoining(null);
      router.refresh();
    });
  }

  function upload(item: ViewItem, file: File | undefined) {
    if (!file || !file.type.startsWith("image/")) {
      setNotice({ id: item.id, text: t.payBadFile });
      return;
    }
    start(async () => {
      try {
        const receipt = await compressImage(file);
        const res = await receiptAction({ code: view.code, itemId: item.id, receipt });
        if (!res.ok) setNotice({ id: item.id, text: t.errorGeneric });
      } catch {
        setNotice({ id: item.id, text: t.payBadFile });
      }
      router.refresh();
    });
  }

  const run = (fn: () => Promise<unknown>) => start(async () => { await fn(); router.refresh(); });
  const dateFmt = (iso: string) =>
    new Intl.DateTimeFormat(locale === "ar" ? "ar-MA" : locale === "en" ? "en-GB" : "fr-FR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

  const topicList = CATEGORIES.filter((c) => view.topics.includes(c.id));
  const topicNames = topicList.map((c) => c.name[locale]).join(", ");

  return (
    <div className="mx-auto max-w-3xl px-4 pb-16 pt-6">
      <p className="text-sm font-semibold text-muted">
        {view.shared ? `👨‍👩‍👧 ${t.sharedBadge}` : `🔒 ${t.privateBadge}`} · {fill(t.dossierBy, { name: `${view.owner.name} (${roleLabel(view.owner.role)?.[locale] ?? ""})` })}
      </p>
      <h1 className="display mt-2 text-4xl sm:text-5xl">{fill(t.dossierTitle, { name: view.babyName })}</h1>
      <ul className="mt-3 flex flex-wrap gap-2">
        {topicList.map((c) => (
          <li key={c.id} className="flex items-center gap-2 rounded-full bg-brand-soft py-1 pe-3 ps-1 text-sm font-semibold text-brand">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/illus/${c.id}.webp`} alt="" width={24} height={24} className="size-6" />
            {c.name[locale]}
          </li>
        ))}
      </ul>

      {!view.isOwner && view.shared && view.status === "open" && (
        <p className="mt-4 rounded-[var(--radius-card)] border border-blush bg-surface px-4 py-3 text-ink-soft">
          👋 {fill(t.inviteWelcome, { owner: view.owner.name, topics: topicNames, name: view.babyName })}
        </p>
      )}

      {view.status !== "open" && (
        <p className="mt-4 rounded-[var(--radius-card)] bg-brand-soft px-4 py-3 font-semibold text-brand">
          📦 {view.status === "preparing" ? t.statusPreparing : view.status === "shipped" ? t.statusShipped : t.statusDelivered}
        </p>
      )}

      {/* Avancement */}
      <div className="mt-6 rounded-[var(--radius-card)] bg-surface p-5">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-lg font-semibold">{fill(t.progress, { paid: view.progress.paid, total: view.progress.total })}</p>
          <p className="text-sm text-muted">{pct} %</p>
        </div>
        <div className="mt-3 h-3 overflow-hidden rounded-full bg-sand" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full rounded-full bg-pistache transition-all" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-2 text-sm text-muted">{t.progressNote}</p>
        {view.shared && view.members.length > 0 && (
          <div className="mt-4">
            <p className="text-sm font-semibold">{t.members}</p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {view.members.map((m, i) => (
                <li key={i} className="rounded-full bg-sand px-3 py-1 text-sm">
                  {m.name} <span className="text-muted">· {roleLabel(m.role)?.[locale]}</span> {m.count > 0 && m.allPaid ? "✓" : ""}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Outils du parent */}
      {view.isOwner && (
        <section className="mt-6 rounded-[var(--radius-card)] border-2 border-blush bg-blush-soft p-5">
          {view.shared ? (
            <>
              <h2 className="text-xl font-medium tracking-tight">💬 {t.shareTitle}</h2>
              <p className="mt-1 text-sm text-ink-soft">{t.shareText}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <a href={`https://wa.me/?text=${encodeURIComponent(`${fill(t.shareMessage, { name: view.babyName, topics: topicNames })} ${shareUrl}`)}`} target="_blank" rel="noopener noreferrer" className="rounded-full bg-[#1f8f4e] px-5 py-2.5 font-bold text-white hover:opacity-90">
                  {t.shareWhatsapp}
                </a>
                <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(shareUrl); setCopied(true); } catch { setCopied(false); } }} className="rounded-full border border-line-strong bg-surface px-5 py-2.5 font-bold">
                  {copied ? t.shareCopied : t.shareCopy}
                </button>
                <button type="button" disabled={pending} onClick={() => run(() => setSharedAction({ code: view.code, shared: false }))} className="rounded-full px-4 py-2.5 text-sm font-semibold text-ink-soft underline-offset-4 hover:underline">
                  {t.makePrivate}
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="text-ink-soft">🔒 {t.privateNote}</p>
              <button type="button" disabled={pending} onClick={() => run(() => setSharedAction({ code: view.code, shared: true }))} className="btn-pill btn-sage mt-3 !text-white">
                {t.makeShared}
              </button>
            </>
          )}
          <details className="mt-5 border-t border-blush pt-4">
            <summary className="font-semibold">📦 {t.deliveryTitle}</summary>
            <form
              className="mt-3 grid gap-3"
              onSubmit={(e) => { e.preventDefault(); setDeliverySaved(false); run(async () => { const r = await setDeliveryAction({ code: view.code, ...delivery }); setDeliverySaved(r.ok); }); }}
            >
              <label className="text-sm font-semibold">{t.deliveryCity}<input maxLength={60} value={delivery.city} onChange={(e) => setDelivery({ ...delivery, city: e.target.value })} className={field} /></label>
              <label className="text-sm font-semibold">{t.deliveryAddress}<textarea maxLength={300} rows={2} value={delivery.address} onChange={(e) => setDelivery({ ...delivery, address: e.target.value })} className={field} /></label>
              <label className="text-sm font-semibold">{t.deliveryPhone}<input type="tel" dir="ltr" maxLength={20} value={delivery.phone} onChange={(e) => setDelivery({ ...delivery, phone: e.target.value })} className={field} /></label>
              <div className="flex items-center gap-3">
                <button type="submit" disabled={pending} className="btn-pill btn-sage !text-white">{t.deliverySave}</button>
                {deliverySaved && <span role="status" className="text-sm font-semibold text-brand">{t.deliverySaved}</span>}
              </div>
            </form>
          </details>
        </section>
      )}

      {/* Articles par sujet */}
      {CATEGORIES.map((c) => {
        const items = view.items.filter((i) => i.category === c.id);
        if (!items.length) return null;
        return (
          <section key={c.id} className="mt-10">
            <h2 className="flex items-center gap-3 text-2xl font-medium tracking-tight">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/illus/${c.id}.webp`} alt="" width={40} height={40} className="size-10" />
              {c.name[locale]}
            </h2>
            <ul className="mt-4 grid gap-3">
              {items.map((item) => {
                const cl = item.claim;
                const who = cl ? (cl.mine ? t.you : cl.byName) : "";
                return (
                  <li key={item.id} className={`rounded-[var(--radius-card)] border bg-surface p-4 ${cl?.mine ? "border-blush" : "border-line"}`}>
                    <div className="flex items-start gap-3">
                      {item.imageUrl ? (
                        <button type="button" onClick={() => setZoom(item)} aria-label={fill(t.seePhoto, { name: item.name[locale] })} className="shrink-0 overflow-hidden rounded-xl bg-sand">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={item.imageUrl} alt="" loading="lazy" className="size-20 object-cover transition-transform hover:scale-105 sm:size-24" />
                        </button>
                      ) : (
                        <span aria-hidden="true" className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-sand text-2xl">{item.emoji}</span>
                      )}
                      <div className="min-w-0 flex-1">
                        <h3 className="font-semibold">{item.name[locale]}{item.qty > 1 ? ` × ${item.qty}` : ""}</h3>
                        {item.why[locale] && <p className="mt-0.5 text-sm text-ink-soft">{item.why[locale]}</p>}
                      </div>
                      {/* Option B : le prix est visible pour choisir, jamais à côté du nom de la personne qui a payé. */}
                      {!cl && <p className="shrink-0 font-semibold">{formatMad(item.qty * item.unitPrice, locale)}</p>}
                    </div>

                    <div className="mt-3">
                      {cl?.status === "paid" && <p className="text-sm font-semibold text-brand">🟢 {fill(t.paidBy, { name: who })}</p>}
                      {cl && cl.status !== "paid" && !cl.mine && (
                        <p className="text-sm font-semibold text-sun">🟡 {fill(cl.status === "review" ? t.reviewBy : t.reservedBy, { name: who })}</p>
                      )}

                      {cl && cl.status !== "paid" && cl.mine && (
                        <div className="rounded-[var(--radius-control)] bg-sun-soft p-4">
                          <p className="font-semibold">{t.payTitle}</p>
                          {cl.status === "review" ? (
                            <p className="mt-2 text-sm font-semibold text-brand">{t.payReview}</p>
                          ) : (
                            <>
                              {cl.adminNote && <p className="mt-2 text-sm font-semibold text-[#a63d2f]">{fill(t.payRejected, { note: cl.adminNote })}</p>}
                              {bankReady ? (
                                <div className="mt-2 rounded-[var(--radius-control)] bg-surface px-3">
                                  <CopyRow label={t.payAmount} value={formatMad(cl.amount ?? 0, locale)} t={t} />
                                  <CopyRow label={t.payHolder} value={bank.holder} t={t} />
                                  {bank.name && <CopyRow label={t.payBank} value={bank.name} t={t} />}
                                  <CopyRow label={t.payRib} value={bank.rib} t={t} />
                                  <CopyRow label={t.payRef} value={cl.reference ?? ""} t={t} />
                                </div>
                              ) : (
                                <p className="mt-2 text-sm">{t.payBankMissing}</p>
                              )}
                              {cl.expiresAt && <p className="mt-2 text-sm text-ink-soft">{fill(t.payDeadline, { date: dateFmt(cl.expiresAt) })}</p>}
                              {bankReady && (
                                <label className="btn-pill btn-sage mt-3 cursor-pointer !text-white">
                                  {pending ? t.payUploading : t.payUpload}
                                  <input type="file" accept="image/*" className="sr-only" disabled={pending} onChange={(e) => upload(item, e.target.files?.[0])} />
                                </label>
                              )}
                            </>
                          )}
                          <button type="button" disabled={pending} onClick={() => run(() => cancelClaimAction({ code: view.code, itemId: item.id }))} className="mt-3 block text-sm font-semibold text-ink-soft underline-offset-4 hover:underline">
                            {t.payCancel}
                          </button>
                        </div>
                      )}

                      {!cl && (
                        item.available ? (
                          joining === item.id && !signedIn ? (
                            <form onSubmit={(e) => { e.preventDefault(); take(item); }} className="grid gap-2 rounded-[var(--radius-control)] bg-sand p-3">
                              <p className="text-sm font-semibold">{t.joinTitle}</p>
                              <Link href={`/${locale}/connexion?retour=/${locale}/d/${view.code}`} className="text-sm font-semibold text-brand underline-offset-4 hover:underline">{t.haveAccount}</Link>
                              <label className="text-sm font-semibold">{t.joinName}<input required maxLength={40} value={joinName} onChange={(e) => setJoinName(e.target.value)} className={field} /></label>
                              <label className="text-sm font-semibold">{t.joinRole}
                                <select value={joinRole} onChange={(e) => setJoinRole(e.target.value)} className={field}>
                                  {ROLES.map((r) => <option key={r.id} value={r.id}>{r.label[locale]}</option>)}
                                </select>
                              </label>
                              <div className="flex gap-2">
                                <button type="submit" disabled={pending || !joinName.trim()} className="btn-pill btn-sage !text-white disabled:opacity-50">{t.joinGo}</button>
                                <button type="button" onClick={() => setJoining(null)} className="rounded-full border border-line-strong px-4 py-2 text-sm font-semibold">{t.cancel}</button>
                              </div>
                            </form>
                          ) : (
                            <div className="flex flex-wrap items-center gap-3">
                              {view.shared || view.isOwner ? (
                                <button type="button" disabled={pending} onClick={() => take(item)} className="btn-pill btn-sage !py-2 !text-white">{t.take}</button>
                              ) : null}
                              <span className="text-sm text-muted">⚪ {t.free}</span>
                              {view.isOwner && (
                                <button type="button" disabled={pending} onClick={() => run(() => removeItemAction({ code: view.code, itemId: item.id }))} className="ms-auto text-sm text-muted underline-offset-4 hover:underline">
                                  {t.removeItem}
                                </button>
                              )}
                            </div>
                          )
                        ) : (
                          <div className="flex items-center gap-3">
                            <span className="text-sm text-muted">⏳ {t.soon}</span>
                            {view.isOwner && (
                              <button type="button" disabled={pending} onClick={() => run(() => removeItemAction({ code: view.code, itemId: item.id }))} className="ms-auto text-sm text-muted underline-offset-4 hover:underline">
                                {t.removeItem}
                              </button>
                            )}
                          </div>
                        )
                      )}
                      {notice?.id === item.id && <p role="status" className="mt-2 text-sm font-semibold text-[#a63d2f]">{notice.text}</p>}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}

      {!view.isOwner && (
        <div className="mt-12 rounded-[var(--radius-card)] bg-sand p-6 text-center">
          <Link href={`/${locale}/quiz`} className="btn-pill btn-sage !text-white">{t.makeMine}</Link>
        </div>
      )}

      {zoom?.imageUrl && (
        <div role="dialog" aria-modal="true" aria-label={zoom.name[locale]} className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={() => setZoom(null)} onKeyDown={(e) => e.key === "Escape" && setZoom(null)}>
          <div className="w-full max-w-md overflow-hidden rounded-[var(--radius-card)] bg-surface" onClick={(e) => e.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={zoom.imageUrl} alt={zoom.name[locale]} className="aspect-square w-full bg-white object-contain" />
            <div className="flex items-start justify-between gap-3 p-4">
              <div>
                <p className="font-semibold">{zoom.name[locale]}{zoom.qty > 1 ? ` × ${zoom.qty}` : ""}</p>
                {zoom.why[locale] && <p className="mt-0.5 text-sm text-ink-soft">{zoom.why[locale]}</p>}
              </div>
              {!zoom.claim && <p className="shrink-0 font-semibold">{formatMad(zoom.qty * zoom.unitPrice, locale)}</p>}
            </div>
            <button type="button" autoFocus onClick={() => setZoom(null)} className="w-full border-t border-line py-3 font-semibold">{t.close}</button>
          </div>
        </div>
      )}
    </div>
  );
}
