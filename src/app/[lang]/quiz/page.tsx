import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { CATEGORIES, type CategoryId } from "@/lib/catalog";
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

export default async function QuizPage({ params, searchParams }: { params: Promise<{ lang: string }>; searchParams: Promise<{ sujet?: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await currentUser().catch(() => null);
  const { sujet } = await searchParams;
  const topic = CATEGORIES.some((c) => c.id === sujet) ? (sujet as CategoryId) : undefined;
  const page = (
    <>
      <h1 className="sr-only">{messages(lang).quizTitle}</h1>
      <NewDossier locale={lang} user={user ? { name: user.name, role: user.role } : null} topic={topic} />
    </>
  );
  // Même mise en page que l'accueil, connecté ou visiteur.
  return <AppShell locale={lang} user={user ? { id: user.id, name: user.name, role: user.role, avatarUrl: user.avatarUrl } : null} active="new" title={{ fr: "Nouvelle liste", en: "New list", ar: "ليستة جديدة" }[lang]}>{page}</AppShell>;
}
