import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AuthPage } from "@/components/AuthPage";
import { AppShell } from "@/components/AppShell";
import { isLocale } from "@/lib/i18n/locales";
import { fill } from "@/lib/i18n/messages";
import { v2 } from "@/lib/i18n/v2";
import { currentUser } from "@/lib/server/session";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return { title: v2(lang).loginTitle, robots: { index: false, follow: false } };
}

export default async function LoginPage({ params, searchParams }: { params: Promise<{ lang: string }>; searchParams: Promise<{ retour?: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = v2(lang);
  const { retour } = await searchParams;
  // Retour seulement vers une page du site, jamais vers un autre domaine.
  const next = retour && new RegExp(`^/${lang}/[a-z0-9/-]*$`).test(retour) ? retour : `/${lang}/moi`;
  const user = await currentUser().catch(() => null);
  // Même mise en page que l'accueil ; le titre « Se connecter » remplace l'heure en haut.
  return (
    <AppShell locale={lang} user={user ? { id: user.id, name: user.name, role: user.role, avatarUrl: user.avatarUrl } : null} active="account" title={t.authLogin}>
      {user ? (
        <div className="mx-auto max-w-md px-4 py-12">
          <h1 className="sr-only">{t.authLogin}</h1>
          <p className="text-lg">{fill(t.alreadyIn, { name: user.name })}</p>
          <Link href={next} className="btn btn-primary mt-6">{t.next}</Link>
        </div>
      ) : (
        <AuthPage locale={lang} mode="login" title={t.authLogin} next={next} />
      )}
    </AppShell>
  );
}
