import type { Locale } from "@mamanona/shared";
import type { Mail } from "../../common/mailer";

/** E-mail « Mot de passe oublié », dans la langue de la page, sobre (logo texte, bouton bleu). */
const T: Record<Locale, { subject: string; hello: (n: string) => string; body: string; cta: string; expire: string; ignore: string }> = {
  fr: {
    subject: "Ton lien pour choisir un nouveau mot de passe",
    hello: (n) => `Bonjour ${n},`,
    body: "Tu as demandé à changer le mot de passe de ton compte unkado. Clique sur le bouton pour en choisir un nouveau.",
    cta: "Choisir un nouveau mot de passe",
    expire: "Ce lien marche pendant 30 minutes, une seule fois.",
    ignore: "Si ce n'est pas toi, ignore simplement cet e-mail : ton mot de passe ne change pas.",
  },
  en: {
    subject: "Your link to choose a new password",
    hello: (n) => `Hello ${n},`,
    body: "You asked to change the password of your unkado account. Click the button to choose a new one.",
    cta: "Choose a new password",
    expire: "This link works for 30 minutes, only once.",
    ignore: "If this wasn't you, just ignore this email: your password stays the same.",
  },
  ar: {
    subject: "رابط اختيار كلمة مرور جديدة",
    hello: (n) => `مرحبًا ${n}،`,
    body: "طلبت تغيير كلمة مرور حسابك في unkado. اضغط على الزر لاختيار كلمة مرور جديدة.",
    cta: "اختيار كلمة مرور جديدة",
    expire: "يعمل هذا الرابط مدة 30 دقيقة، ولمرة واحدة فقط.",
    ignore: "إن لم تكن صاحب الطلب، فتجاهل هذه الرسالة: كلمة المرور لن تتغيّر.",
  },
};

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function resetMail(lang: Locale, to: string, name: string, link: string): Mail {
  const t = T[lang];
  const dir = lang === "ar" ? "rtl" : "ltr";
  const first = name.trim().split(/\s+/)[0] || name;
  const text = [t.hello(first), "", t.body, "", link, "", t.expire, t.ignore, "", "unkado.com"].join("\n");
  const html = `<!doctype html><html lang="${lang}" dir="${dir}"><body style="margin:0;background:#f6f7f9;font-family:Arial,Helvetica,sans-serif;color:#1f2430">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:16px;padding:32px" dir="${dir}">
<tr><td style="font-size:28px;font-weight:700;color:#2f7bf5;padding-bottom:24px">unkado</td></tr>
<tr><td style="font-size:16px;line-height:1.6;padding-bottom:12px">${esc(t.hello(first))}</td></tr>
<tr><td style="font-size:16px;line-height:1.6;padding-bottom:24px">${esc(t.body)}</td></tr>
<tr><td style="padding-bottom:24px"><a href="${esc(link)}" style="display:inline-block;background:#2f7bf5;color:#ffffff;text-decoration:none;font-weight:600;font-size:16px;padding:14px 24px;border-radius:999px">${esc(t.cta)}</a></td></tr>
<tr><td style="font-size:13px;line-height:1.6;color:#6b7280">${esc(t.expire)}<br>${esc(t.ignore)}</td></tr>
</table></td></tr></table></body></html>`;
  return { to, subject: t.subject, text, html };
}
