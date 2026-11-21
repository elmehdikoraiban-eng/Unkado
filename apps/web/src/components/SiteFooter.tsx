import Link from "@/components/Link";
import { SALES } from "@mamanona/shared";
import { Logo } from "@/components/Logo";
import type { Locale, Text } from "@mamanona/shared";
import { messages } from "@/lib/i18n/messages";
import { SITE_URL } from "@/lib/site";
import { BRAND } from "@mamanona/shared";

const L: Record<string, Text> = {
  explore: { fr: `${BRAND}`, en: `${BRAND}`, ar: `${BRAND}` },
  contact: { fr: "Nous contacter", en: "Contact us", ar: "تواصلي معنا" },
  guides: { fr: "Nos guides", en: "Our guides", ar: "نصائحنا" },
  share: { fr: "Faire connaître", en: "Spread the word", ar: "عرّفي بنا" },
  shareWa: { fr: `Envoyer ${BRAND} à une amie sur WhatsApp`, en: `Send ${BRAND} to a friend on WhatsApp`, ar: `أرسلي ${BRAND} لصديقتك عبر واتساب` },
  shareMsg: { fr: `Regarde ${BRAND} : tu crées ta liste de cadeaux en 3 minutes, pour une naissance, un mariage ou un anniversaire, et tes proches offrent.`, en: `Look at ${BRAND}: you make your gift list in 3 minutes, for a baby, a wedding or a birthday, and your loved ones give.`, ar: "اطّلعي على هذا الموقع، تُنشئين فيه قائمة الهدايا في 3 دقائق، للولادة أو الزفاف أو عيد الميلاد:" },
  valise: { fr: "Valise maternité", en: "Hospital bag", ar: "حقيبة الولادة" },
  sbou3: { fr: "Organiser le Sbou3", en: "Planning the Sbou3", ar: "تنظيم حفل السبوع" },
  liste: { fr: "Liste de naissance au Maroc", en: "Baby registry in Morocco", ar: "قائمة الولادة في المغرب" },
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
            <Link href={`/${locale}/moi`} className="underline-offset-4 hover:underline">{t.navList}</Link>
            <Link href={`/${locale}/a-propos`} className="underline-offset-4 hover:underline">{t.about}</Link>
            <Link href={`/${locale}/contact`} className="underline-offset-4 hover:underline">{L.contact[locale]}</Link>
            <Link href={`/${locale}/confidentialite`} className="underline-offset-4 hover:underline">{t.privacy}</Link>
            <Link href={`/${locale}/comment-ca-marche`} className="underline-offset-4 hover:underline">{t.howItWorks}</Link>
            <Link href={`/${locale}/faq`} className="underline-offset-4 hover:underline">{t.faq}</Link>
            {SALES && <Link href={`/${locale}/livraison-paiement`} className="underline-offset-4 hover:underline">{t.shipping}</Link>}
            <Link href={`/${locale}/cgu`} className="underline-offset-4 hover:underline">{t.terms}</Link>
            <Link href={`/${locale}/mentions-legales`} className="underline-offset-4 hover:underline">{t.legal}</Link>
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
          <a href={wa} target="_blank" rel="noopener noreferrer" className="text-ink-soft underline-offset-4 hover:underline">
            {L.shareWa[locale]}
          </a>
        </div>
      </div>
      <div className="mx-auto flex max-w-5xl flex-col items-center gap-3 border-t border-line px-4 py-8 text-center text-xs text-muted">
        <Logo />
        <p className="max-w-md">{t.footerAbout}</p>
        <p className="max-w-md">{t.disclaimer}</p>
        <p>© {new Date().getFullYear()} {BRAND}</p>
      </div>
    </footer>
  );
}
