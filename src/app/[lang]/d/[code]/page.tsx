import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { DossierView } from "@/components/DossierView";
import { UnlockForm } from "@/components/UnlockForm";
import { isLocale } from "@/lib/i18n/locales";
import { v2 } from "@/lib/i18n/v2";
import { accessState, ownerAccessCode } from "@/lib/server/access";
import { fetchDossier, getSettings, refillIfEmpty } from "@/lib/server/dossiers";
import { currentUser } from "@/lib/server/session";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ lang: string; code: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, code } = await params;
  if (!isLocale(lang)) return {};
  const t = v2(lang);
  // Aperçu WhatsApp : rien du dossier (pas même le prénom du bébé) avant le mot de passe.
  return { title: t.lockedTitle, description: t.lockedText, robots: { index: false, follow: false } };
}

export default async function DossierPage({ params }: Props) {
  const { lang, code } = await params;
  if (!isLocale(lang)) notFound();
  const t = v2(lang);
  const user = await currentUser();
  const access = await accessState(code, user?.id ?? null).catch(() => "open" as const);
  if (access === "locked") {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <UnlockForm locale={lang} code={code} />
      </div>
    );
  }
  let view = await fetchDossier(code, user?.id ?? null).catch(() => null);
  if (view && view !== "private" && view.isOwner && view.items.length === 0 && user) {
    if (await refillIfEmpty(code, user.id).catch(() => false)) view = await fetchDossier(code, user.id).catch(() => null);
  }
  if (!view || view === "private") {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="display text-3xl">{view === "private" ? t.privateTitle : t.notFound}</h1>
        {view === "private" && <p className="mt-3 text-ink-soft">{t.privateText}</p>}
        <Link href={`/${lang}/quiz`} className="btn-pill btn-sage mt-8 !text-white">{t.makeMine}</Link>
      </div>
    );
  }
  const hasClaim = view.items.some((i) => i.claim?.mine && i.claim.status !== "paid");
  const s = hasClaim ? await getSettings() : null;
  const bank = { holder: s?.bank_holder ?? "", name: s?.bank_name ?? "", rib: s?.bank_rib ?? "" };
  const accessCode = view.isOwner && user ? await ownerAccessCode(code, user.id).catch(() => null) : null;
  const page = <DossierView locale={lang} view={view} bank={bank} signedIn={!!user} me={user ? { id: user.id, name: user.name, role: user.role, avatarUrl: user.avatarUrl } : null} accessCode={accessCode} />;
  if (!user) return page;
  return <AppShell locale={lang} user={{ id: user.id, name: user.name, role: user.role, avatarUrl: user.avatarUrl }} active="list" current={code}>{page}</AppShell>;
}
