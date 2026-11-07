"use client";

import { useState, useTransition } from "react";
import { createRegistry } from "@/app/actions";
import type { Tier } from "@/lib/catalog";
import type { ListLine } from "@/lib/engine";
import type { Locale } from "@/lib/i18n/locales";
import { messages } from "@/lib/i18n/messages";

export function SharePanel({ locale, tier, lines }: { locale: Locale; tier: Tier; lines: ListLine[] }) {
  const t = messages(locale);
  const [name, setName] = useState("");
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    start(async () => {
      const res = await createRegistry({
        name: name.trim(),
        lang: locale,
        tier,
        lines: lines.map((l) => ({ id: l.id, qty: l.qty, unitPrice: l.unitPrice })),
      });
      if (res.ok) setUrl(`${window.location.origin}/${locale}/liste/${res.code}`);
      else setError(res.reason === "unavailable" ? t.shareUnavailable : t.shareError);
    });
  }

  async function copy() {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section className="no-print mt-12 rounded-[var(--radius-card)] border-2 border-blush bg-blush-soft p-5 sm:p-6" aria-labelledby="share">
      <h2 id="share" className="text-xl font-medium tracking-tight">💬 {t.shareTitle}</h2>
      <p className="mt-1 text-sm text-ink-soft">{t.shareText} {t.sharedOnlyTicked}</p>
      {url ? (
        <div className="mt-4 space-y-3">
          <p className="font-bold text-sage">✓ {t.shareReady}</p>
          <p className="break-all rounded-[var(--radius-control)] bg-surface px-3 py-2 text-sm" dir="ltr">{url}</p>
          <div className="flex flex-wrap gap-2">
            <a
              href={`https://wa.me/?text=${encodeURIComponent(`${t.shareMessage} ${url}`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full bg-[#1f8f4e] px-5 py-2.5 font-bold text-white hover:opacity-90"
            >
              {t.shareWhatsapp}
            </a>
            <button type="button" onClick={copy} className="rounded-full border border-line-strong bg-surface px-5 py-2.5 font-bold">
              {copied ? t.shareCopied : t.shareCopy}
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="flex-1 text-sm font-semibold">
            {t.shareName}
            <input
              required
              maxLength={40}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t.shareNamePlaceholder}
              className="mt-1 block w-full rounded-[var(--radius-control)] border border-line-strong bg-surface px-3 py-2.5 text-base font-normal"
            />
          </label>
          <button type="submit" disabled={pending || lines.length === 0} className="rounded-full bg-pistache px-5 py-3 font-bold text-[#2f3523] hover:brightness-95 disabled:opacity-60">
            {pending ? t.shareCreating : t.shareCreate}
          </button>
        </form>
      )}
      {error && <p role="alert" className="mt-3 text-sm font-semibold text-[#a63d2f] dark:text-[#ff9b8a]">{error}</p>}
    </section>
  );
}
