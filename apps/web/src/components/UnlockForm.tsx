
import { useRouter } from "@/lib/router";
import { useEffect, useState, useTransition } from "react";
import { unlockAction } from "@/lib/actions";
import type { Locale } from "@mamanona/shared";
import { v2 } from "@/lib/i18n/v2";

/** Écran du lien partagé : le proche entre le mot de passe envoyé avec le lien. */
export function UnlockForm({ locale, code }: { locale: Locale; code: string }) {
  const t = v2(locale);
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [auto, setAuto] = useState(false);
  const submit = (value: string) => start(async () => {
    setError(null);
    const res = await unlockAction({ code, password: value });
    if (res.ok) {
      try { history.replaceState(null, "", location.pathname + location.search); } catch { /* rien */ }
      router.refresh();
    } else setError(res.reason === "locked" ? t.lockedTooMany : res.reason === "error" ? t.errorDb : t.lockedWrong);
  });
  // Lien partagé avec le code (#c=123456) : on ouvre la liste tout de suite, sans rien demander au proche.
  useEffect(() => {
    const m = /[#&]c=(\d{6})/.exec(location.hash);
    if (m) { setAuto(true); setPassword(m[1]); submit(m[1]); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (auto && !error) return <div className="py-16 text-center"><div className="mx-auto h-1 w-40 overflow-hidden rounded-full bg-line"><div className="h-full w-1/2 animate-pulse rounded-full bg-[var(--color-logo-blue)]" /></div></div>;
  return (
    <div className="rounded-[var(--radius-card)] bg-surface p-6 text-center sm:p-8">
      <p className="text-5xl" aria-hidden="true">🔐</p>
      <h1 className="page-title mt-4">{t.lockedTitle}</h1>
      <p className="page-sub">{t.lockedText}</p>
      <form
        className="mt-6 grid gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          submit(password);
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
        {error && <p role="alert" className="text-sm font-semibold text-danger">{error}</p>}
        <button type="submit" disabled={pending || password.length !== 6} className="btn btn-primary mt-2 disabled:opacity-50">
          {pending ? "…" : t.lockedGo}
        </button>
      </form>
    </div>
  );
}
