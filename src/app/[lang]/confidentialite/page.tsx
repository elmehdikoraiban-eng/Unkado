import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale, type Locale } from "@/lib/i18n/locales";
import { messages } from "@/lib/i18n/messages";

const TEXT: Record<Locale, string[]> = {
  fr: [
    "Mamanona ne demande ni compte, ni e-mail, ni téléphone pour créer une liste.",
    "Vos réponses au questionnaire et vos choix restent dans votre navigateur.",
    "Si vous partagez votre liste, nous enregistrons le prénom que vous indiquez et les articles partagés. Quand un proche réserve un cadeau, nous enregistrons le prénom qu'il indique. Ces informations sont visibles par toute personne qui a le lien.",
    "Pour supprimer une liste partagée, écrivez-nous en indiquant son lien.",
  ],
  en: [
    "Mamanona asks for no account, email or phone number to create a list.",
    "Your questionnaire answers and choices stay in your browser.",
    "If you share your list, we store the first name you enter and the shared items. When someone reserves a gift, we store the first name they enter. Anyone with the link can see this information.",
    "To delete a shared list, write to us with its link.",
  ],
  ar: [
    "Mamanona ما كيطلب لا حساب لا إيميل لا تيليفون باش تصاوبي ليستة.",
    "الأجوبة ديالك والاختيارات ديالك كيبقاو فالمتصفح ديالك.",
    "إلا بارطاجيتي الليستة، كنسجلو السمية اللي كتبتي والحوايج اللي بارطاجيتي. منين شي واحد كيحجز هدية، كنسجلو السمية اللي كتب. أي واحد عندو الرابط يقدر يشوف هاد المعلومات.",
    "باش تمسحي ليستة مبارطاجة، كتبي لينا مع الرابط ديالها.",
  ],
};

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return { title: messages(lang).privacy, alternates: { canonical: `/${lang}/confidentialite` } };
}

export default async function Privacy({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-3xl font-medium tracking-tight">{messages(lang).privacy}</h1>
      <div className="prose-guide mt-6">{TEXT[lang].map((p) => <p key={p}>{p}</p>)}</div>
    </div>
  );
}
