import { AuthPanel } from "@/components/AccountForms";
import type { Locale } from "@mamanona/shared";

const INTRO = {
  signup: { fr: "Garde tes listes et partage-les avec la famille.\nÇa prend une minute.", en: "Keep your lists and share them with the family.\nIt takes a minute.", ar: "حفظ الليستات ديالك وبارطاجهم مع العائلة.\nغير دقيقة." },
  shop: { fr: "Crée ton compte pour ajouter au panier.\nIl sert à te livrer et à suivre ta commande.", en: "Create your account to add to your basket.\nWe use it to deliver and track your order.", ar: "دير الحساب ديالك باش تزيد للسلة.\nبيه كنوصلو ليك الطلبية وكتتبعها." },
  login: { fr: "Te revoilà !\nConnecte-toi pour retrouver tes listes.", en: "Welcome back!\nSign in to find your lists.", ar: "مرحبا بيك من جديد.\nدخل باش تلقى الليستات ديالك." },
} as const;

/** Pages Inscription et Connexion : une carte centrée dans l'écran, le titre est dans la barre du haut. */
export function AuthPage({ locale, mode, title, next, intro }: { locale: Locale; mode: "signup" | "login"; title: string; next: string; intro?: keyof typeof INTRO }) {
  return (
    <div className="flex min-h-[calc(100dvh-3.5rem)] items-center justify-center px-4 py-4 lg:min-h-[calc(100dvh-4rem)]">
      <div className="w-full max-w-md">
        <h1 className="sr-only">{title}</h1>
        <p className="mb-4 whitespace-pre-line text-center text-ink-soft">{INTRO[intro ?? mode][locale]}</p>
        <div className="rounded-[var(--radius-card)] bg-surface p-5 sm:p-6">
          <AuthPanel locale={locale} start={mode} next={next} tabs={intro === "shop"} />
        </div>
      </div>
    </div>
  );
}
