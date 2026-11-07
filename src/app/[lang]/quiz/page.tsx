import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NewDossier } from "@/components/NewDossier";
import { isLocale } from "@/lib/i18n/locales";
import { messages } from "@/lib/i18n/messages";
import { currentUser } from "@/lib/server/session";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return { title: messages(lang).quizTitle, alternates: { canonical: `/${lang}/quiz` } };
}

export default async function QuizPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await currentUser().catch(() => null);
  return (
    <>
      <h1 className="sr-only">{messages(lang).quizTitle}</h1>
      <NewDossier locale={lang} user={user ? { name: user.name, role: user.role } : null} />
    </>
  );
}
