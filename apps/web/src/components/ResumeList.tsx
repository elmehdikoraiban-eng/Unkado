import { useState } from "react";
import { createPortal } from "react-dom";
import Link from "@/components/Link";
import { SEARCH_PLACEHOLDER, SearchDialog } from "@/components/SearchDialog";
import { GUIDES } from "@/lib/guides";
import { useSession } from "@/lib/session";
import type { Locale, OccasionId } from "@mamanona/shared";

const LABEL = { fr: "Reprendre la liste de {name}", en: "Back to {name}’s list", ar: "رجع لليستة ديال {name}" } as const;
const guides = GUIDES.map((g) => ({ slug: g.slug, title: g.title.split(" : ")[0] }));

/**
 * Sous le titre des sujets : la personne qui a déjà créé une liste peut la rouvrir en un geste ;
 * sinon (visiteur, ou pas encore de liste), une barre de recherche comme sur Google, qui ouvre la recherche du site.
 */
export function ResumeList({ lang, occasion }: { lang: Locale; occasion: OccasionId }) {
  const session = useSession(true);
  const [search, setSearch] = useState(false);
  // Rien tant qu'on ne sait pas qui regarde : la place est gardée pour que l'écran ne saute pas.
  if (!session) return <div aria-hidden="true" className="mt-4 h-12" />;
  // Une liste fermée ou entièrement offerte n'a plus rien à reprendre : on montre alors la recherche.
  const mine = session.lists.filter((d) => d.owner && d.status === "open" && !(d.total > 0 && d.paid >= d.total));
  const list = mine.find((d) => d.occasion === occasion) ?? mine[0];
  if (list) {
    return (
      <Link href={`/${lang}/d/${list.code}`} className="anim-rise mt-3 inline-flex max-w-full items-center gap-2 rounded-full bg-blush-soft px-3.5 py-2 text-sm font-semibold text-pistache-strong transition hover:brightness-95">
        {list.topics[0] && <img src={`/illus/${list.topics[0]}.webp`} alt="" width={22} height={22} className="size-[1.375rem] shrink-0" />}
        <span className="truncate">{LABEL[lang].replace("{name}", list.babyName)}</span>
        <span aria-hidden="true" className="rtl:-scale-x-100">→</span>
      </Link>
    );
  }
  return (
    <>
      <button type="button" onClick={() => setSearch(true)}
        className="anim-rise mx-auto mt-4 flex h-12 w-full max-w-md items-center gap-3 rounded-full border border-line bg-surface px-4 text-start text-muted shadow-sm transition hover:shadow-md focus-visible:!rounded-full">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-5 shrink-0 text-ink-soft"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
        <span className="truncate text-[0.95rem]">{SEARCH_PLACEHOLDER[lang]}</span>
      </button>
      {search && createPortal(<SearchDialog locale={lang} lists={session.lists} guides={guides} onClose={() => setSearch(false)} />, document.body)}
    </>
  );
}
