import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LoginForm } from "@/components/AccountForms";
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
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="display text-4xl">{t.loginTitle}</h1>
      {user ? (
        <>
          <p className="mt-4 text-lg">{fill(t.alreadyIn, { name: user.name })}</p>
          <Link href={next} className="btn-pill btn-sage mt-6 !text-white">{t.next}</Link>
        </>
      ) : (
        <>
          <p className="mt-3 text-ink-soft">{t.loginText}</p>
          <div className="mt-6"><LoginForm locale={lang} next={next} /></div>
        </>
      )}
    </div>
  );
}
