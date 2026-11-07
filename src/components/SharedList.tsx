"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { reserveItem } from "@/app/actions";
import { CATEGORIES, getItem } from "@/lib/catalog";
import { formatMad, type Locale } from "@/lib/i18n/locales";
import { fill, messages } from "@/lib/i18n/messages";

type Line = { id: string; qty: number; unitPrice: number };
type Props = { locale: Locale; registry: { code: string; name: string; lines: Line[]; reservations: Record<string, string> } };

export function SharedList({ locale, registry }: Props) {
  const t = messages(locale);
  const router = useRouter();
  const [open, setOpen] = useState<string | null>(null);
  const [giver, setGiver] = useState("");
  const [notice, setNotice] = useState<{ id: string; text: string } | null>(null);
  const [pending, start] = useTransition();
  const free = registry.lines.filter((l) => !registry.reservations[l.id]).length;

  function confirm(id: string) {
    start(async () => {
      const res = await reserveItem({ code: registry.code, itemId: id, giver: giver.trim() });
      setNotice({ id, text: res.ok ? t.reserveDone : res.reason === "taken" ? t.reserveTaken : t.shareError });
      if (res.ok || res.reason === "taken") setOpen(null);
      router.refresh();
    });
  }

  return (
    <div className="mx-auto max-w-3xl px-4 pb-16 pt-8">
      <h1 className="text-3xl font-medium tracking-tight sm:text-4xl">🎁 {fill(t.sharedTitle, { name: registry.name })}</h1>
      <p className="mt-3 text-ink-soft">{t.sharedIntro}</p>
      <p className="mt-2 font-bold text-sage">{fill(t.remaining, { n: free })}</p>

      {CATEGORIES.map((c) => {
        const lines = registry.lines.filter((l) => getItem(l.id)?.category === c.id);
        if (lines.length === 0) return null;
        return (
          <section key={c.id} className="mt-10">
            <h2 className="text-xl font-medium tracking-tight"><span aria-hidden="true">{c.emoji}</span> {c.name[locale]}</h2>
            <ul className="mt-4 grid gap-3">
              {lines.map((l) => {
                const item = getItem(l.id)!;
                const by = registry.reservations[l.id];
                return (
                  <li key={l.id} className={`rounded-[var(--radius-card)] border border-line bg-surface p-4 ${by ? "opacity-60" : ""}`}>
                    <div className="flex items-start gap-3">
                      <span aria-hidden="true" className="text-2xl">{item.emoji}</span>
                      <div className="min-w-0 flex-1">
                        <h3 className="font-bold">{item.name[locale]}{l.qty > 1 ? ` × ${l.qty}` : ""}</h3>
                        <p className="mt-1 text-sm text-ink-soft">{item.why[locale]}</p>
                      </div>
                      <p className="shrink-0 font-medium tracking-tight">{l.unitPrice > 0 ? `≈ ${formatMad(l.qty * l.unitPrice, locale)}` : ""}</p>
                    </div>
                    <div className="mt-3">
                      {by ? (
                        <p className="text-sm font-bold text-sage">✓ {fill(t.reserved, { name: by })}</p>
                      ) : open === l.id ? (
                        <form onSubmit={(e) => { e.preventDefault(); confirm(l.id); }} className="flex flex-col gap-2 sm:flex-row sm:items-end">
                          <label className="flex-1 text-sm font-semibold">
                            {t.reserveName}
                            <input required maxLength={40} value={giver} onChange={(e) => setGiver(e.target.value)} className="mt-1 block w-full rounded-[var(--radius-control)] border border-line-strong bg-surface px-3 py-2 text-base font-normal" />
                          </label>
                          <div className="flex gap-2">
                            <button type="submit" disabled={pending} className="rounded-full bg-pistache px-4 py-2.5 text-sm font-bold text-[#2f3523] disabled:opacity-60">{t.reserveConfirm}</button>
                            <button type="button" onClick={() => setOpen(null)} className="rounded-full border border-line-strong px-4 py-2.5 text-sm font-bold">{t.reserveCancel}</button>
                          </div>
                        </form>
                      ) : (
                        <button type="button" onClick={() => { setOpen(l.id); setNotice(null); }} className="rounded-full bg-pistache px-4 py-2 text-sm font-bold text-[#2f3523] hover:brightness-95">
                          {t.reserve}
                        </button>
                      )}
                      {notice?.id === l.id && <p role="status" className="mt-2 text-sm font-semibold text-ink-soft">{notice.text}</p>}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}

      <div className="mt-12 rounded-[var(--radius-card)] bg-sand p-6 text-center">
        <Link href={`/${locale}/quiz`} className="inline-block rounded-full bg-pistache px-6 py-3 font-bold text-[#2f3523]">{t.makeMine}</Link>
      </div>
      <p className="mt-6 text-xs text-muted">{t.disclaimer}</p>
    </div>
  );
}
