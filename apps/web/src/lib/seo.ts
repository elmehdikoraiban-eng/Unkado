import { BRAND, type Locale } from "@mamanona/shared";
import { SITE_URL } from "@/lib/site";

/**
 * Réglages SEO communs (audit du 2026-11-23).
 * - Image d'aperçu par défaut (WhatsApp, Facebook…) quand la page n'en donne pas.
 * - Une description courte (moins de 155 caractères) et propre à chaque page de texte, au lieu de la description de l'accueil.
 */
export const DEFAULT_OG_IMAGE = "/og-unkado.jpg";

/** Clé : l'adresse sans la langue (« /faq »). */
export const PAGE_DESC: Record<string, Record<Locale, string>> = {
  "/a-propos": {
    fr: `${BRAND} est né au Maroc pour simplifier les listes de cadeaux : une liste claire, partagée sur WhatsApp, sans doublon. Découvre notre histoire.`,
    en: `${BRAND} was born in Morocco to make gift lists simple: one clear list, shared on WhatsApp, with no duplicates. Read our story.`,
    ar: `وُلد ${BRAND} في المغرب لتبسيط قوائم الهدايا: قائمة واضحة تُشارَك عبر واتساب، دون تكرار. تعرّفي على قصتنا.`,
  },
  "/comment-ca-marche": {
    fr: "Crée ta liste en quelques questions, garde les idées qui te plaisent, partage le lien : chacun de tes proches choisit un cadeau, sans doublon.",
    en: "Answer a few questions, keep the ideas you like, share the link: each of your loved ones picks a gift, with no duplicates.",
    ar: "أجيبي عن بضعة أسئلة، واحتفظي بالأفكار التي تعجبك، وشاركي الرابط: يختار كل واحد من أحبّتك هدية، دون تكرار.",
  },
  "/faq": {
    fr: `C’est gratuit ? Comment partager ma liste ? Comment offrir un cadeau ? Les réponses aux questions fréquentes sur ${BRAND}.`,
    en: `Is it free? How do I share my list? How do I give a gift? Answers to the most common questions about ${BRAND}.`,
    ar: `هل هو مجاني؟ كيف أشارك قائمتي؟ كيف أقدّم هدية؟ إجابات عن الأسئلة المتكررة حول ${BRAND}.`,
  },
  "/quiz": {
    fr: "Crée ta liste de cadeaux gratuite en quelques questions : naissance, mariage, anniversaire… Prix en dirhams, partage sur WhatsApp.",
    en: "Make your free gift list in a few questions: baby, wedding, birthday… Prices in dirhams, shared on WhatsApp.",
    ar: "أنشئي قائمة هداياك المجانية ببضعة أسئلة: ولادة، زفاف، عيد ميلاد… الأسعار بالدرهم، والمشاركة عبر واتساب.",
  },
  "/contact": {
    fr: `Une question sur ta liste, un cadeau ou ton compte ? Écris à l’équipe ${BRAND}, on te répond par e-mail ou par téléphone.`,
    en: `A question about your list, a gift or your account? Write to the ${BRAND} team, we reply by email or phone.`,
    ar: `سؤال حول قائمتك أو هدية أو حسابك؟ راسلي فريق ${BRAND}، وسنجيبك عبر البريد الإلكتروني أو الهاتف.`,
  },
  "/presse": {
    fr: `Espace presse ${BRAND} : articles, vidéos et contact pour les journalistes.`,
    en: `${BRAND} press room: articles, videos and contact for journalists.`,
    ar: `ركن الصحافة في ${BRAND}: مقالات، فيديوهات، وتواصل للصحفيين.`,
  },
  "/cgu": {
    fr: `Conditions générales d’utilisation de ${BRAND} : création des listes, partage, cadeaux et responsabilités.`,
    en: `${BRAND} terms of use: creating lists, sharing, gifts and responsibilities.`,
    ar: `شروط استخدام ${BRAND}: إنشاء القوائم، المشاركة، الهدايا والمسؤوليات.`,
  },
  "/confidentialite": {
    fr: `Quelles données ${BRAND} garde, pourquoi, et comment les modifier ou les supprimer.`,
    en: `What data ${BRAND} keeps, why, and how to change or delete it.`,
    ar: `ما البيانات التي يحتفظ بها ${BRAND}، ولماذا، وكيف تعدّلينها أو تحذفينها.`,
  },
  "/mentions-legales": {
    fr: `Mentions légales de ${BRAND} : éditeur du site, hébergement et contact.`,
    en: `${BRAND} legal notice: site publisher, hosting and contact.`,
    ar: `المعلومات القانونية لـ${BRAND}: ناشر الموقع، الاستضافة والتواصل.`,
  },
  "/livraison-paiement": {
    fr: `Livraison et paiement sur ${BRAND} : délais, villes livrées et moyens de paiement au Maroc.`,
    en: `Delivery and payment on ${BRAND}: times, cities served and payment methods in Morocco.`,
    ar: `التوصيل والدفع في ${BRAND}: الآجال، المدن المشمولة ووسائل الدفع في المغرب.`,
  },
};

/** Infos pour Google sur l'accueil : le site et l'entreprise (nom, logo, réseaux). */
export function homeJsonLd(lang: Locale) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${SITE_URL}/#organization`,
        name: BRAND,
        url: SITE_URL,
        logo: `${SITE_URL}/icon-512.png`,
        description: "Site marocain gratuit pour créer une liste de cadeaux (naissance, mariage, anniversaire…) et la partager sur WhatsApp, sans doublon.",
        areaServed: { "@type": "Country", name: "Maroc" },
        knowsLanguage: ["fr", "ar", "en"],
        contactPoint: { "@type": "ContactPoint", contactType: "customer support", url: `${SITE_URL}/fr/contact`, availableLanguage: ["French", "Arabic", "English"] },
        sameAs: ["https://www.facebook.com/unkado.ma", "https://www.instagram.com/unkado.ma", "https://www.linkedin.com/company/unkado"],
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        name: BRAND,
        url: SITE_URL,
        inLanguage: lang === "ar" ? "ar-MA" : lang === "en" ? "en" : "fr-MA",
        publisher: { "@id": `${SITE_URL}/#organization` },
      },
    ],
  };
}
