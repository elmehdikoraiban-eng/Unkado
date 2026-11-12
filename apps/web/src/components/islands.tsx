import { useEffect, useState, type ComponentProps } from "react";
import { CATEGORIES, isOccasion, type Me } from "@mamanona/shared";
import { AccountLink } from "@/components/AccountLink";
import { AppSidebar, TopBar } from "@/components/AppSidebar";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { NewDossier } from "@/components/NewDossier";
import { useVisibleOccasions } from "@/lib/occasions";
import { greetingFor } from "@/lib/greeting";
import { WithUrl, type PageUrl } from "@/lib/router";
import { useSession } from "@/lib/session";

/**
 * Îlots qui ont besoin de l'adresse de la page : Astro la leur donne pour que le rendu serveur soit juste.
 * « live » : page préparée à l'avance, la même pour tous ; la personne connectée et ses listes arrivent
 * depuis le navigateur, juste après l'affichage.
 */

const toUser = (me: Me) => (me.signedIn ? { id: me.id, name: me.name, role: me.role, avatarUrl: me.avatarUrl, admin: me.admin, partner: me.partner, affiliate: me.affiliate } : null);

/** Barre repliée ou non : lue dans le cookie une fois la page affichée (le HTML préparé ne la connaît pas). */
function useCollapsed(live: boolean, initial: boolean) {
  const [collapsed, setCollapsed] = useState(initial);
  useEffect(() => {
    if (live) setCollapsed(document.cookie.split("; ").includes("mn_side=0"));
  }, [live]);
  return collapsed;
}

type Live = { url: PageUrl; live?: boolean };

export const SidebarIsland = ({ url, live = false, ...p }: ComponentProps<typeof AppSidebar> & Live) => {
  const session = useSession(live);
  const collapsed = useCollapsed(live, p.startCollapsed);
  const user = session ? toUser(session.me) : p.user;
  const props = session ? { ...p, user, lists: session.lists, greeting: greetingFor(p.locale, user?.name ?? null) } : p;
  return (
    <WithUrl url={url}>
      <AppSidebar key={collapsed ? "c" : "o"} {...props} loading={live && !session} startCollapsed={collapsed} />
    </WithUrl>
  );
};

export const TopBarIsland = ({ url, live = false, ...p }: ComponentProps<typeof TopBar> & Live) => {
  const session = useSession(live);
  const user = session ? toUser(session.me) : p.user;
  const props = session ? { ...p, user, greeting: greetingFor(p.locale, user?.name ?? null) } : p;
  return <WithUrl url={url}><TopBar {...props} loading={live && !session} /></WithUrl>;
};

/** Questionnaire sur une page préparée : l'occasion et le sujet viennent de l'adresse (?occasion=…&sujet=…), le compte de la session. */
export const QuizIsland = ({ locale, occasion: fixed }: { locale: ComponentProps<typeof NewDossier>["locale"]; occasion?: ComponentProps<typeof NewDossier>["occasion"] }) => {
  const session = useSession(true);
  const [topic, setTopic] = useState<ComponentProps<typeof NewDossier>["topic"]>();
  // Page d'une occasion (/liste-de-naissance…) : l'occasion vient de la page, le quiz commence tout de suite.
  const [occasion, setOccasion] = useState<ComponentProps<typeof NewDossier>["occasion"]>(fixed);
  useEffect(() => {
    const occ = new URLSearchParams(location.search).get("occasion");
    if (!fixed && isOccasion(occ)) setOccasion(occ);
    const sujet = new URLSearchParams(location.search).get("sujet");
    if (CATEGORIES.some((c) => c.id === sujet)) setTopic(sujet as typeof topic);
  }, []);
  // Occasions cachées dans l'admin : le quiz ne propose que les autres ; s'il n'en reste qu'une, on la prend sans demander.
  const occs = useVisibleOccasions();
  // Seulement d'après le serveur : un cache périmé ne doit pas choisir l'occasion à la place de l'utilisateur.
  const only = occs.fresh && occs.list.length === 1 ? occs.list[0].id : undefined;
  const occasionOrOnly = occasion ?? (topic ? undefined : only);
  const user = session?.me.signedIn ? { name: session.me.name, role: session.me.role } : null;
  // Nouveau départ quand le compte ou le sujet est connu : l'ordre des étapes en dépend.
  // Tant qu'on ne sait pas qui est connecté, les rôles restent masqués : sinon un homme voit d'abord les rôles de femme.
  return <NewDossier key={`${user?.name ?? ""}|${occasionOrOnly ?? ""}|${topic ?? ""}`} locale={locale} user={user} topic={topic} occasion={occasionOrOnly} occasions={occs.list} loading={!session} />;
};

export const AccountLinkIsland = ({ url, ...p }: ComponentProps<typeof AccountLink> & { url: PageUrl }) => (
  <WithUrl url={url}><AccountLink {...p} /></WithUrl>
);
export const LanguageSwitchIsland = ({ url, ...p }: ComponentProps<typeof LanguageSwitch> & { url: PageUrl }) => (
  <WithUrl url={url}><LanguageSwitch {...p} /></WithUrl>
);
