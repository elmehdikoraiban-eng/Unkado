import type React from "react";
import Link from "@/components/Link";
import { CATEGORIES, OCCASIONS, occasionHref, type Locale } from "@mamanona/shared";
import { OCC_KEY } from "@/lib/occasions";

const TEXT = {
  title: { fr: "Qu’est-ce qu’on fête ?", en: "What are we celebrating?", ar: "شنو كنحتافلو؟" },
  subtitle: {
    fr: "Crée ta liste de cadeaux, partage-la en story ou sur WhatsApp : tes proches t’offrent ce que tu veux vraiment.",
    en: "Make your gift list, share it in a story or on WhatsApp: your loved ones give you what you really want.",
    ar: "ديري الليستة ديال الهدايا، بارطاجيها فالستوري ولا فالواتساب: الحباب يهديو ليك اللي بغيتي بصح.",
  },
  inList: { fr: "Ce que tu peux y mettre", en: "What you can add", ar: "شنو تقدري تزيدي فيها" },
} as const;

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

/** Accueil : on choisit d'abord l'occasion. Chaque carte ouvre la page de l'occasion, avec ses sujets. */
/** `single` : quand une seule occasion reste ouverte, « intro » montre sa page d'introduction (accueil), « go » entre directement dans le questionnaire. */
export function Occasions({ lang, as: H = "h2", single = "go" }: { lang: Locale; as?: "h1" | "h2"; single?: "intro" | "go" }) {
  return (
    // Un peu au-dessus du centre de l'écran (centre optique), comme les sujets : moins de vide en haut.
    <section data-occ-go={single === "go" ? "" : undefined} className="flex min-h-[calc(100dvh-3.5rem)] flex-col justify-center pb-[18vh] pt-6 lg:min-h-[calc(100dvh-4rem)] lg:pb-[12vh]">
      <div data-occ-head className="mx-auto max-w-3xl text-center">
        <H className="page-title">{TEXT.title[lang]}</H>
        <p className="page-sub mx-auto max-w-xl text-balance">{TEXT.subtitle[lang]}</p>
      </div>
      {/* Rangées de 4, centrées : quand l'admin cache des occasions, celles qui restent restent au milieu. */}
      <ul data-occ-list className="mt-8 flex flex-wrap justify-center gap-y-3 sm:mt-10 sm:gap-y-5">
        {OCCASIONS.map((o, i) => (
          <li key={o.id} data-occ={o.id} className="anim-rise w-1/4 px-0.5 sm:px-1.5" style={{ "--i": i } as React.CSSProperties}>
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
        <div key={o.id} data-occ-intro={o.id} hidden className="mx-auto w-full max-w-2xl text-center">
          <img src={o.icon} alt="" width={128} height={128} className="anim-sway mx-auto size-24 sm:size-32" />
          <H className="page-title mt-4">{o.title[lang]}</H>
          <p className="page-sub mx-auto max-w-lg text-balance">{o.intro[lang]}</p>
          <Link href={occasionHref(o, lang)} className="btn btn-primary anim-press mt-7 px-7 text-base">{o.cta[lang]}</Link>
          {/* Les thèmes de l'occasion : la page parle de l'occasion et n'est plus vide (El Mehdi, 2026-11-14). */}
          <p className="section-title mt-12">{TEXT.inList[lang]}</p>
          <ul className="mt-4 flex flex-wrap justify-center gap-y-4">
            {o.topics.flatMap((t, i) => {
              const c = CATEGORIES.find((x) => x.id === t);
              return c ? [(
                <li key={t} className="anim-rise w-1/4 px-1 sm:w-1/5" style={{ "--i": i } as React.CSSProperties}>
                  <Link href={occasionHref(o, lang)} className="group flex flex-col items-center rounded-[var(--radius-card)] px-1 py-2 transition hover:bg-surface/70">
                    <img src={`/illus/${t}.webp`} alt="" width={64} height={64} className="anim-sway size-12 sm:size-16" />
                    <span className="mt-1.5 text-[0.8125rem] font-medium leading-snug text-ink sm:text-sm">{c.name[lang]}</span>
                  </Link>
                </li>
              )] : [];
            })}
          </ul>
        </div>
      ))}
      <script dangerouslySetInnerHTML={{ __html: HIDE_SCRIPT }} />
    </section>
  );
}
