import type { Locale } from "@mamanona/shared";

/**
 * Guide pas à pas (demande d'El Mehdi, 2026-11-22 : « un guide un par un, fais ça, fais ça ») :
 * une petite bulle noire (choix d'El Mehdi, 2026-11-22) qui flotte juste au-dessus de la seule chose à toucher maintenant
 * (choix, champ ou bouton), de l'accueil jusqu'au partage de la liste.
 */
export const GUIDE = {
  start: { fr: "Commence ici", en: "Start here", ar: "ابدئي من هنا" },
  pick: { fr: "Choisis une réponse", en: "Pick an answer", ar: "اختاري إجابة" },
  name: { fr: "Écris le prénom de bébé", en: "Type baby's name", ar: "اكتبي اسم المولود" },
  next: { fr: "Appuie ici pour continuer", en: "Tap here to continue", ar: "اضغطي هنا للمتابعة" },
  topics: { fr: "Choisis un ou plusieurs thèmes", en: "Pick one or more topics", ar: "اختاري موضوعًا أو أكثر" },
  create: { fr: "Garde les cadeaux cochés, puis crée ta liste", en: "Keep the ticked gifts, then create your list", ar: "أبقي الهدايا المختارة، ثم أنشئي قائمتك" },
  account: { fr: "Remplis les cases une par une", en: "Fill in the fields one by one", ar: "املئي الخانات واحدة تلو الأخرى" },
  share: { fr: "Envoie ta liste à tes proches", en: "Send your list to your loved ones", ar: "أرسلي قائمتك إلى أحبّتك" },
} as const;

export function GuideHint({ text, locale, className = "" }: { text: keyof typeof GUIDE; locale: Locale; className?: string }) {
  return (
    <p className={`guide-hint ${className}`}>
      <span><span aria-hidden="true">👇</span>{GUIDE[text][locale]}</span>
    </p>
  );
}
