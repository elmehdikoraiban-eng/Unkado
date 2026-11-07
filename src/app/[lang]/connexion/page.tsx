import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AuthPanel } from "@/components/AccountForms";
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
  // Même mise en page que l'accueil (barre de gauche), connecté ou visiteur.
  return (
    <AppShell locale={lang} user={user ? { id: user.id, name: user.name, role: user.role, avatarUrl: user.avatarUrl } : null} active="account">
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="display text-4xl">{t.loginTitle}</h1>
      {user ? (
        <>
          <p className="mt-4 text-lg">{fill(t.alreadyIn, { name: user.name })}</p>
          <Link href={next} className="btn btn-primary mt-6">{t.next}</Link>
        </>
      ) : (
        <>
          <div className="mt-6 rounded-[var(--radius-card)] bg-surface p-5"><AuthPanel locale={lang} start="login" next={next} /></div>
        </>
      )}
    </div>
    </AppShell>
  );
}
