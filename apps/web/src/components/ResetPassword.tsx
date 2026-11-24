import { useEffect, useState } from "react";
import type { Locale } from "@mamanona/shared";
import { forgotAction, resetAction, resetCheckAction } from "@/lib/actions";

const field = "mt-1 block w-full rounded-[var(--radius-control)] border-2 border-line bg-surface px-4 py-2.5 text-base font-normal";
const label = "text-sm font-semibold";

const T = {
  fr: {
    askIntro: "Entre l'e-mail de ton compte.\nOn t'envoie un lien pour choisir un nouveau mot de passe.",
    email: "Email", send: "Envoyer le lien",
    sent: "C'est envoyé. Si un compte existe avec cet e-mail, tu vas recevoir un lien dans quelques minutes. Pense à regarder dans les spams.",
    newIntro: "Choisis ton nouveau mot de passe.", password: "Nouveau mot de passe", hint: "8 caractères minimum.", save: "Enregistrer et me connecter",
    short: "8 caractères minimum.", emailBad: "Cet e-mail n'est pas valide.",
    expired: "Ce lien ne marche plus (30 minutes passées, ou déjà utilisé). Demande un nouveau lien.", again: "Demander un nouveau lien",
    error: "Ça n'a pas marché. Réessaie dans un instant.", back: "Retour à la connexion", show: "Afficher", hide: "Masquer",
  },
  en: {
    askIntro: "Enter your account email.\nWe'll send you a link to choose a new password.",
    email: "Email", send: "Send the link",
    sent: "Sent. If an account exists with this email, you'll get a link in a few minutes. Check your spam folder too.",
    newIntro: "Choose your new password.", password: "New password", hint: "At least 8 characters.", save: "Save and sign in",
    short: "At least 8 characters.", emailBad: "This email isn't valid.",
    expired: "This link no longer works (30 minutes passed, or already used). Ask for a new link.", again: "Ask for a new link",
    error: "That didn't work. Try again in a moment.", back: "Back to sign in", show: "Show", hide: "Hide",
  },
  ar: {
    askIntro: "أدخل البريد الإلكتروني لحسابك.\nسنرسل إليك رابطًا لاختيار كلمة مرور جديدة.",
    email: "البريد الإلكتروني", send: "أرسل الرابط",
    sent: "تم الإرسال. إن كان هناك حساب بهذا البريد، فسيصلك رابط خلال دقائق. تفقّد مجلد الرسائل غير المرغوب فيها أيضًا.",
    newIntro: "اختر كلمة مرورك الجديدة.", password: "كلمة المرور الجديدة", hint: "8 أحرف على الأقل.", save: "احفظ وسجّل دخولي",
    short: "8 أحرف على الأقل.", emailBad: "هذا البريد غير صالح.",
    expired: "هذا الرابط لم يعد صالحًا (مرّت 30 دقيقة أو استُعمل من قبل). اطلب رابطًا جديدًا.", again: "اطلب رابطًا جديدًا",
    error: "لم تنجح العملية. أعد المحاولة بعد قليل.", back: "العودة إلى تسجيل الدخول", show: "إظهار", hide: "إخفاء",
  },
} as const;

/** Page « Mot de passe oublié » : sans lien, on demande l'e-mail ; avec le lien reçu (?t=), on choisit le nouveau mot de passe. */
export function ResetPassword({ locale, token }: { locale: Locale; token: string | null }) {
  const t = T[locale];
  const [state, setState] = useState<"ask" | "sent" | "checking" | "new" | "expired">(token ? "checking" : "ask");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!token) return;
    resetCheckAction(token).then((r) => setState(r.ok ? "new" : "expired"));
  }, [token]);

  const ask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError(t.emailBad);
    setPending(true); setError(null);
    const r = await forgotAction(email.trim(), locale);
    setPending(false);
    if (r.ok) setState("sent"); else setError(t.error);
  };
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) return setError(t.short);
    setPending(true); setError(null);
    const r = await resetAction(token!, password);
    if (r.ok) { location.href = `/${locale}`; return; }
    setPending(false);
    if (r.reason === "expired") setState("expired"); else setError(t.error);
  };

  const card = "rounded-[var(--radius-card)] bg-surface p-5 sm:p-6";
  const intro = state === "new" ? t.newIntro : state === "ask" ? t.askIntro : null;
  return (
    <div className="flex min-h-[calc(100dvh-3.5rem)] items-center justify-center px-4 py-4 lg:min-h-[calc(100dvh-4rem)]">
      <div className="w-full max-w-md">
        {intro && <p className="mb-4 whitespace-pre-line text-center text-ink-soft">{intro}</p>}
        <div className={card}>
          {state === "checking" && <p className="text-center text-muted">…</p>}
          {state === "ask" && (
            <form onSubmit={ask} noValidate className="grid gap-3">
              <label className={label}>{t.email}<input type="email" dir="ltr" autoComplete="email" required maxLength={120} value={email} onChange={(e) => { setEmail(e.target.value); setError(null); }} className={field} /></label>
              {error && <p role="alert" className="text-sm font-semibold text-danger">{error}</p>}
              <button type="submit" disabled={pending} className="btn btn-primary mt-1 w-full disabled:opacity-50">{pending ? "…" : t.send}</button>
            </form>
          )}
          {state === "sent" && <p role="status" className="leading-relaxed text-ink-soft">{t.sent}</p>}
          {state === "new" && (
            <form onSubmit={save} noValidate className="grid gap-3">
              <label className={label}>{t.password}
                <span className="relative mt-1 block">
                  <input type={show ? "text" : "password"} autoComplete="new-password" required minLength={8} maxLength={100} value={password} onChange={(e) => { setPassword(e.target.value); setError(null); }} className={field.replace("mt-1 ", "") + " pe-24"} />
                  <button type="button" onClick={() => setShow((v) => !v)} className="absolute inset-y-0 end-0 px-4 text-sm font-semibold text-ink-soft hover:text-ink">{show ? t.hide : t.show}</button>
                </span>
              </label>
              <p className="-mt-1 text-xs text-muted">{t.hint}</p>
              {error && <p role="alert" className="text-sm font-semibold text-danger">{error}</p>}
              <button type="submit" disabled={pending} className="btn btn-primary mt-1 w-full disabled:opacity-50">{pending ? "…" : t.save}</button>
            </form>
          )}
          {state === "expired" && (
            <div className="grid gap-4">
              <p role="alert" className="leading-relaxed text-ink-soft">{t.expired}</p>
              <a href={`/${locale}/mot-de-passe`} className="btn btn-primary w-full">{t.again}</a>
            </div>
          )}
        </div>
        <p className="mt-4 text-center text-sm"><a href={`/${locale}/connexion`} className="font-semibold text-ink-soft underline-offset-4 hover:text-ink hover:underline">{t.back}</a></p>
      </div>
    </div>
  );
}
