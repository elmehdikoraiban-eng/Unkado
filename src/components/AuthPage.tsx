import { AuthPanel } from "@/components/AccountForms";
import type { Locale } from "@/lib/i18n/locales";

const INTRO = {
  signup: { fr: "Garde tes listes et partage-les avec la famille.\nÇa prend une minute.", en: "Keep your lists and share them with the family.\nIt takes a minute.", ar: "حفظي الليستات ديالك وبارطاجيهم مع العائلة.\nغير دقيقة." },
  login: { fr: "Content de te revoir.\nConnecte-toi pour retrouver tes listes.", en: "Good to see you again.\nSign in to find your lists.", ar: "مرحبا بيك من جديد.\nدخلي باش تلقاي الليستات ديالك." },
} as const;

/** Pages Inscription et Connexion : une carte centrée dans l'écran, le titre est dans la barre du haut. */
export function AuthPage({ locale, mode, title, next }: { locale: Locale; mode: "signup" | "login"; title: string; next: string }) {
  return (
    <div className="flex min-h-[calc(100dvh-3.5rem)] items-center justify-center px-4 py-4 lg:min-h-[calc(100dvh-4rem)]">
      <div className="w-full max-w-md">
        <h1 className="sr-only">{title}</h1>
        <p className="mb-4 whitespace-pre-line text-center text-ink-soft">{INTRO[mode][locale]}</p>
        <div className="rounded-[var(--radius-card)] bg-surface p-5 sm:p-6">
          <AuthPanel locale={locale} start={mode} next={next} tabs={false} />
        </div>
      </div>
    </div>
  );
}
