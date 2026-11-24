import { createTransport, type Transporter } from "nodemailer";

/**
 * Envoi d'e-mails par le SMTP de la boîte Hostinger d'unkado (variables Vercel SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS).
 * SMTP_FROM (facultatif) : adresse visible par le client si elle diffère de l'identifiant (ex. Gmail qui envoie « en tant que » auth@unkado.com).
 * Sans ces variables (développement, tests), rien ne part : on renvoie false et le message est seulement journalisé.
 */
export type Mail = { to: string; subject: string; text: string; html: string };

let transport: Transporter | null | undefined;
function smtp(): Transporter | null {
  if (transport !== undefined) return transport;
  // Espaces ou retours à la ligne copiés par erreur dans Vercel : retirés (sinon « 535 Authentication failed »).
  const [SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS] = ["SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASS"].map((k) => process.env[k]?.trim());
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) return (transport = null);
  const port = Number(SMTP_PORT || 465);
  transport = createTransport({ host: SMTP_HOST, port, secure: port === 465, auth: { user: SMTP_USER, pass: SMTP_PASS } });
  return transport;
}

/** Dernier e-mail « envoyé » sans SMTP, pour les tests. */
export const outbox: Mail[] = [];

/** Envoie l'e-mail ; renvoie l'erreur (texte court) si ça n'a pas marché, null sinon. */
export async function deliver(mail: Mail): Promise<string | null> {
  const t = smtp();
  if (!t) {
    outbox.push(mail);
    if (outbox.length > 20) outbox.shift();
    console.warn(`[mail] SMTP non configuré, e-mail non envoyé : « ${mail.subject} »`);
    return "SMTP non configuré";
  }
  try {
    await t.sendMail({ from: { name: "unkado", address: (process.env.SMTP_FROM || process.env.SMTP_USER)!.trim() }, to: mail.to, subject: mail.subject, text: mail.text, html: mail.html });
    return null;
  } catch (e) {
    const err = (e as Error).message;
    console.error("[mail] échec de l'envoi :", err);
    return err.slice(0, 300);
  }
}

export async function sendMail(mail: Mail): Promise<boolean> {
  return (await deliver(mail)) === null;
}
