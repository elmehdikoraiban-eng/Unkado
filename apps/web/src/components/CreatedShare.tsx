import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { fill } from "@/lib/i18n/messages";
import type { Locale } from "@mamanona/shared";

/**
 * Écran « Ta liste est créée » montré une seule fois, juste après la création (El Mehdi, 2026-11-23).
 * Beaucoup créaient leur liste sans jamais l'envoyer : un seul bouton WhatsApp, un message doux qu'elle peut modifier,
 * et l'idée de commencer par une seule personne.
 */
const T = {
  title: { fr: "Ta liste est créée !", en: "Your list is created!", ar: "تم إنشاء قائمتك!" },
  sub: {
    fr: "Dernière étape : envoie-la à tes proches. Commence par une seule personne, ta mère ou ta sœur.",
    en: "Last step: send it to your loved ones. Start with just one person, your mother or your sister.",
    ar: "الخطوة الأخيرة: أرسليها إلى أقاربك. ابدئي بشخص واحد، أمّك أو أختك.",
  },
  yours: { fr: "Ton message", en: "Your message", ar: "رسالتك" },
  edit: { fr: "Modifier le message", en: "Edit the message", ar: "تعديل الرسالة" },
  done: { fr: "Terminé", en: "Done", ar: "تم" },
  send: { fr: "Envoyer sur WhatsApp", en: "Send on WhatsApp", ar: "إرسال عبر واتساب" },
  later: { fr: "Plus tard", en: "Later", ar: "لاحقًا" },
  baby: {
    fr: "Salam 🤍 Pour éviter les doublons, j'ai noté ce qui manque pour l'arrivée de {name}. Si tu veux faire un cadeau, tu peux choisir ici :",
    en: "Hi 🤍 To avoid duplicates, I've noted what's still needed for {name}'s arrival. If you'd like to give a gift, you can pick it here:",
    ar: "السلام عليكم 🤍 تجنّبًا لتكرار الهدايا، دوّنتُ ما ينقص لاستقبال {name}. إن رغبتَ في تقديم هدية، يمكنك الاختيار من هنا:",
  },
  other: {
    fr: "Salam 🤍 Pour éviter les doublons, j'ai noté quelques idées de cadeaux pour {name}. Si tu veux faire un cadeau, tu peux choisir ici :",
    en: "Hi 🤍 To avoid duplicates, I've noted a few gift ideas for {name}. If you'd like to give a gift, you can pick it here:",
    ar: "السلام عليكم 🤍 تجنّبًا لتكرار الهدايا، دوّنتُ بعض أفكار الهدايا لـ{name}. إن رغبتَ في تقديم هدية، يمكنك الاختيار من هنا:",
  },
  code: { fr: "Code : {code}", en: "Code: {code}", ar: "الرمز: {code}" },
};

export function CreatedShare({ locale, name, url, password, baby, onClose, onSent }: { locale: Locale; name: string; url: string; password: string | null; baby: boolean; onClose: () => void; onSent: () => void }) {
  const intro = fill((baby ? T.baby : T.other)[locale], { name });
  const [text, setText] = useState(intro);
  const [editing, setEditing] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null);
  const tail = `${url}${password ? `\n${fill(T.code[locale], { code: password })}` : ""}`;
  useEffect(() => { document.body.style.overflow = "hidden"; return () => { document.body.style.overflow = ""; }; }, []);
  useEffect(() => { if (editing) box.current?.focus(); }, [editing]);
  const send = () => {
    const message = `${text.trim()}\n${tail}`;
    (window as { unTrack?: (k: string, l?: string, h?: string) => void }).unTrack?.("share", "whatsapp-creee", url);
    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, "_blank", "noopener");
    onSent();
  };
  return createPortal(
    <div role="dialog" aria-modal="true" aria-labelledby="created-title" className="fixed inset-0 z-[60] overflow-y-auto bg-canvas">
      <div className="mx-auto flex min-h-full max-w-md flex-col items-center px-5 pb-6 pt-14 text-center">
        <div className="text-5xl leading-none" aria-hidden="true">🎉</div>
        <h2 id="created-title" className="page-title mt-4">{T.title[locale]}</h2>
        <p className="page-sub max-w-xs">{T.sub[locale]}</p>
        <div className="mt-6 w-full rounded-2xl rounded-es-md bg-[#e7f6dd] px-4 py-3.5 text-start text-[0.95rem] leading-relaxed text-ink shadow-sm">
          <div className="mb-1.5 text-xs font-semibold text-[#5b6b52]">{T.yours[locale]}</div>
          {editing ? (
            <textarea ref={box} value={text} onChange={(e) => setText(e.target.value)} rows={5}
              className="w-full resize-none rounded-lg border border-line bg-white p-2 text-base leading-relaxed outline-none focus:border-pistache" />
          ) : (
            <p className="whitespace-pre-line">{text}</p>
          )}
          <p className="whitespace-pre-line break-all"><span className="text-pistache">{url}</span>{password ? `\n${fill(T.code[locale], { code: password })}` : ""}</p>
        </div>
        <button type="button" onClick={() => setEditing((e) => !e)} className="mt-2 text-sm font-semibold text-pistache hover:underline">
          {editing ? `✓ ${T.done[locale]}` : `✏️ ${T.edit[locale]}`}
        </button>
        <div className="min-h-8 flex-1" />
        <button type="button" onClick={send} disabled={!url || !text.trim()} className="btn btn-primary anim-logo w-full py-3.5 text-[1.05rem] disabled:opacity-50">{T.send[locale]}</button>
        <button type="button" onClick={onClose} className="mt-3 py-1 text-[0.95rem] text-muted hover:text-ink">{T.later[locale]}</button>
      </div>
    </div>,
    document.body,
  );
}
