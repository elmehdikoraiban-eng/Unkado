"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { loginAction, logoutAction, updateAccountAction } from "@/app/dossier-actions";
import type { Locale } from "@/lib/i18n/locales";
import { v2 } from "@/lib/i18n/v2";

const field = "mt-1 block w-full rounded-[var(--radius-control)] border-2 border-line bg-surface px-4 py-3 text-lg font-normal";

export function LoginForm({ locale, next }: { locale: Locale; next: string }) {
  const t = v2(locale);
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        start(async () => {
          const res = await loginAction({ phone, pin });
          if (res.ok) {
            router.push(next);
            router.refresh();
          } else setError(res.reason === "locked" ? t.loginLocked : res.reason === "error" ? t.errorDb : t.loginWrong);
        });
      }}
    >
      <label className="text-sm font-semibold">
        {t.loginPhone}
        <input type="tel" required dir="ltr" autoComplete="tel" maxLength={24} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="06 12 34 56 78" className={field} />
      </label>
      <label className="text-sm font-semibold">
        {t.loginPin}
        <input required inputMode="numeric" pattern="\d{4}" maxLength={4} dir="ltr" autoComplete="one-time-code" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} className={`${field} tracking-[0.5em]`} />
      </label>
      {error && <p role="alert" className="text-sm font-semibold text-[#a63d2f]">{error}</p>}
      <button type="submit" disabled={pending || pin.length !== 4 || !phone.trim()} className="btn-pill btn-sage !text-white disabled:opacity-50">{t.loginGo}</button>
      <p className="text-sm text-muted">{t.loginNoCode}</p>
    </form>
  );
}

export function AccountForm({ locale, user }: { locale: Locale; user: { name: string; phone: string | null; hasPin: boolean } }) {
  const t = v2(locale);
  const router = useRouter();
  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone ?? "");
  const [pin, setPin] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  return (
    <section className="mt-10 rounded-[var(--radius-card)] bg-surface p-5">
      <h2 className="text-xl font-medium tracking-tight">👤 {t.accountTitle}</h2>
      {!user.hasPin && <p className="mt-1 text-sm text-ink-soft">{t.accountNoPin}</p>}
      <form
        className="mt-4 grid gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          setMsg(null);
          start(async () => {
            const res = await updateAccountAction({ name, phone, pin });
            if (res.ok) {
              setPin("");
              setMsg({ ok: true, text: t.accountSaved });
              router.refresh();
            } else setMsg({ ok: false, text: res.reason === "pin" ? t.pinRequired : res.reason === "phoneTaken" ? t.phoneTaken : t.errorGeneric });
          });
        }}
      >
        <label className="text-sm font-semibold">{t.meName}<input required maxLength={40} value={name} onChange={(e) => setName(e.target.value)} className={field} /></label>
        <label className="text-sm font-semibold">{t.loginPhone}<input type="tel" dir="ltr" maxLength={24} value={phone} onChange={(e) => setPhone(e.target.value)} className={field} /></label>
        <label className="text-sm font-semibold">
          {user.hasPin ? t.accountPinNew : t.pinCreate}
          <input inputMode="numeric" pattern="\d{4}" maxLength={4} dir="ltr" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} className={`${field} tracking-[0.5em]`} />
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={pending} className="btn-pill btn-sage !text-white">{t.accountSave}</button>
          {msg && <span role="status" className={`text-sm font-semibold ${msg.ok ? "text-brand" : "text-[#a63d2f]"}`}>{msg.text}</span>}
        </div>
      </form>
      <button
        type="button"
        disabled={pending}
        onClick={() => start(async () => { await logoutAction(); router.push(`/${locale}`); router.refresh(); })}
        className="mt-5 text-sm font-semibold text-ink-soft underline-offset-4 hover:underline"
      >
        {t.logout}
      </button>
    </section>
  );
}
