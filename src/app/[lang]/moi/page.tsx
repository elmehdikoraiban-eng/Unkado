import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PersonalLink } from "@/components/PersonalLink";
import { isLocale } from "@/lib/i18n/locales";
import { fill } from "@/lib/i18n/messages";
import { v2 } from "@/lib/i18n/v2";
import { dossiersOf } from "@/lib/server/dossiers";
import { currentUser, sessionToken } from "@/lib/server/session";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return { title: v2(lang).meTitlePage, robots: { index: false, follow: false } };
}

export default async function MePage({ params, searchParams }: { params: Promise<{ lang: string }>; searchParams: Promise<{ lien?: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = v2(lang);
  const { lien } = await searchParams;
  const user = await currentUser().catch(() => null);

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="display text-3xl">{t.meTitlePage}</h1>
        {lien && <p role="alert" className="mt-4 font-semibold text-[#a63d2f]">{t.signinFailed}</p>}
        <p className="mt-4 text-lg">{t.meNoAccount}</p>
        <p className="mt-2 text-ink-soft">{t.meNoAccountText}</p>
        <Link href={`/${lang}/quiz`} className="btn-pill btn-sage mt-8 !text-white">{t.makeMine}</Link>
      </div>
    );
  }

  const token = (await sessionToken())!;
  const list = await dossiersOf(user.id).catch(() => []);
  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <p className="text-ink-soft">{fill(t.meHello, { name: user.name })}</p>
      <h1 className="display mt-1 text-4xl">{t.meTitlePage}</h1>

      {list.length === 0 ? (
        <div className="mt-8 rounded-[var(--radius-card)] bg-surface p-6 text-center">
          <p>{t.meEmpty}</p>
          <Link href={`/${lang}/quiz`} className="btn-pill btn-sage mt-5 !text-white">{t.makeMine}</Link>
        </div>
      ) : (
        <ul className="mt-8 grid gap-3">
          {list.map((d) => (
            <li key={d.code}>
              <Link href={`/${lang}/d/${d.code}`} className="flex items-center justify-between gap-4 rounded-[var(--radius-card)] border border-line bg-surface p-5 hover:border-line-strong">
                <span>
                  <span className="block text-lg font-semibold">{fill(t.dossierTitle, { name: d.babyName })}</span>
                  <span className="block text-sm text-muted">{d.owner ? t.meOwner : t.meGuest}</span>
                </span>
                <span className="shrink-0 text-sm font-semibold text-brand">{fill(t.progress, { paid: d.paid, total: d.total })}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <PersonalLink locale={lang} path={`/${lang}/connexion/${token}`} />
    </div>
  );
}
