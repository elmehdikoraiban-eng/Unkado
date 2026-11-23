
import { useRouter } from "@/lib/router";
import { useState, useTransition } from "react";
import { emailCheckAction, loginAction, signupAction, updateAccountAction } from "@/lib/actions";
import { AvatarPicker } from "@/components/Avatar";

import type { Locale } from "@mamanona/shared";
import { v2 } from "@/lib/i18n/v2";

const field = "mt-1 block w-full rounded-[var(--radius-control)] border-2 border-line bg-surface px-4 py-2.5 text-base font-normal";
const label = "text-sm font-semibold";
const MIN = 8;

type T = ReturnType<typeof v2>;
type Field = "name" | "role" | "email" | "phone" | "password" | "identifier";
type Errs = Partial<Record<Field, string>>;
const bad = (on: boolean) => (on ? " !border-danger" : "");

/** Erreur sous le champ, dans la langue du site (remplace la bulle du navigateur). */
function Err({ text }: { text?: string }) {
  return text ? <span role="alert" className="mt-1 block text-xs font-semibold text-danger">{text}</span> : null;
}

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
    case "blocked": return t.loginBlocked;
    case "passwordRequired": return t.authPasswordRequired;
    case "currentWrong": return t.authCurrentWrong;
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
  guide = false,
  role,
  next,
  onDone,
  tabs = true,
}: {
  locale: Locale;
  start?: "signup" | "login";
  /** Questionnaire : guide pas à pas (la première case vide s'allume, puis le bouton). */
  guide?: boolean;
  role?: string | null;
  next?: string;
  onDone?: () => void;
  /** Sur les pages Connexion / Inscription, pas d'onglets : un seul formulaire, le lien en bas permet de changer. */
  tabs?: boolean;
}) {
  const t = v2(locale);
  const router = useRouter();
  const [tab, setTab] = useState<"signup" | "login">(initial);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [myRole, setMyRole] = useState(role ?? "");
  const [gender, setGender] = useState<"f" | "m" | null>(null);
  const [identifier, setIdentifier] = useState("");
  // Création de compte en deux temps (choix d'El Mehdi, 2026-11-23) : l'e-mail seul d'abord, puis le reste.
  const [stage, setStage] = useState<"email" | "more">("email");
  const [notice, setNotice] = useState<string | null>(null);
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errs, setErrs] = useState<Errs>({});
  const [pending, start] = useTransition();
  const clear = (f: Field) => setErrs((v) => (v[f] ? { ...v, [f]: undefined } : v));

  function done() {
    // Le menu passe de « Connexion » à « Mes dossiers » sans recharger la page.
    window.dispatchEvent(new Event("mn-auth"));
    if (onDone) onDone();
    else {
      // Page complète vers la suite (l’accueil par défaut, choix d’El Mehdi) : pas de rechargement ensuite, il annulerait la navigation.
      router.push(next ?? `/${locale}`);
    }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const found: Errs = {};
    if (tab === "signup" && stage === "email") {
      const form = e.currentTarget as HTMLFormElement;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        setErrs({ email: t.authEmailBad });
        form.querySelector<HTMLElement>('[name="email"]')?.focus();
        return;
      }
      setErrs({});
      start(async () => {
        const r = await emailCheckAction(email.trim());
        if (r.ok && r.exists) {
          // Déjà un compte : on passe à la connexion, l'e-mail déjà rempli.
          setTab("login"); setIdentifier(email.trim()); setPassword(""); setNotice(t.authEmailKnown);
          setTimeout(() => form.querySelector<HTMLElement>('[name="password"]')?.focus(), 0);
        } else {
          setStage("more");
          setTimeout(() => form.querySelector<HTMLElement>('[name="name"]')?.focus(), 0);
        }
      });
      return;
    }
    if (tab === "signup") {
      if (name.trim().length < 2) found.name = t.authNameBad;
      if (!role && !myRole) found.role = t.genderAsk;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) found.email = t.authEmailBad;
      if (phone.replace(/\D/g, "").length < 9) found.phone = t.authPhoneBad;
      if (password.length < MIN) found.password = t.authShort;
    } else {
      if (!identifier.trim()) found.identifier = t.authRequired;
      if (!password) found.password = t.authRequired;
    }
    setErrs(found);
    const first = (Object.keys(found) as Field[])[0];
    if (first) {
      // Le curseur va dans le premier champ à corriger.
      (e.currentTarget as HTMLFormElement).querySelector<HTMLElement>(`[name="${first === "role" ? "gender" : first}"]`)?.focus();
      return;
    }
    start(async () => {
      const res =
        tab === "signup"
          ? await signupAction({ name, email, phone, password, role: role ?? myRole })
          : await loginAction({ identifier, password });
      if (res.ok) return done();
      // Quand le serveur désigne un champ, le message s'affiche sous ce champ.
      const at: Record<string, Field> = { email: "email", emailTaken: "email", phone: "phone", phoneTaken: "phone", short: "password" };
      const f = at[res.reason];
      if (f && tab === "signup") setErrs({ [f]: errorText(t, res.reason) });
      else setError(errorText(t, res.reason));
    });
  }

  const tabBtn = (id: "signup" | "login", text: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={tab === id}
      onClick={() => { setTab(id); setError(null); setErrs({}); setPassword(""); setNotice(null); }}
      className={`flex-1 rounded-[var(--radius-control)] px-4 py-2.5 text-sm font-semibold transition ${tab === id ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink"}`}
    >
      {text}
    </button>
  );

  return (
    <div>
      {tabs && (
        <div role="tablist" className="mb-5 flex gap-1 rounded-[var(--radius-control)] bg-sand p-1">
          {tabBtn("signup", t.authSignup)}
          {tabBtn("login", t.authLogin)}
        </div>
      )}
      <form onSubmit={submit} noValidate className={`grid gap-3 ${guide ? "guide-form" : ""}`}>
        {tab === "signup" && stage === "email" ? (
          <label className={label}>{t.authEmail}<input name="email" type="email" required maxLength={120} dir="ltr" autoComplete="email" aria-invalid={!!errs.email} value={email} onChange={(e) => { setEmail(e.target.value); clear("email"); }} className={field + bad(!!errs.email)} /><Err text={errs.email} /><span className="mt-1 block text-xs font-normal text-muted">{t.authEmailKeep}</span></label>
        ) : tab === "signup" ? (
          <>
            {/* 2e étape : l'e-mail n'est plus montré (choix d'El Mehdi), « ← Retour » permet de le changer. */}
            <button type="button" onClick={() => { setStage("email"); setErrs({}); setError(null); }} className="-mb-1 flex items-center gap-1 justify-self-start text-sm font-semibold text-ink-soft hover:text-ink">
              <span aria-hidden="true" className="rtl:rotate-180">←</span>{t.back}
            </button>
            <Err text={errs.email} />
            <label className={label}>{t.authFullName}<input name="name" required minLength={2} maxLength={40} autoComplete="name" aria-invalid={!!errs.name} value={name} onChange={(e) => { setName(e.target.value); clear("name"); }} className={field + bad(!!errs.name)} /><Err text={errs.name} /></label>
            {!role && (
              <div className="grid gap-2">
                <p className={label}>{t.joinRole}</p>
                {/* D'abord femme ou homme, puis seulement les rôles qui vont avec. */}
                {/* Boutons radio classiques : un cercle, un point dedans quand c'est choisi. */}
                <div role="radiogroup" aria-label={t.joinRole} className="flex flex-wrap gap-x-8 gap-y-2">
                  {(["f", "m"] as const).map((g) => (
                    <label key={g} className="flex cursor-pointer items-center gap-2.5 py-1 text-[0.95rem] font-normal text-ink">
                      <input type="radio" name="gender" value={g} checked={gender === g} onChange={() => { setGender(g); setMyRole(g === "f" ? "femme" : "homme"); clear("role"); }} className="peer sr-only" />
                      <span aria-hidden="true" className="flex size-5 items-center justify-center rounded-full border-2 border-line-strong transition peer-checked:border-pistache peer-focus-visible:ring-2 peer-focus-visible:ring-pistache/40 [&>span]:scale-0 peer-checked:[&>span]:scale-100">
                        <span className="size-2.5 rounded-full bg-pistache transition-transform" />
                      </span>
                      {(g === "f" ? t.genderF : t.genderM).replace(/^\p{Extended_Pictographic}\s*/u, "")}
                    </label>
                  ))}
                </div>
                <Err text={errs.role} />
              </div>
            )}
            <label className={label}>{t.authPhone}<input name="phone" type="tel" required maxLength={24} dir="ltr" autoComplete="tel" placeholder="06 12 34 56 78" aria-invalid={!!errs.phone} value={phone} onChange={(e) => { setPhone(e.target.value); clear("phone"); }} className={field + bad(!!errs.phone)} /><Err text={errs.phone} /></label>
            <div>
              <label className={label}>
                {t.authPassword}
                <PasswordInput show={show} onToggle={() => setShow((v) => !v)} locale={locale} name="password" invalid={!!errs.password} required minLength={MIN} autoComplete="new-password" aria-describedby="pw-hint" value={password} onChange={(e) => { setPassword(e.target.value); clear("password"); }} />
              </label>
              <p id="pw-hint" className="mt-1 text-xs text-muted">{t.authPasswordHint}</p>
              <Err text={errs.password} />
            </div>
          </>
        ) : (
          <>
            <label className={label}>{t.authIdentifier}<input name="identifier" required maxLength={120} dir="ltr" autoComplete="username" aria-invalid={!!errs.identifier} value={identifier} onChange={(e) => { setIdentifier(e.target.value); clear("identifier"); }} className={field + bad(!!errs.identifier)} /><Err text={errs.identifier} /></label>
            <label className={label}>{t.authPassword}<PasswordInput show={show} onToggle={() => setShow((v) => !v)} locale={locale} name="password" invalid={!!errs.password} required autoComplete="current-password" value={password} onChange={(e) => { setPassword(e.target.value); clear("password"); }} /><Err text={errs.password} /></label>
            {/* En attendant la vraie réinitialisation : un message à l'équipe, sujet « Mon compte » déjà choisi. */}
            <a href={`/${locale}/contact?sujet=account`} className="-mt-1 justify-self-end text-sm font-semibold text-ink-soft underline-offset-4 hover:text-ink hover:underline">{t.authForgot}</a>
          </>
        )}
        {notice && tab === "login" && <p className="text-sm font-semibold text-ink-soft">{notice}</p>}
        {error && <p role="alert" className="text-sm font-semibold text-danger">{error}</p>}
        <button type="submit" disabled={pending} className={`btn btn-primary mt-1 w-full disabled:opacity-50 ${guide ? "anim-cta" : ""}`}>
          {pending ? "…" : tab === "signup" ? (stage === "email" ? t.authContinue : t.authSignupGo) : t.authLogin}
        </button>
        <p className="text-center text-sm text-muted">
          {tab === "signup" ? t.authHaveAccount : t.authNoAccount}{" "}
          <button type="button" onClick={() => { if (!tabs && !onDone) { router.push(tab === "signup" ? `/${locale}/connexion` : `/${locale}/moi`); return; } setTab(tab === "signup" ? "login" : "signup"); setError(null); setErrs({}); setNotice(null); }} className="font-semibold text-pistache underline-offset-4 hover:underline">
            {tab === "signup" ? t.authLogin : t.authSignup}
          </button>
        </p>
      </form>
    </div>
  );
}

const SHOW = { fr: ["Afficher", "Masquer"], en: ["Show", "Hide"], ar: ["إظهار", "إخفاء"] } as const;

/** Mot de passe avec « Afficher / Masquer » (remplace la répétition du mot de passe). */
function PasswordInput({ show, onToggle, locale, invalid, ...rest }: { show: boolean; onToggle: () => void; locale: Locale; invalid?: boolean } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <span className="relative mt-1 block">
      <input {...rest} type={show ? "text" : "password"} maxLength={100} aria-invalid={!!invalid} className={`${field} !mt-0 pe-24${bad(!!invalid)}`} />
      <button type="button" onClick={onToggle} aria-pressed={show} className="absolute inset-y-0 end-2 my-auto h-9 rounded-[var(--radius-small)] px-3 text-sm font-semibold text-muted hover:bg-sand hover:text-ink">
        {SHOW[locale][show ? 1 : 0]}
      </button>
    </span>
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
  const [current, setCurrent] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  // Changer le mot de passe ou l'e-mail d'un compte protégé demande le mot de passe actuel (vérifié par l'API).
  const needCurrent = user.hasPassword && (!!password || email.trim().toLowerCase() !== (user.email ?? "").trim().toLowerCase());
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
            const res = await updateAccountAction({ name, email, phone, password, currentPassword: needCurrent ? current : "" });
            if (res.ok) {
              setPassword("");
              setPassword2("");
              setCurrent("");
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
        {needCurrent && (
          <label className={label}>{t.authCurrentPassword}<input type="password" required maxLength={100} autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} className={field} /></label>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={pending} className="btn btn-primary">{t.accountSave}</button>
          {msg && <span role="status" className={`text-sm font-semibold ${msg.ok ? "text-brand" : "text-danger"}`}>{msg.text}</span>}
        </div>
      </form>
    </section>
  );
}
