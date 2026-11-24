import type { Locale } from "@mamanona/shared";
import type { Mail } from "../../common/mailer";

/**
 * E-mail « Mot de passe oublié », dans la langue de la page. Style clair (fond presque blanc, carte blanche à bord fin,
 * bandeau dégradé bleu → lavande, gros titre noir, bouton pilule bleu). Les images (logo, bandeau, icônes) sont des PNG/JPG
 * servis par le site (apps/web/public/email/) : le SVG ne s'affiche pas dans Gmail ni Outlook.
 */
const SITE = (process.env.PUBLIC_SITE_URL || "https://unkado.com").replace(/\/$/, "");
const IMG = `${SITE}/email`;

type Txt = {
  subject: string; preview: string; title: string; hello: (n: string) => string; body: string; cta: string;
  expireT: string; expire: string; safeT: string; safe: string; fallback: string; helpT: string; help: string; helpLink: string; why: string; tagline: string;
};
const T: Record<Locale, Txt> = {
  fr: {
    subject: "Ton lien pour choisir un nouveau mot de passe",
    preview: "Clique sur le bouton pour choisir un nouveau mot de passe. Le lien marche 30 minutes.",
    title: "Choisis un nouveau mot de passe",
    hello: (n) => `Bonjour ${n},`,
    body: "Tu as demandé à changer le mot de passe de ton compte unkado. Clique sur le bouton pour en choisir un nouveau.",
    cta: "Choisir un nouveau mot de passe",
    expireT: "Valable 30 minutes",
    expire: "Le lien ne marche qu'une seule fois.",
    safeT: "Ce n'est pas toi ?",
    safe: "Ignore simplement cet e-mail : ton mot de passe ne change pas.",
    fallback: "Le bouton ne marche pas ? Copie ce lien dans ton navigateur :",
    helpT: "Besoin d'aide ?",
    help: "Écris-nous, on te répond vite.",
    helpLink: "Nous contacter",
    why: "Tu reçois cet e-mail parce qu'une demande de nouveau mot de passe a été faite sur unkado.com.",
    tagline: "La liste de naissance simple, au Maroc.",
  },
  en: {
    subject: "Your link to choose a new password",
    preview: "Click the button to choose a new password. The link works for 30 minutes.",
    title: "Choose a new password",
    hello: (n) => `Hello ${n},`,
    body: "You asked to change the password of your unkado account. Click the button to choose a new one.",
    cta: "Choose a new password",
    expireT: "Valid for 30 minutes",
    expire: "The link works only once.",
    safeT: "Wasn't you?",
    safe: "Just ignore this email: your password stays the same.",
    fallback: "Button not working? Copy this link into your browser:",
    helpT: "Need help?",
    help: "Write to us, we answer quickly.",
    helpLink: "Contact us",
    why: "You get this email because a new password was requested on unkado.com.",
    tagline: "The simple baby registry, in Morocco.",
  },
  ar: {
    subject: "رابط اختيار كلمة مرور جديدة",
    preview: "اضغط على الزر لاختيار كلمة مرور جديدة. يعمل الرابط مدة 30 دقيقة.",
    title: "اختر كلمة مرور جديدة",
    hello: (n) => `مرحبًا ${n}،`,
    body: "طلبت تغيير كلمة مرور حسابك في unkado. اضغط على الزر لاختيار كلمة مرور جديدة.",
    cta: "اختيار كلمة مرور جديدة",
    expireT: "صالح مدة 30 دقيقة",
    expire: "يعمل الرابط مرة واحدة فقط.",
    safeT: "لست صاحب الطلب؟",
    safe: "تجاهل هذه الرسالة: كلمة المرور لن تتغيّر.",
    fallback: "الزر لا يعمل؟ انسخ هذا الرابط في متصفحك:",
    helpT: "تحتاج إلى مساعدة؟",
    help: "راسلنا، وسنجيبك بسرعة.",
    helpLink: "اتصل بنا",
    why: "وصلتك هذه الرسالة لأن طلبًا لكلمة مرور جديدة أُرسل من unkado.com.",
    tagline: "قائمة الولادة البسيطة، في المغرب.",
  },
};

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const SOCIAL = [
  { k: "instagram", href: "https://www.instagram.com/unkado.ma" },
  { k: "facebook", href: "https://www.facebook.com/unkado.ma" },
  { k: "linkedin", href: "https://www.linkedin.com/company/unkado" },
];

export function resetMail(lang: Locale, to: string, name: string, link: string): Mail {
  const t = T[lang];
  const rtl = lang === "ar";
  const dir = rtl ? "rtl" : "ltr";
  const align = rtl ? "right" : "left";
  const font = rtl ? "Tahoma,Arial,sans-serif" : "-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif";
  const first = name.trim().split(/\s+/)[0] || name;
  const text = [t.title, "", t.hello(first), "", t.body, "", link, "", `${t.expireT}. ${t.expire}`, `${t.safeT} ${t.safe}`, `${t.helpT} ${t.help} ${SITE}/${lang}/contact`, "", "unkado.com"].join("\n");
  const row = (icon: string, title: string, sub: string, link?: { href: string; label: string }) => `
<tr><td style="padding:0 0 14px 0"><table role="presentation" cellpadding="0" cellspacing="0" dir="${dir}"><tr>
<td valign="top" style="width:36px;padding-top:2px"><img src="${IMG}/${icon}.png" width="20" height="20" alt="" style="display:block;border:0"></td>
<td style="font-size:14px;line-height:1.5;color:#1f2430;text-align:${align}"><strong style="font-weight:600">${esc(title)}</strong><br><span style="color:#6b7280">${esc(sub)}</span>${link ? ` <a href="${link.href}" style="color:#2f7bf5;font-weight:600;text-decoration:none">${esc(link.label)}&nbsp;${rtl ? "&larr;" : "&rarr;"}</a>` : ""}</td>
</tr></table></td></tr>`;
  const social = SOCIAL.map((s) => `<a href="${s.href}" style="display:inline-block;margin:0 8px"><img src="${IMG}/${s.k}.png" width="20" height="20" alt="${s.k}" style="display:block;border:0"></a>`).join("");
  const html = `<!doctype html><html lang="${lang}" dir="${dir}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(t.subject)}</title>
<style>@media only screen and (max-width:600px){.wrap{padding:24px 0 !important}.bg{background:#ffffff !important}.card{border:0 !important;border-radius:0 !important}.ban{border-radius:0 !important}.pad{padding-left:20px !important;padding-right:20px !important}}</style></head>
<body class="bg" style="margin:0;padding:0;background:#f8f7fa;font-family:${font};color:#1f2430;-webkit-font-smoothing:antialiased">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(t.preview)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="bg" style="background:#f8f7fa"><tr><td align="center" class="wrap" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px">
<tr><td align="center" style="padding:0 0 20px 0"><a href="${SITE}" style="display:inline-block"><img src="${IMG}/logo.png" width="110" height="22" alt="unkado" style="display:block;border:0"></a></td></tr>
<tr><td class="card" style="background:#ffffff;border:1px solid #ecebf0;border-radius:20px;overflow:hidden">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr><td><img src="${IMG}/bandeau-mot-de-passe.gif" width="520" alt="" class="ban" style="display:block;width:100%;max-width:520px;height:auto;border:0;border-radius:20px 20px 0 0"></td></tr>
<tr><td dir="${dir}" class="pad" style="padding:32px 32px 8px 32px;text-align:${align}">
<h1 style="margin:0 0 16px 0;font-size:26px;line-height:1.25;font-weight:600;letter-spacing:-0.3px;color:#0d0d0d">${esc(t.title)}</h1>
<p style="margin:0 0 6px 0;font-size:16px;line-height:1.6;color:#1f2430">${esc(t.hello(first))}</p>
<p style="margin:0 0 28px 0;font-size:16px;line-height:1.6;color:#4b5160">${esc(t.body)}</p>
<table role="presentation" cellpadding="0" cellspacing="0" dir="${dir}"><tr><td style="border-radius:999px;background:#2f7bf5">
<a href="${esc(link)}" style="display:inline-block;padding:15px 28px;font-size:16px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:999px">${esc(t.cta)}&nbsp;&nbsp;${rtl ? "&larr;" : "&rarr;"}</a></td></tr></table>
</td></tr>
<tr><td dir="${dir}" class="pad" style="padding:28px 32px 4px 32px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #ecebf0"><tr><td style="height:24px;line-height:24px">&nbsp;</td></tr>
${row("clock", t.expireT, t.expire)}${row("shield", t.safeT, t.safe)}${row("help", t.helpT, t.help, { href: `${SITE}/${lang}/contact`, label: t.helpLink })}
</table></td></tr>
<tr><td dir="${dir}" class="pad" style="padding:8px 32px 32px 32px;text-align:${align}">
<div style="background:#f8f7fa;border-radius:12px;padding:14px 16px;font-size:12px;line-height:1.5;color:#6b7280">${esc(t.fallback)}<br><a href="${esc(link)}" style="color:#2f7bf5;word-break:break-all;text-decoration:none" dir="ltr">${esc(link)}</a></div>
</td></tr>
</table></td></tr>
<tr><td align="center" style="padding:28px 16px 8px 16px">${social}</td></tr>
<tr><td align="center" dir="${dir}" style="padding:4px 24px 0 24px;font-size:12px;line-height:1.6;color:#8a8f9c">${esc(t.tagline)}<br>${esc(t.why)}<br><a href="${SITE}" style="color:#8a8f9c">unkado.com</a></td></tr>
</table></td></tr></table></body></html>`;
  return { to, subject: t.subject, text, html };
}
