"use client";

import { useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n/locales";
import { v2 } from "@/lib/i18n/v2";

export function PersonalLink({ locale, path }: { locale: Locale; path: string }) {
  const t = v2(locale);
  const [url, setUrl] = useState("");
  const [copied, setCopied] = useState(false);
  useEffect(() => setUrl(`${window.location.origin}${path}`), [path]);
  return (
    <section className="mt-10 rounded-[var(--radius-card)] border-2 border-blush bg-blush-soft p-5">
      <h2 className="text-xl font-medium tracking-tight">🔑 {t.meLinkTitle}</h2>
      <p className="mt-1 text-sm text-ink-soft">{t.meLinkText}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <a href={`https://wa.me/?text=${encodeURIComponent(`${t.meLinkMessage} ${url}`)}`} target="_blank" rel="noopener noreferrer" className="rounded-full bg-[#1f8f4e] px-5 py-2.5 font-bold text-white hover:opacity-90">
          {t.meLinkSend}
        </a>
        <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(url); setCopied(true); } catch { setCopied(false); } }} className="rounded-full border border-line-strong bg-surface px-5 py-2.5 font-bold">
          {copied ? t.shareCopied : t.shareCopy}
        </button>
      </div>
    </section>
  );
}
