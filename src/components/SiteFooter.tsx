import Link from "next/link";
import { Logo } from "@/components/Logo";
import type { Locale, Text } from "@/lib/i18n/locales";
import { messages } from "@/lib/i18n/messages";
import { SITE_URL } from "@/lib/site";

const L: Record<string, Text> = {
  explore: { fr: "Mamanona", en: "Mamanona", ar: "Mamanona" },
  guides: { fr: "Nos guides", en: "Our guides", ar: "النصائح ديالنا" },
  share: { fr: "Faire connaître", en: "Spread the word", ar: "عرّفي بينا" },
  shareWa: { fr: "Envoyer Mamanona à une amie sur WhatsApp", en: "Send Mamanona to a friend on WhatsApp", ar: "صيفطي Mamanona لصاحبتك فالواتساب" },
  shareMsg: { fr: "Regarde ce site, il fait la liste de naissance en 3 minutes, avec les prix au Maroc :", en: "Look at this site, it builds a baby registry in 3 minutes, with prices in Morocco:", ar: "شوفي هاد الموقع، كيصاوب ليستة الزيادة فـ 3 دقايق، بالأثمنة ديال المغرب:" },
  valise: { fr: "Valise maternité", en: "Hospital bag", ar: "صاك الولادة" },
  sbou3: { fr: "Organiser le Sbou3", en: "Planning the Sbou3", ar: "تنظيم السبوع" },
  liste: { fr: "Liste de naissance au Maroc", en: "Baby registry in Morocco", ar: "ليستة الزيادة فالمغرب" },
};

export function SiteFooter({ locale }: { locale: Locale }) {
  const t = messages(locale);
  const wa = `https://wa.me/?text=${encodeURIComponent(`${L.shareMsg[locale]} ${SITE_URL}/${locale}`)}`;
  return (
    <footer className="bg-footer">
      <div className="mx-auto grid max-w-5xl gap-10 px-4 py-14 text-sm sm:grid-cols-3 sm:text-center">
        <div className="space-y-3">
          <p className="font-semibold text-ink">{L.explore[locale]}</p>
          <nav className="flex flex-col gap-1.5 text-ink-soft">
            <Link href={`/${locale}/quiz`} className="underline-offset-4 hover:underline">{t.navQuiz}</Link>
            <Link href={`/${locale}/ma-liste`} className="underline-offset-4 hover:underline">{t.navList}</Link>
            <Link href={`/${locale}/confidentialite`} className="underline-offset-4 hover:underline">{t.privacy}</Link>
          </nav>
        </div>
        <div className="space-y-3">
          <p className="font-semibold text-ink">{L.guides[locale]}</p>
          <nav className="flex flex-col gap-1.5 text-ink-soft">
            <Link href="/fr/guides/liste-de-naissance-maroc" className="underline-offset-4 hover:underline">{L.liste[locale]}</Link>
            <Link href="/fr/guides/valise-maternite" className="underline-offset-4 hover:underline">{L.valise[locale]}</Link>
            <Link href="/fr/guides/sbou3" className="underline-offset-4 hover:underline">{L.sbou3[locale]}</Link>
          </nav>
        </div>
        <div className="space-y-3">
          <p className="font-semibold text-ink">{L.share[locale]}</p>
          <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-ink-soft underline-offset-4 hover:underline">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-6 w-6 fill-current text-ink"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.6-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 2s.8 2.3 1 2.5c.1.2 1.6 2.5 3.9 3.5 1.5.6 2 .7 2.8.6.4-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2l-.4-.4z" /></svg>
            {L.shareWa[locale]}
          </a>
        </div>
      </div>
      <div className="mx-auto flex max-w-5xl flex-col items-center gap-3 border-t border-line px-4 py-8 text-center text-xs text-muted">
        <Logo />
        <p className="max-w-md">{t.footerAbout}</p>
        <p className="max-w-md">{t.disclaimer}</p>
        <p>© {new Date().getFullYear()} Mamanona</p>
      </div>
    </footer>
  );
}
