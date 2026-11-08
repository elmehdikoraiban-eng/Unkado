import { cookies } from "next/headers";
import { AppSidebar, TopBar, type AdminLink } from "@/components/AppSidebar";
import type { Locale } from "@/lib/i18n/locales";
import { dossiersOf } from "@/lib/server/dossiers";
import { fill } from "@/lib/i18n/messages";
import { v2 } from "@/lib/i18n/v2";
import { GUIDES } from "@/lib/guides";
import { isAdmin } from "@/lib/server/session";

type ShellUser = { id: string; name: string; role: string; avatarUrl: string | null };

/**
 * Pages de l'espace (et l'accueil pour les visiteurs, avec user = null) : une barre fixe à gauche (comme Claude) avec les listes,
 * et le compte en bas. L'en-tête et le pied de page du site sont masqués sur ces pages.
 */
export async function AppShell({ locale, user: shellUser, active, current, topLeft, title, adminNav, children }: { locale: Locale; user: ShellUser | null; active: "home" | "account" | "list" | "new" | "admin" | "guide"; current?: string; topLeft?: React.ReactNode; title?: string; adminNav?: AdminLink[]; children: React.ReactNode }) {
  // Le compte admin voit un lien « Admin » dans le menu du compte.
  const user = shellUser ? { ...shellUser, admin: await isAdmin().catch(() => false) } : null;
  const lists = user ? await dossiersOf(user.id).catch(() => []) : [];
  const collapsed = (await cookies()).get("mn_side")?.value === "0";
  // La salutation prend la place du logo, en haut de la barre de gauche.
  const t = v2(locale);
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Africa/Casablanca" }).format(new Date()));
  const hello = hour >= 18 || hour < 5 ? t.helloEvening : t.helloDay;
  // Visiteur : « Bonsoir » tout court, sans prénom.
  const greeting = user ? fill(hello, { name: user.name.split(/\s+/)[0] }) : hello.replace(/\s*[,،]\s*\{name\}/, "");
  // Les articles du blog, en titre court (avant les « : »), listés dans la barre comme les listes.
  const guides = GUIDES.map((g) => ({ slug: g.slug, title: g.title.split(" : ")[0] }));
  return (
    <div data-app-shell="" data-side={collapsed ? "closed" : "open"} className="group/shell lg:flex" style={{ "--side-w": collapsed ? "4.25rem" : "17rem" } as React.CSSProperties}>
      <AppSidebar locale={locale} user={user} lists={lists} active={active} current={current} startCollapsed={collapsed} greeting={greeting} guides={guides} adminNav={adminNav} />
      <div className="min-w-0 flex-1">
        <TopBar locale={locale} user={user} active={active} left={topLeft} title={title} greeting={greeting} />
        {children}
      </div>
    </div>
  );
}
