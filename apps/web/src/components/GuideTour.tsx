import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { SALES } from "@mamanona/shared";
import { createPortal } from "react-dom";
import type { Locale } from "@mamanona/shared";

/**
 * Guide de la plateforme : 5 bulles, une par grande zone (nouvelle liste, boutique, panier, compte, idées de cadeaux).
 * Le reste de l'écran s'assombrit, la bulle arrive avec un petit rebond et un « pop » joué par le navigateur (Web Audio).
 * Montré une seule fois, après la création de sa première liste ; « Revoir le guide » dans le menu du compte le relance (événement mn:guide).
 * Darija au masculin, comme dans l'espace connecté.
 */
type StepId = "new" | "shop" | "cart" | "account" | "ideas" | "menu";
const TEXT: Record<StepId, { title: Record<Locale, string>; text: Record<Locale, string> }> = {
  new: {
    title: { fr: "Crée ta liste", en: "Create your list", ar: "صاوب الليستة ديالك" },
    text: { fr: "Choisis un sujet et réponds à quelques questions : ta liste de cadeaux est prête. Tu la partages ensuite sur WhatsApp.", en: "Pick a topic and answer a few questions: your gift list is ready. Then share it on WhatsApp.", ar: "ختار موضوع و جاوب على شي أسئلة و الليستة ديال الهدايا كتوجد. من بعد بارطاجيها فواتساب." },
  },
  shop: {
    title: { fr: "Acheter pour moi", en: "Buy for myself", ar: "شري لراسي" },
    text: { fr: "Achète pour toi, sans liste. Livraison gratuite dès 399 DH.", en: "Buy for yourself, no list needed. Free delivery from 399 DH.", ar: "شري لراسك بلا ليستة. التوصيل فابور من 399 درهم." },
  },
  cart: {
    title: { fr: "Ton panier", en: "Your cart", ar: "السلة ديالك" },
    text: { fr: "Les cadeaux réservés et tes achats, payés en une seule fois.", en: "Reserved gifts and your purchases, paid in one go.", ar: "الهدايا لي حجزتي و المشتريات ديالك، كتخلصهم مرة وحدة." },
  },
  account: {
    title: { fr: "Ton compte", en: "Your account", ar: "الحساب ديالك" },
    text: { fr: "Ton profil et ton historique d'achats sont ici.", en: "Your profile and purchase history are here.", ar: "البروفيل و تاريخ المشتريات ديالك هنا." },
  },
  ideas: {
    title: { fr: "Idées de cadeaux", en: "Gift ideas", ar: "أفكار ديال الهدايا" },
    text: { fr: "Des idées pour chaque occasion quand tu ne sais pas quoi offrir.", en: "Ideas for every occasion when you don't know what to give.", ar: "أفكار لكل مناسبة ملي ما كتعرفش أش تهدي." },
  },
  menu: {
    title: { fr: "Le menu", en: "The menu", ar: "القائمة" },
    // MVP sans vente : plus de boutique dans le menu.
    text: SALES
      ? { fr: "Ici : la boutique, tes listes et les idées de cadeaux.", en: "Here: the shop, your lists and gift ideas.", ar: "هنا: المحل، الليستات ديالك و أفكار الهدايا." }
      : { fr: "Ici : tes listes et les idées de cadeaux.", en: "Here: your lists and gift ideas.", ar: "هنا: الليستات ديالك و أفكار الهدايا." },
  },
};
const UI = {
  of: { fr: "{n} sur {t}", en: "{n} of {t}", ar: "{n} من {t}" },
  next: { fr: "Suivant", en: "Next", ar: "التالي" },
  done: { fr: "C'est parti", en: "Let's go", ar: "يلاه" },
  skip: { fr: "Passer", en: "Skip", ar: "دوز" },
} as const;
const ORDER: StepId[] = ["new", "shop", "cart", "account", "ideas"];
const KEY = "mn_guide_v1";

const visible = (el: Element | null): el is HTMLElement => {
  if (!(el instanceof HTMLElement)) return false;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && el.offsetParent !== null;
};
const find = (id: StepId) => [...document.querySelectorAll(`[data-tour="${id}"]`)].find(visible) ?? null;

/** Étapes de cette page : une zone cachée (barre de gauche fermée sur mobile) devient une seule étape « Le menu ». */
function plan(): StepId[] {
  const out: StepId[] = [];
  for (const id of ORDER) {
    if (find(id)) out.push(id);
    else if (find("menu") && !out.includes("menu")) out.push("menu");
  }
  return out;
}

let audio: AudioContext | null = null;
/** Petit « pop » doux, sans fichier : une note qui monte vite et s'éteint. */
function pop() {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    audio ??= new Ctx();
    void audio.resume();
    const t = audio.currentTime;
    const o = audio.createOscillator();
    const g = audio.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(480, t);
    o.frequency.exponentialRampToValueAtTime(1050, t + 0.07);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.16, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    o.connect(g).connect(audio.destination);
    o.start(t);
    o.stop(t + 0.18);
  } catch {
    /* pas de son : tant pis */
  }
}

export function GuideTour({ locale, auto = true }: { locale: Locale; auto?: boolean }) {
  const [steps, setSteps] = useState<StepId[] | null>(null);
  const [i, setI] = useState(0);
  const [box, setBox] = useState<{ hole: DOMRect; side: "end" | "below"; x: number; y: number; arrow: number } | null>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const nextBtn = useRef<HTMLButtonElement>(null);

  const start = useCallback(() => {
    const s = plan();
    if (!s.length) return;
    setSteps(s);
    setI(0);
  }, []);
  const stop = useCallback(() => {
    setSteps(null);
    setBox(null);
    try { localStorage.setItem(KEY, "done"); } catch { /* navigation privée */ }
  }, []);

  // Première visite après la création de sa première liste : le guide part tout seul, une fois la page posée.
  // Pas pendant une fenêtre (réservation, paiement) ; une invitée sans liste à elle ne le voit pas.
  useEffect(() => {
    let seen = "done";
    try { seen = localStorage.getItem(KEY) ?? ""; } catch { /* rien */ }
    const t = seen || !auto ? 0 : window.setTimeout(() => { if (!document.querySelector('[role="dialog"][aria-modal="true"]')) start(); }, 1200);
    const again = () => start();
    window.addEventListener("mn:guide", again);
    return () => { window.clearTimeout(t); window.removeEventListener("mn:guide", again); };
  }, [start, auto]);

  const id = steps?.[i];
  // Place la bulle : à côté de la zone (barre de gauche sur ordinateur), sinon dessous, toujours dans l'écran.
  const place = useCallback(() => {
    if (!id) return;
    const el = find(id);
    if (!el) return;
    const r = el.getBoundingClientRect();
    const W = Math.min(320, window.innerWidth - 24);
    const H = bubble.current?.offsetHeight ?? 180;
    const rtl = document.documentElement.dir === "rtl";
    const roomEnd = rtl ? r.left : window.innerWidth - r.right;
    if (roomEnd > W + 32 && r.height < 120) {
      const x = rtl ? r.left - 18 - W : r.right + 18;
      const y = Math.max(12, Math.min(r.top - 8, window.innerHeight - H - 12));
      setBox({ hole: r, side: "end", x, y, arrow: r.top + r.height / 2 - y });
    } else {
      const cx = r.left + r.width / 2;
      const x = Math.max(12, Math.min(cx - W + 40, window.innerWidth - W - 12));
      const below = r.bottom + 16 + H < window.innerHeight;
      const y = below ? r.bottom + 16 : Math.max(12, r.top - 16 - H);
      setBox({ hole: r, side: "below", x, y, arrow: cx - x });
    }
  }, [id]);

  useLayoutEffect(() => {
    if (!id) return;
    const el = find(id);
    el?.scrollIntoView({ block: "nearest" });
    place();
    pop();
    const raf = requestAnimationFrame(place);
    nextBtn.current?.focus({ preventScroll: true });
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") stop(); };
    document.addEventListener("keydown", esc);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", place); window.removeEventListener("scroll", place, true); document.removeEventListener("keydown", esc); };
  }, [id, place, stop]);

  if (!steps || !id || typeof document === "undefined") return null;
  const last = i === steps.length - 1;
  const W = Math.min(320, typeof window === "undefined" ? 320 : window.innerWidth - 24);
  const h = box?.hole;
  return createPortal(
    <div className="fixed inset-0 z-[80]" role="dialog" aria-modal="true" aria-label={TEXT[id].title[locale]}>
      {/* Tout l'écran s'assombrit sauf la zone expliquée. */}
      {h && <div className="pointer-events-none fixed rounded-xl transition-all duration-300" style={{ left: h.left - 6, top: h.top - 6, width: h.width + 12, height: h.height + 12, boxShadow: "0 0 0 9999px rgb(20 24 32 / 0.45)" }} />}
      <div ref={bubble} key={id} style={{ left: box?.x ?? -9999, top: box?.y ?? 0, width: W }}
        className="guide-pop fixed rounded-2xl bg-surface p-[18px] shadow-[0_12px_40px_rgb(0_0_0/0.18)]">
        {box && (
          <span aria-hidden="true" className="absolute size-3.5 rotate-45 bg-surface"
            style={box.side === "end" ? { insetInlineStart: -7, top: Math.max(14, Math.min(box.arrow - 7, 120)) } : { top: box.y > h!.top ? -7 : undefined, bottom: box.y > h!.top ? undefined : -7, left: Math.max(16, Math.min(box.arrow - 7, W - 30)) }} />
        )}
        <p className="relative text-xs font-semibold text-muted">{UI.of[locale].replace("{n}", String(i + 1)).replace("{t}", String(steps.length))}</p>
        <p className="relative mt-1 text-[17px] font-semibold text-ink">{TEXT[id].title[locale]}</p>
        <p className="relative mt-1.5 text-sm leading-relaxed text-ink-soft">{TEXT[id].text[locale]}</p>
        <div className="relative mt-4 flex items-center justify-between gap-3">
          <span className="flex gap-1.5" aria-hidden="true">
            {steps.map((s, n) => <i key={s} className={`h-1.5 rounded-full transition-all ${n === i ? "w-4 bg-ink" : "w-1.5 bg-line-strong"}`} />)}
          </span>
          <span className="flex items-center gap-3">
            {!last && <button type="button" onClick={stop} className="text-[13px] font-semibold text-muted hover:text-ink">{UI.skip[locale]}</button>}
            <button ref={nextBtn} type="button" onClick={() => (last ? stop() : setI(i + 1))} className="anim-press rounded-full bg-ink px-4 py-2 text-sm font-semibold text-canvas">
              {last ? UI.done[locale] : UI.next[locale]}
            </button>
          </span>
        </div>
      </div>
    </div>,
    document.body,
  );
}
