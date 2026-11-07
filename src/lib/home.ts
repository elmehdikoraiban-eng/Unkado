import type { Text } from "@/lib/i18n/locales";

/** Textes de la page d'accueil, dans les trois langues. */
export const HOME = {
  announce: {
    fr: "Gratuit pour toutes les mamans · Votre liste en 3 minutes, sans inscription",
    en: "Free for every mum · Your list in 3 minutes, no sign-up",
    ar: "فابور لكل ماما · الليستة ديالك فـ 3 دقايق، بلا تسجيل",
  },
  heroTitle: {
    fr: "Perdue devant\nla liste bébé ?",
    en: "Lost in\nthe baby list?",
    ar: "واش تلفتي\nفليستة ديال البيبي؟",
  },
  heroText: {
    fr: "La liste de naissance pensée\npour les mamans marocaines.",
    en: "The baby registry made\nfor mums living in Morocco.",
    ar: "ليستة الزيادة اللي مفكّرة خصيصا\nلكل الماماوات اللي فالمغرب.",
  },
  heroAlt: {
    fr: "Le bras d'un bébé tendu vers le bouton",
    en: "A baby's arm reaching toward the button",
    ar: "بيبي كيمدّ يدّو",
  },
  heroCta: { fr: "Créer ma liste", en: "Create my list", ar: "صاوبي الليستة ديالي" },

  benefits: [
    { img: "/photos/sommeil.webp", title: { fr: "Ne rien oublier", en: "Forget nothing", ar: "ما تنساي والو" }, alt: { fr: "Un nouveau-né endormi dans une couverture en laine", en: "A newborn asleep in a knit blanket", ar: "بيبي ناعس فغطا ديال الصوف" } },
    { img: "/photos/maman.webp", title: { fr: "Pensée pour le Maroc", en: "Made for Morocco", ar: "مفكّرة للمغرب" }, alt: { fr: "Une maman souriante qui serre son bébé", en: "A smiling mum hugging her baby", ar: "ماما فرحانة حاضنة البيبي ديالها" } },
    { img: "/photos/pieds.webp", title: { fr: "Ne pas trop dépenser", en: "Don't overspend", ar: "ما تصرفيش بزاف" }, alt: { fr: "Les petits pieds d'un bébé dans les mains de sa mère", en: "A baby's tiny feet in a mother's hands", ar: "رجلين البيبي فيدين مّو" } },
    { img: "/photos/cadeaux.webp", title: { fr: "Zéro cadeau en double", en: "No duplicate gifts", ar: "حتى هدية ما تتعاود" }, alt: { fr: "Des vêtements de bébé pliés à côté d'une boîte cadeau", en: "Folded baby clothes next to a gift box", ar: "حوايج البيبي مطويين حدا علبة ديال الكادو" } },
    { img: "/photos/jeu.webp", title: { fr: "Utile, pas encombrant", en: "Useful, not clutter", ar: "مفيد، ماشي معمّر" }, alt: { fr: "Un bébé assis qui rit avec un jouet en bois", en: "A seated baby laughing with a wooden toy", ar: "بيبي جالس كيضحك مع لعبة ديال العود" } },
  ] satisfies Array<{ img: string; title: Text; alt: Text }>,

  sortTitle: { fr: "Moins d'achats, plus de sérénité", en: "Fewer purchases, more peace of mind", ar: "شرا قليل، راحة كثيرة" },
  sortText: {
    fr: "Mamanona garde l'utile et retire ce qui encombre, selon votre vie et votre budget.",
    en: "Mamanona keeps what's useful and drops the clutter, based on your life and budget.",
    ar: "Mamanona كيخلي المفيد وكيحيد اللي كيعمّر بلا فايدة، على حساب حياتك والميزانية ديالك.",
  },
  keptLabel: { fr: "Gardé", en: "Kept", ar: "خلّيناه" },
  removedLabel: { fr: "Retiré", en: "Removed", ar: "حيّدناه" },
  kept: [
    { fr: "Un siège auto neuf, dès la sortie de maternité", en: "A new car seat, from the trip home", ar: "كرسي طوموبيل جديد، من نهار الخروج من الماطيرنيتي" },
    { fr: "Des gigoteuses à la place des couvertures", en: "Sleeping bags instead of blankets", ar: "صاك النعاس فبلاصة الغطا" },
    { fr: "Les soins essentiels de parapharmacie", en: "Essential pharmacy care products", ar: "منتوجات العناية الضرورية من البارافارماسي" },
  ] satisfies Text[],
  removed: [
    { fr: "Couette, oreiller et tour de lit", en: "Duvet, pillow and cot bumper", ar: "المانطة، المخدة ودورة الناموسية" },
    { fr: "Dix tenues en taille naissance", en: "Ten newborn-size outfits", ar: "عشرة ديال اللبسات قياس الزيادة" },
    { fr: "Les gadgets dont personne ne se sert", en: "Gadgets nobody ever uses", ar: "الحوايج اللي حتى واحد ما كيستعملهم" },
  ] satisfies Text[],
  sortCta: { fr: "Lire le guide complet", en: "Read the full guide", ar: "قراي الدليل كامل" },

  howTitle: { fr: "Trois minutes, et c'est prêt", en: "Three minutes, and it's ready", ar: "تلت دقايق، وكلشي واجد" },
  howText: {
    fr: "Quelques questions, une liste en dirhams, et toute la famille participe.",
    en: "A few questions, a list in dirhams, and the whole family joins in.",
    ar: "شي أسئلة، ليستة بالدرهم، والعائلة كاملة كتشارك.",
  },
  steps: [
    { n: "01", img: "/illus/etape-1.webp", alt: { fr: "Illustration : une future maman répond aux questions sur son téléphone", en: "A mum-to-be answering questions on her phone", ar: "ماما حاملة كتجاوب على الأسئلة فالتيليفون" }, title: { fr: "Vous répondez", en: "You answer", ar: "كتجاوبي" }, text: { fr: "Qui vous êtes, le prénom de bébé, les sujets qui comptent.", en: "Who you are, baby's name, the topics that matter.", ar: "شكون نتي، سمية البيبي، والمواضيع اللي مهمين." } },
    { n: "02", img: "/illus/etape-2.webp", alt: { fr: "Illustration : une liste cochée avec une poussette, un body, un biberon et des pièces", en: "A ticked checklist with a stroller, a onesie and a budget", ar: "ليستة معلّمة مع كروسة، بودي والميزانية" }, title: { fr: "Votre liste est prête", en: "Your list is ready", ar: "الليستة ديالك واجدة" }, text: { fr: "Les bons produits, avec leur prix en dirhams.", en: "The right products, priced in dirhams.", ar: "الحوايج المزيانين، بالثمن ديالهم بالدرهم." } },
    { n: "03", img: "/illus/etape-3.webp", alt: { fr: "Illustration : la famille tient des cadeaux, avec un téléphone et un message", en: "A shared link and family members giving gifts", ar: "رابط مبارطاجي والعائلة كتهدي الكادوات" }, title: { fr: "La famille offre", en: "Family gives", ar: "العائلة كتهدي" }, text: { fr: "Un lien WhatsApp, et chacun offre un cadeau.", en: "One WhatsApp link, and everyone gives a gift.", ar: "رابط واتساب، وكل واحد كيهدي حاجة." } },
  ] satisfies Array<{ n: string; img: string; alt: Text; title: Text; text: Text }>,

  catTitle: { fr: "Tout ce qu'il faut, rien de trop", en: "Everything you need, nothing more", ar: "كلشي اللي خاص، بلا زيادة" },
  fromPrice: { fr: "Dès", en: "From", ar: "من" },
  newBadge: { fr: "Nouveau", en: "New", ar: "جديد" },
  seeAll: { fr: "Voir ma liste complète", en: "See my full list", ar: "شوفي الليستة كاملة" },

  editTitle: { fr: "Le Mamanona Edit", en: "The Mamanona Edit", ar: "نصائح Mamanona" },

  faqTitle: { fr: "Questions fréquentes", en: "FAQ", ar: "الأسئلة المتكررة" },
  faq: [
    {
      q: { fr: "Mamanona est-il vraiment gratuit ?", en: "Is Mamanona really free?", ar: "واش Mamanona فابور بصح؟" },
      a: { fr: "Oui. Le questionnaire, la liste et le partage sont gratuits, sans compte ni carte bancaire.", en: "Yes. The questionnaire, the list and sharing are free, with no account or card.", ar: "إيه. الأسئلة، الليستة والبارطاج فابور، بلا حساب بلا كارط بنكية." },
    },
    {
      q: { fr: "Les prix sont-ils exacts ?", en: "Are the prices exact?", ar: "واش الأثمنة مضبوطة؟" },
      a: { fr: "Ce sont des prix indicatifs en dirhams, pour vous aider à prévoir un budget. Vérifiez-les en magasin : ils changent selon les villes et les promotions.", en: "They are indicative prices in dirhams to help you plan a budget. Check them in store: they vary by city and promotion.", ar: "هادو أثمنة تقريبية بالدرهم باش تحسبي الميزانية. تأكدي منهم فالمحل: كيتبدلو على حساب المدينة والبروموسيونات." },
    },
    {
      q: { fr: "Comment fonctionne le partage avec la famille ?", en: "How does sharing with family work?", ar: "كيفاش كيخدم البارطاج مع العائلة؟" },
      a: { fr: "Vous créez un lien en bas de votre liste et l'envoyez sur WhatsApp. Chacun choisit un cadeau et le réserve à son prénom : les autres voient qu'il est pris.", en: "You create a link at the bottom of your list and send it on WhatsApp. Everyone picks a gift and reserves it in their name: others see it's taken.", ar: "كتصاوبي رابط لتحت فالليستة وكتصيفطيه فالواتساب. كل واحد كيختار هدية وكيحجزها بسميتو: الآخرين كيشوفو بلي تاخدات." },
    },
    {
      q: { fr: "Et si ce n'est pas mon premier bébé ?", en: "What if this isn't my first baby?", ar: "وإلا ماشي أول بيبي ليا؟" },
      a: { fr: "La liste met à part ce que vous avez sans doute déjà (poussette, lit, baignoire…). Ces articles ne comptent pas dans le total, sauf si vous les ajoutez.", en: "The list sets aside what you probably already own (stroller, cot, bath…). They don't count in the total unless you add them.", ar: "الليستة كتحط بوحدهم الحوايج اللي غالبا عندك ديجا (الكروسة، الناموسية، البانيو…). ما محسوبينش فالمجموع حتى تزيديهم." },
    },
    {
      q: { fr: "Mes données sont-elles protégées ?", en: "Is my data protected?", ar: "واش المعلومات ديالي محمية؟" },
      a: { fr: "Vos réponses restent dans votre navigateur. Seule une liste que vous choisissez de partager est enregistrée, avec le prénom indiqué.", en: "Your answers stay in your browser. Only a list you choose to share is saved, with the first name you enter.", ar: "الأجوبة ديالك كيبقاو فالمتصفح. غير الليستة اللي بغيتي تبارطاجي هي اللي كتسجّل، مع السمية اللي كتبتي." },
    },
    {
      q: { fr: "Mamanona remplace-t-il l'avis d'un professionnel ?", en: "Does Mamanona replace professional advice?", ar: "واش Mamanona كيعوّض رأي المختص؟" },
      a: { fr: "Non. Pour toute question de santé, demandez à votre médecin, à votre sage-femme ou au pédiatre.", en: "No. For any health question, ask your doctor, midwife or paediatrician.", ar: "لا. فأي سؤال على الصحة، سولي الطبيب، القابلة ولا طبيب الأطفال." },
    },
  ] satisfies Array<{ q: Text; a: Text }>,

  bandTitle: {
    fr: "Bébé a besoin de beaucoup d'amour. Pas de tout le magasin.",
    en: "Baby needs a lot of love. Not the whole shop.",
    ar: "البيبي محتاج بزاف ديال الحنان. ماشي المحل كامل.",
  },
  bandText: { fr: "Utile. Adaptée au Maroc. Gratuite.", en: "Useful. Made for Morocco. Free.", ar: "مفيدة. مفكّرة للمغرب. فابور." },
  bandCta: { fr: "Créer ma liste", en: "Create my list", ar: "صاوبي الليستة ديالي" },
} as const;
