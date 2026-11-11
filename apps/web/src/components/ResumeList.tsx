import Link from "@/components/Link";
import { useSession } from "@/lib/session";
import type { Locale, OccasionId } from "@mamanona/shared";

const LABEL = { fr: "Reprendre la liste de {name}", en: "Back to {name}’s list", ar: "رجع لليستة ديال {name}" } as const;

/**
 * Rappel discret sous le titre des sujets : une personne connectée qui a déjà créé une liste peut la rouvrir
 * en un geste, au lieu de ne voir que « créer une nouvelle liste ». Rien pour un visiteur ou sans liste.
 */
export function ResumeList({ lang, occasion }: { lang: Locale; occasion: OccasionId }) {
  const session = useSession(true);
  const mine = session?.lists.filter((d) => d.owner) ?? [];
  const list = mine.find((d) => d.occasion === occasion) ?? mine[0];
  if (!list) return null;
  return (
    <Link href={`/${lang}/d/${list.code}`} className="anim-rise mt-3.5 inline-flex max-w-full items-center gap-2 rounded-full bg-blush-soft px-3.5 py-2 text-sm font-semibold text-pistache-strong transition hover:brightness-95">
      {list.topics[0] && <img src={`/illus/${list.topics[0]}.webp`} alt="" width={22} height={22} className="size-[1.375rem] shrink-0" />}
      <span className="truncate">{LABEL[lang].replace("{name}", list.babyName)}</span>
      <span aria-hidden="true" className="rtl:-scale-x-100">→</span>
    </Link>
  );
}
