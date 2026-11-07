import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SharedList } from "@/components/SharedList";
import { isLocale } from "@/lib/i18n/locales";
import { fill, messages } from "@/lib/i18n/messages";
import { fetchRegistry } from "@/lib/server/registry";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ lang: string; code: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, code } = await params;
  if (!isLocale(lang)) return {};
  const t = messages(lang);
  const registry = await fetchRegistry(code);
  return {
    title: registry ? fill(t.sharedTitle, { name: registry.name }) : t.sharedNotFound,
    description: t.sharedIntro,
    robots: { index: false, follow: false },
  };
}

export default async function SharedListPage({ params }: Props) {
  const { lang, code } = await params;
  if (!isLocale(lang)) notFound();
  const t = messages(lang);
  const registry = await fetchRegistry(code);
  if (!registry) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-2xl font-medium tracking-tight">{t.sharedNotFound}</h1>
        <Link href={`/${lang}/quiz`} className="mt-6 inline-block rounded-full bg-pistache px-6 py-3 font-bold text-[#2f3523]">{t.makeMine}</Link>
      </div>
    );
  }
  return <SharedList locale={lang} registry={{ code: registry.code, name: registry.name, lines: registry.lines, reservations: registry.reservations }} />;
}
