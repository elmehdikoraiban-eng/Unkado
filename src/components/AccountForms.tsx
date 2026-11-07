"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { loginAction, signupAction, updateAccountAction } from "@/app/dossier-actions";
import { AvatarPicker } from "@/components/Avatar";
import { FEMALE_ROLES, MALE_ROLES, ROLES } from "@/lib/dossier";
import type { Locale } from "@/lib/i18n/locales";
import { v2 } from "@/lib/i18n/v2";

const field = "mt-1 block w-full rounded-[var(--radius-control)] border-2 border-line bg-surface px-4 py-3 text-lg font-normal";
const label = "text-sm font-semibold";
const MIN = 8;

type T = ReturnType<typeof v2>;

function errorText(t: T, reason: string): string {
  switch (reason) {
    case "mismatch": return t.authMismatch;
    case "short": return t.authShort;
    case "email": return t.authEmailBad;
    case "phone": return t.authPhoneBad;
    case "emailTaken": return t.authEmailTaken;
    case "phoneTaken": return t.authPhoneTaken;
    case "wrong": return t.authWrong;
    case "locked": return t.loginLocked;
    case "passwordRequired": return t.authPasswordRequired;
    case "unavailable":
    case "error": return t.errorDb;
    default: return t.errorGeneric;
  }
}

/**
 * Deux onglets : « Créer un compte » (nom complet, email, téléphone, mot de passe ×2) et « Se connecter ».
 * `role` connu (questionnaire) : on ne le redemande pas. Sinon, on demande « Tu es… ».
 */
export function AuthPanel({
  locale,
  start: initial = "signup",
  role,
  next,
  onDone,
}: {
  locale: Locale;
  start?: "signup" | "login";
  role?: string | null;
  next?: string;
  onDone?: () => void;
}) {
  const t = v2(locale);
  const router = useRouter();
  const [tab, setTab] = useState<"signup" | "login">(initial);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [myRole, setMyRole] = useState(role ?? "");
  const [gender, setGender] = useState<"f" | "m" | null>(null);
  const [identifier, setIdentifier] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function done() {
    // Le menu passe de « Connexion » à « Mes dossiers » sans recharger la page.
    window.dispatchEvent(new Event("mn-auth"));
    if (onDone) onDone();
    else {
      router.push(next ?? `/${locale}/moi`);
      router.refresh();
    }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (tab === "signup") {
      if (password.length < MIN) return setError(errorText(t, "short"));
      if (password !== password2) return setError(errorText(t, "mismatch"));
      if (!role && !myRole) return setError(`${t.joinRole} ${t.genderF.replace(/^\S+\s/, "")} / ${t.genderM.replace(/^\S+\s/, "")} ?`);
    }
    start(async () => {
      const res =
        tab === "signup"
          ? await signupAction({ name, email, phone, password, role: role ?? (myRole || "autre") })
          : await loginAction({ identifier, password });
      if (res.ok) done();
      else setError(errorText(t, res.reason));
    });
  }

  const tabBtn = (id: "signup" | "login", text: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={tab === id}
      onClick={() => { setTab(id); setError(null); setPassword(""); setPassword2(""); }}
      className={`flex-1 rounded-[var(--radius-control)] px-4 py-2.5 text-sm font-semibold transition ${tab === id ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink"}`}
    >
      {text}
    </button>
  );

  return (
    <div>
      <div role="tablist" className="flex gap-1 rounded-[var(--radius-control)] bg-sand p-1">
        {tabBtn("signup", t.authSignup)}
        {tabBtn("login", t.authLogin)}
      </div>
      <form onSubmit={submit} className="mt-5 grid gap-4">
        {tab === "signup" ? (
          <>
            <label className={label}>{t.authFullName}<input required minLength={2} maxLength={40} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={field} /></label>
            {!role && (
              <div className="grid gap-2">
                <p className={label}>{t.joinRole}</p>
                {/* D'abord femme ou homme, puis seulement les rôles qui vont avec. */}
                <div role="radiogroup" aria-label={t.joinRole} className="grid grid-cols-2 gap-1 rounded-[var(--radius-control)] bg-sand p-1">
                  {(["f", "m"] as const).map((g) => (
                    <button key={g} type="button" role="radio" aria-checked={gender === g} onClick={() => { setGender(g); if (myRole && !(g === "f" ? FEMALE_ROLES : MALE_ROLES).includes(myRole)) setMyRole(""); }} className={`rounded-[var(--radius-small)] py-2 text-sm font-semibold transition ${gender === g ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink"}`}>
                      {g === "f" ? t.genderF : t.genderM}
                    </button>
                  ))}
                </div>
                {gender && (
                  <select required aria-label={t.joinRole} value={myRole} onChange={(e) => setMyRole(e.target.value)} className={field}>
                    <option value="" disabled>…</option>
                    {ROLES.filter((r) => (gender === "f" ? FEMALE_ROLES : MALE_ROLES).includes(r.id)).map((r) => <option key={r.id} value={r.id}>{r.emoji} {r.label[locale]}</option>)}
                  </select>
                )}
              </div>
            )}
            <label className={label}>{t.authEmail}<input type="email" required maxLength={120} dir="ltr" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} /></label>
            <label className={label}>{t.authPhone}<input type="tel" required maxLength={24} dir="ltr" autoComplete="tel" placeholder="06 12 34 56 78" value={phone} onChange={(e) => setPhone(e.target.value)} className={field} /></label>
            <div>
              <label className={label}>
                {t.authPassword}
                <input type="password" required minLength={MIN} maxLength={100} autoComplete="new-password" aria-describedby="pw-hint" value={password} onChange={(e) => setPassword(e.target.value)} className={field} />
              </label>
              <p id="pw-hint" className="mt-1 text-sm text-muted">{t.authPasswordHint}</p>
            </div>
            <label className={label}>{t.authPassword2}<input type="password" required minLength={MIN} maxLength={100} autoComplete="new-password" value={password2} onChange={(e) => setPassword2(e.target.value)} className={field} /></label>
          </>
        ) : (
          <>
            <label className={label}>{t.authIdentifier}<input required maxLength={120} dir="ltr" autoComplete="username" value={identifier} onChange={(e) => setIdentifier(e.target.value)} className={field} /></label>
            <label className={label}>{t.authPassword}<input type="password" required maxLength={100} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={field} /></label>
          </>
        )}
        {error && <p role="alert" className="text-sm font-semibold text-danger">{error}</p>}
        <button type="submit" disabled={pending} className="btn btn-primary disabled:opacity-50">
          {pending ? "…" : tab === "signup" ? t.authSignupGo : t.authLogin}
        </button>
        <p className="text-center text-sm text-muted">
          {tab === "signup" ? t.authHaveAccount : t.authNoAccount}{" "}
          <button type="button" onClick={() => { setTab(tab === "signup" ? "login" : "signup"); setError(null); }} className="font-semibold text-brand underline-offset-4 hover:underline">
            {tab === "signup" ? t.authLogin : t.authSignup}
          </button>
        </p>
      </form>
    </div>
  );
}

export function AccountForm({ locale, user }: { locale: Locale; user: { id: string; name: string; email: string | null; phone: string | null; hasPassword: boolean; avatarUrl: string | null; role: string } }) {
  const t = v2(locale);
  const router = useRouter();
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email ?? "");
  const [phone, setPhone] = useState(user.phone ?? "");
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  return (
    <section className="mt-6 rounded-[var(--radius-card)] bg-surface p-5">
      {!user.hasPassword && <p className="mb-4 text-sm font-semibold text-sun">{t.authComplete}</p>}
      <div>
        <AvatarPicker name={user.name} url={user.avatarUrl} role={user.role} seed={user.id} label={user.avatarUrl ? t.avatarChange : t.avatarAdd} removeLabel={t.avatarRemove} onChange={() => router.refresh()} />
        <p className="mt-2 text-sm text-muted">{t.avatarHint}</p>
      </div>
      <form
        className="mt-4 grid gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          setMsg(null);
          if (password && password.length < MIN) return setMsg({ ok: false, text: t.authShort });
          if (password !== password2) return setMsg({ ok: false, text: t.authMismatch });
          start(async () => {
            const res = await updateAccountAction({ name, email, phone, password });
            if (res.ok) {
              setPassword("");
              setPassword2("");
              setMsg({ ok: true, text: t.accountSaved });
              router.refresh();
            } else setMsg({ ok: false, text: errorText(t, res.reason) });
          });
        }}
      >
        <label className={label}>{t.authFullName}<input required minLength={2} maxLength={40} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={field} /></label>
        <label className={label}>{t.authEmail}<input type="email" required maxLength={120} dir="ltr" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} /></label>
        <label className={label}>{t.authPhone}<input type="tel" required maxLength={24} dir="ltr" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={field} /></label>
        <label className={label}>
          {user.hasPassword ? t.authNewPassword : t.authPassword}
          <input type="password" required={!user.hasPassword} minLength={MIN} maxLength={100} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={field} />
        </label>
        {(password || !user.hasPassword) && (
          <label className={label}>{t.authPassword2}<input type="password" required minLength={MIN} maxLength={100} autoComplete="new-password" value={password2} onChange={(e) => setPassword2(e.target.value)} className={field} /></label>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={pending} className="btn btn-primary">{t.accountSave}</button>
          {msg && <span role="status" className={`text-sm font-semibold ${msg.ok ? "text-brand" : "text-danger"}`}>{msg.text}</span>}
        </div>
      </form>
    </section>
  );
}
