import { notFound } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { Topics } from "@/components/Topics";
import { isLocale } from "@/lib/i18n/locales";
import { currentUser } from "@/lib/server/session";

export const dynamic = "force-dynamic";

/** Accueil : même mise en page que l'espace connecté (barre de gauche + les 12 sujets), pour tout le monde. */
export default async function Home({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await currentUser().catch(() => null);
  return (
    <AppShell locale={lang} user={user ? { id: user.id, name: user.name, role: user.role, avatarUrl: user.avatarUrl } : null} active="home" footer>
      <div className="mx-auto max-w-4xl px-4 pb-16 pt-4 lg:px-8 lg:pt-2">
        <Topics lang={lang} as="h1" />
      </div>
    </AppShell>
  );
}
