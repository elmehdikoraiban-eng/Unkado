"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { unlockAction } from "@/app/dossier-actions";
import type { Locale } from "@/lib/i18n/locales";
import { v2 } from "@/lib/i18n/v2";

/** Écran du lien partagé : le proche entre le mot de passe envoyé avec le lien. */
export function UnlockForm({ locale, code }: { locale: Locale; code: string }) {
  const t = v2(locale);
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="rounded-[var(--radius-card)] bg-surface p-6 text-center sm:p-8">
      <p className="text-5xl" aria-hidden="true">🔐</p>
      <h1 className="display mt-4 text-3xl">{t.lockedTitle}</h1>
      <p className="mt-3 text-ink-soft">{t.lockedText}</p>
      <form
        className="mt-6 grid gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          setError(null);
          start(async () => {
            const res = await unlockAction({ code, password });
            if (res.ok) router.refresh();
            else setError(res.reason === "locked" ? t.lockedTooMany : res.reason === "error" ? t.errorDb : t.lockedWrong);
          });
        }}
      >
        <label className="text-sm font-semibold" htmlFor="dossier-password">{t.lockedLabel}</label>
        <input
          id="dossier-password"
          required
          autoFocus
          inputMode="numeric"
          autoComplete="off"
          maxLength={6}
          dir="ltr"
          value={password}
          onChange={(e) => setPassword(e.target.value.replace(/\D/g, ""))}
          placeholder="••••••"
          className="block w-full rounded-[var(--radius-control)] border-2 border-line bg-surface px-4 py-3.5 text-center text-2xl font-semibold tracking-[0.5em]"
        />
        {error && <p role="alert" className="text-sm font-semibold text-[#a63d2f]">{error}</p>}
        <button type="submit" disabled={pending || password.length !== 6} className="btn-pill btn-sage mt-2 !text-white disabled:opacity-50">
          {pending ? "…" : t.lockedGo}
        </button>
      </form>
    </div>
  );
}
