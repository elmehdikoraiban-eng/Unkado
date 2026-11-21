import type React from "react";
import Link from "@/components/Link";
import { OCCASIONS, occasionHref, type Locale } from "@mamanona/shared";
import { OCC_KEY } from "@/lib/occasions";

const TEXT = {
  title: { fr: "Qu’est-ce qu’on fête ?", en: "What are we celebrating?", ar: "شنو كنحتافلو؟" },
  subtitle: {
    fr: "Crée ta liste de cadeaux, partage-la en story ou sur WhatsApp : tes proches t’offrent ce que tu veux vraiment.",
    en: "Make your gift list, share it in a story or on WhatsApp: your loved ones give you what you really want.",
    ar: "ديري الليستة ديال الهدايا، بارطاجيها فالستوري ولا فالواتساب: الحباب يهديو ليك اللي بغيتي بصح.",
  },
  tuto: { fr: "Voir comment ça marche", en: "See how it works", ar: "شوف كيفاش خدام" },
  tutoTitle: { fr: "Comment ça marche", en: "How it works", ar: "كيفاش خدام" },
  close: { fr: "Fermer", en: "Close", ar: "سد" },
} as const;

/** Vidéo tutoriel (45 s, vrai enregistrement du site avec la voix off dans la langue de la page : liste créée, partagée, cadeau réservé par un proche) : ouverte par le bouton « Voir comment ça marche », lue dans une fenêtre, arrêtée à la fermeture. */
const TUTO_SCRIPT = `(function(){var d=document.getElementById("tuto"),v=d&&d.querySelector("video");if(!d)return;
document.addEventListener("click",function(e){var o=e.target.closest&&e.target.closest("[data-tuto-open]");if(o){e.preventDefault();d.showModal();v.currentTime=0;v.play().catch(function(){});return}
if(e.target===d||(e.target.closest&&e.target.closest("[data-tuto-close]")))d.close()});
d.addEventListener("close",function(){v.pause()})})()`;

function TutoButton({ lang }: { lang: Locale }) {
  return (
    <button type="button" data-tuto-open="" className="anim-press mx-auto mt-4 flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold text-ink-soft transition hover:bg-surface/70 hover:text-ink">
      <span aria-hidden className="grid size-7 place-items-center rounded-full bg-ink text-canvas">
        <svg viewBox="0 0 24 24" className="ms-0.5 size-3.5" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.52.85l10.4-6.5a1 1 0 0 0 0-1.7L9.52 4.65A1 1 0 0 0 8 5.5Z" /></svg>
      </span>
      {TEXT.tuto[lang]} <span className="font-normal text-muted">· 45 s</span>
    </button>
  );
}

function TutoDialog({ lang }: { lang: Locale }) {
  return (
    <dialog id="tuto" aria-label={TEXT.tutoTitle[lang]} className="m-auto w-[min(92vw,24rem)] overflow-visible bg-transparent p-0 backdrop:bg-black/70">
      <button type="button" data-tuto-close="" aria-label={TEXT.close[lang]} className="absolute -top-11 end-0 grid size-9 place-items-center rounded-full bg-white/90 text-ink">
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
      </button>
      <video src={`/video/tutoriel-${lang}.mp4`} poster="/video/tutoriel.webp" controls playsInline preload="none" width={540} height={1168} className="block aspect-[540/1168] max-h-[82dvh] w-full rounded-[var(--radius-card)] bg-black object-contain" />
    </dialog>
  );
}

// Lancé tout de suite sous l'accueil (avant l'affichage) : cache les occasions retirées dans l'admin (d'après le navigateur, puis le serveur).
// S'il n'en reste qu'une, on montre sa page d'introduction (titre, phrase, bouton qui lance le questionnaire) à la place des occasions.
const HIDE_SCRIPT = `(function(){var s=document.currentScript,box=s&&s.parentNode;if(!box)return;
var head=box.querySelector("[data-occ-head]"),u=box.querySelector("[data-occ-list]"),intros=[].slice.call(box.querySelectorAll("[data-occ-intro]"));
var go=box.hasAttribute("data-occ-go");
function apply(h,fresh){var off=(h||"").split(","),lis=[].slice.call(u.children),vis=lis.filter(function(li){return off.indexOf(li.getAttribute("data-occ"))<0});
if(!vis.length)vis=lis;lis.forEach(function(li){li.hidden=vis.indexOf(li)<0});
var one=vis.length===1?vis[0].getAttribute("data-occ"):null;
if(go){box.style.visibility=one?"hidden":"";if(one&&fresh)location.replace(vis[0].querySelector("a").href);return}
head.hidden=u.hidden=!!one;
intros.forEach(function(d){d.hidden=d.getAttribute("data-occ-intro")!==one})}
try{var c=localStorage.getItem("${OCC_KEY}");if(c!==null)apply(c,false)}catch(e){}
fetch("/api/catalogue/settings",{headers:{accept:"application/json"}}).then(function(r){return r.ok?r.json():null}).then(function(v){if(!v){box.style.visibility="";return}var h=v.occasions_hidden||"";try{localStorage.setItem("${OCC_KEY}",h)}catch(e){}apply(h,true)}).catch(function(){box.style.visibility=""})})()`;

/** Places des icônes qui flottent en fond, autour du texte (x, y en % de la zone). */
const FLOAT_SPOTS: [string, string][] = [["10%", "16%"], ["88%", "14%"], ["6%", "56%"], ["93%", "52%"], ["16%", "88%"], ["84%", "88%"], ["50%", "6%"]];

/** Accueil : on choisit d'abord l'occasion. Chaque carte ouvre la page de l'occasion, avec ses sujets. */
/**
 * `single` : quand une seule occasion reste ouverte, « intro » montre sa page d'introduction (accueil), « go » entre directement dans le questionnaire.
 * `hidden` : occasions cachées dans l'admin, connues au moment de préparer la page (lues sur le site en ligne au déploiement).
 * La page arrive alors déjà juste : plus d'écran « Qu'est-ce qu'on fête ? » qui se change en page de l'occasion. Le script corrige ensuite si l'admin a changé depuis.
 */
export function Occasions({ lang, as: H = "h2", single = "go", hidden }: { lang: Locale; as?: "h1" | "h2"; single?: "intro" | "go"; hidden?: string }) {
  const off = hidden === undefined ? null : hidden.split(",");
  const vis = off ? OCCASIONS.filter((o) => !off.includes(o.id)) : OCCASIONS;
  const shown = vis.length ? vis : OCCASIONS;
  const one = off && single === "intro" && shown.length === 1 ? shown[0].id : null;
  return (
    // Un peu au-dessus du centre de l'écran (centre optique), comme les sujets : moins de vide en haut.
    <section data-occ-go={single === "go" ? "" : undefined} className="relative isolate flex min-h-[calc(100dvh-3.5rem)] flex-col justify-center pb-[18vh] pt-6 lg:min-h-[calc(100dvh-4rem)] lg:pb-[12vh]">
      <div data-occ-head hidden={!!one} className="mx-auto max-w-3xl text-center">
        <H className="page-title">{TEXT.title[lang]}</H>
        <p className="page-sub mx-auto max-w-xl text-balance">{TEXT.subtitle[lang]}</p>
        {single === "intro" && <TutoButton lang={lang} />}
      </div>
      {/* Rangées de 4, centrées : quand l'admin cache des occasions, celles qui restent restent au milieu. */}
      <ul data-occ-list hidden={!!one} className="mt-8 flex flex-wrap justify-center gap-y-3 sm:mt-10 sm:gap-y-5">
        {OCCASIONS.map((o, i) => (
          <li key={o.id} data-occ={o.id} hidden={!shown.includes(o)} className="anim-rise w-1/4 px-0.5 sm:px-1.5" style={{ "--i": i } as React.CSSProperties}>
            <Link
              href={occasionHref(o, lang)}
              className="group relative flex h-full flex-col items-center rounded-[var(--radius-card)] px-1 py-3 text-center transition hover:bg-surface/70"
            >
              <img src={o.icon} alt="" width={96} height={96} className="anim-sway size-16 sm:size-24" />
              <span className="mt-2 text-sm font-semibold leading-snug text-ink sm:text-base">{o.name[lang]}</span>
              <span className="mt-0.5 hidden text-[0.8125rem] text-hint sm:block">{o.hint[lang]}</span>
            </Link>
          </li>
        ))}
      </ul>
      {/* Une seule occasion ouverte dans l'admin : sa page d'introduction, avant le questionnaire (demande d'El Mehdi, 2026-11-14). */}
      {single === "intro" && OCCASIONS.map((o) => (
        <div key={o.id} data-occ-intro={o.id} hidden={o.id !== one} className="mx-auto w-full max-w-2xl text-center">
          {/* Fond animé (El Mehdi, 2026-11-14 : « une animation derrière, pas des éléments en bas ») : halos aux 4 couleurs du logo qui dérivent, et les icônes des thèmes de l'occasion qui flottent, très légères. */}
          <div aria-hidden className="occ-bg">
            <div className="occ-halos">
            <span className="occ-blob" style={{ "--c": "var(--color-blush)", "--x": "18%", "--y": "28%", "--d": "0s" } as React.CSSProperties} />
            <span className="occ-blob" style={{ "--c": "var(--color-lilac)", "--x": "82%", "--y": "30%", "--d": "-6s" } as React.CSSProperties} />
            <span className="occ-blob" style={{ "--c": "var(--color-star)", "--x": "70%", "--y": "78%", "--d": "-12s" } as React.CSSProperties} />
            <span className="occ-blob" style={{ "--c": "var(--color-brand)", "--x": "25%", "--y": "80%", "--d": "-3s" } as React.CSSProperties} />
            </div>
            {[...o.topics.map((t) => `/illus/${t}.webp`), o.icon].slice(0, FLOAT_SPOTS.length).map((src, i) => (
              <img key={src} src={src} alt="" width={64} height={64} loading={o.id === one ? "eager" : "lazy"} className={`occ-float ${i === 2 || i === 3 ? "max-sm:hidden" : ""}`}
                style={{ "--x": FLOAT_SPOTS[i][0], "--y": FLOAT_SPOTS[i][1], "--d": `${-i * 1.7}s` } as React.CSSProperties} />
            ))}
          </div>
          <img src={o.icon} alt="" width={128} height={128} className="anim-sway mx-auto size-24 sm:size-32" />
          <H className="page-title mt-4">{o.title[lang]}</H>
          <p className="page-sub mx-auto max-w-lg text-balance">{o.intro[lang]}</p>
          <Link href={occasionHref(o, lang)} className="btn btn-primary anim-press mt-7 px-7 text-base">{o.cta[lang]}</Link>
          <TutoButton lang={lang} />
        </div>
      ))}
      {single === "intro" && <><TutoDialog lang={lang} /><script dangerouslySetInnerHTML={{ __html: TUTO_SCRIPT }} /></>}
      <script dangerouslySetInnerHTML={{ __html: HIDE_SCRIPT }} />
    </section>
  );
}
