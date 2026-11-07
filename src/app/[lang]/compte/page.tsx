import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AccountForm } from "@/components/AccountForms";
import { AppShell } from "@/components/AppShell";
import { isLocale } from "@/lib/i18n/locales";
import { fill } from "@/lib/i18n/messages";
import { v2 } from "@/lib/i18n/v2";
import { dossiersOf } from "@/lib/server/dossiers";
import { currentUser } from "@/lib/server/session";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return { title: v2(lang).accountPage, robots: { index: false, follow: false } };
}

export default async function AccountPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = v2(lang);
  const user = await currentUser().catch(() => null);
  if (!user) redirect(`/${lang}/connexion?retour=/${lang}/compte`);
  const list = await dossiersOf(user.id).catch(() => []);
  return (
    <AppShell locale={lang} user={{ id: user.id, name: user.name, role: user.role, avatarUrl: user.avatarUrl }} active="account" title={t.accountPage}>
    <div className="mx-auto max-w-xl px-4 py-10 lg:pt-4">
      {/* Sur ordinateur, le titre est dans la barre du haut ; ici, seulement sur mobile (et pour les lecteurs d'écran). */}
      <p className="text-ink-soft lg:hidden">{fill(t.meHello, { name: user.name })}</p>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight lg:sr-only">{t.accountPage}</h1>
      {list.length === 0 && (
        <div className="mt-6 rounded-[var(--radius-card)] bg-surface p-5">
          <p>{t.meEmpty}</p>
          <Link href={`/${lang}/quiz`} className="btn btn-primary mt-4">{t.makeMine}</Link>
        </div>
      )}
      <AccountForm locale={lang} user={{ id: user.id, name: user.name, email: user.email, phone: user.phone, hasPassword: user.hasPassword, avatarUrl: user.avatarUrl, role: user.role }} />
    </div>
    </AppShell>
  );
}
