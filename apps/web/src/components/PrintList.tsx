import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import QRCode from "qrcode";
import { formatMad, type Locale } from "@mamanona/shared";
import { LOGO_REST, LOGO_U } from "@/components/Logo";

/**
 * Liste à imprimer ou à enregistrer en PDF (2026-11-24, demande d'El Mehdi) : même design épuré que la checklist PDF,
 * avec un QR code qui ouvre la liste (code compris dans le lien) et le code écrit en clair.
 * Rendu dans <body> et visible seulement à l'impression (voir .print-root dans globals.css).
 */
export type PrintGroup = { title: string; items: { key: string; name: string; qty: number; price: number; taken: boolean }[] };

const T = {
  title: { fr: "La liste de {name}", en: "{name}'s list", ar: "قائمة {name}" },
  scan: { fr: "Scanne pour ouvrir la liste et offrir un cadeau", en: "Scan to open the list and give a gift", ar: "امسح الرمز لفتح القائمة وتقديم هدية" },
  code: { fr: "Code de la liste", en: "List code", ar: "رمز القائمة" },
  taken: { fr: "déjà offert", en: "already given", ar: "تم إهداؤه" },
  cta: { fr: "Fais ta liste gratuite sur unkado.com", en: "Make your free list on unkado.com", ar: "أنشئي قائمتك مجانًا على unkado.com" },
} as const;

export function PrintList({ locale, name, url, password, groups, onDone }: { locale: Locale; name: string; url: string; password: string | null; groups: PrintGroup[]; onDone: () => void }) {
  const [qr, setQr] = useState("");
  useEffect(() => {
    let off = false;
    QRCode.toString(url, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#0d0d0d", light: "#ffffff" } }).then((s) => { if (!off) setQr(s); });
    return () => { off = true; };
  }, [url]);
  // Le QR prêt, on ouvre la fenêtre d'impression (« Enregistrer en PDF ») puis on retire la feuille.
  useEffect(() => {
    if (!qr) return;
    const done = () => onDone();
    window.addEventListener("afterprint", done, { once: true });
    const id = window.setTimeout(() => window.print(), 80);
    return () => { window.clearTimeout(id); window.removeEventListener("afterprint", done); };
  }, [qr, onDone]);
  const ar = locale === "ar";
  const short = url.replace(/^https?:\/\//, "").replace(/#.*$/, "");
  return createPortal(
    <div className="print-root" dir={ar ? "rtl" : "ltr"} lang={locale}>
      <div className="ps-head">
        <svg className="ps-logo" viewBox="31 -757 3825 773" aria-hidden="true"><path d={LOGO_U} /><path d={LOGO_REST} /></svg>
      </div>
      <div className="ps-top">
        <h1 className="ps-title">{T.title[locale].replace("{name}", name)}</h1>
        <div className="ps-qr">
          <div className="ps-qr-img" dangerouslySetInnerHTML={{ __html: qr }} />
          <p className="ps-scan">{T.scan[locale]}</p>
          {password && <p className="ps-code">{T.code[locale]} : <b dir="ltr">{password}</b></p>}
          <p className="ps-url" dir="ltr">{short}</p>
        </div>
      </div>
      <div className="ps-grid">
        {groups.map((g, gi) => (
          <section key={gi} className="ps-group">
            {g.title && <h2>{g.title}</h2>}
            {g.items.map((i) => (
              <div key={i.key} className={`ps-row ${i.taken ? "ps-taken" : ""}`}>
                <span className="ps-box">{i.taken ? "✓" : ""}</span>
                <span className="ps-name">{i.name}</span>
                <span className="ps-qty">{i.qty > 1 ? `× ${i.qty}` : ""}</span>
                <span className="ps-price">{i.taken ? T.taken[locale] : i.price > 0 ? formatMad(i.qty * i.price, locale) : ""}</span>
              </div>
            ))}
          </section>
        ))}
      </div>
      <p className="ps-cta">{T.cta[locale]}</p>
    </div>,
    document.body,
  );
}
