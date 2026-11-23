import { BRAND, type Locale } from "@mamanona/shared";

/**
 * Texte sous le quiz des pages occasion (/fr/liste-de-naissance…), pour que Google comprenne la page
 * (audit SEO du 2026-11-23, choix d'El Mehdi : « Tout, avec le texte »). Arabe classique, féminin comme les intros.
 */
type T = Record<Locale, string>;
type OccSeo = { h: T; p: T; ideas: T };

export const OCC_SEO: Record<string, OccSeo> = {
  naissance: {
    h: { fr: "Liste de naissance au Maroc : comment ça marche", en: "Baby registry in Morocco: how it works", ar: "قائمة الولادة في المغرب: كيف تعمل" },
    p: {
      fr: "Réponds à quelques questions (premier bébé, logement, saison, allaitement, budget) et ta liste de naissance se prépare toute seule : valise maternité, sommeil, repas, change, soins, sorties, et même le Sbou3. Les prix sont en dirhams, avec des produits de magasins au Maroc. Tu gardes ce qui te plaît, tu ajoutes tes propres idées, puis tu partages la liste à ta famille.",
      en: "Answer a few questions (first baby, home, season, feeding, budget) and your baby registry builds itself: hospital bag, sleep, feeding, changing, care, outings, and even the Sbou3. Prices are in dirhams, with products from shops in Morocco. Keep what you like, add your own ideas, then share the list with your family.",
      ar: "أجيبي عن بضعة أسئلة (المولود الأول، السكن، الموسم، الرضاعة، الميزانية) فتُعَدّ قائمة ولادتك تلقائيًا: حقيبة الولادة، النوم، التغذية، تغيير الحفاض، العناية، النزهات، وحتى السبوع. الأسعار بالدرهم، ومنتجات من متاجر في المغرب. احتفظي بما يعجبك، وأضيفي أفكارك، ثم شاركي القائمة مع عائلتك.",
    },
    ideas: { fr: "Voir les idées de cadeaux de naissance", en: "See new baby gift ideas", ar: "اطّلعي على أفكار الهدايا للولادة" },
  },
  mariage: {
    h: { fr: "Liste de mariage au Maroc : comment ça marche", en: "Wedding registry in Morocco: how it works", ar: "قائمة الزفاف في المغرب: كيف تعمل" },
    p: {
      fr: "Choisis tes thèmes (cuisine, art de la table, linge de maison, salon, voyage de noces) et reçois une liste de mariage avec des prix en dirhams. Tu la complètes avec tes propres cadeaux, puis tu partages le lien à tes invités : chacun voit ce qui reste à offrir, et tu évites les doublons.",
      en: "Pick your themes (kitchen, tableware, household linen, living room, honeymoon) and get a wedding registry with prices in dirhams. Add your own gifts, then share the link with your guests: everyone sees what is left to give, and you avoid duplicates.",
      ar: "اختاري المواضيع (المطبخ، أواني المائدة، المفروشات، الصالون، سفر شهر العسل) واحصلي على قائمة زفاف بأسعار بالدرهم. أكمليها بهداياك الخاصة، ثم شاركي الرابط مع ضيوفك: يرى كل واحد ما بقي ليُهدى، وتتجنّبين التكرار.",
    },
    ideas: { fr: "Voir les idées de cadeaux de mariage", en: "See wedding gift ideas", ar: "اطّلعي على أفكار الهدايا للزفاف" },
  },
  fiancailles: {
    h: { fr: "Liste de fiançailles : comment ça marche", en: "Engagement gift list: how it works", ar: "قائمة الخطوبة: كيف تعمل" },
    p: {
      fr: "Bijoux, parfums, belle vaisselle, déco du salon : choisis tes thèmes et reçois des idées avec des prix en dirhams. Garde celles qui te plaisent, ajoute les tiennes et partage ta liste de fiançailles à tes proches sur WhatsApp.",
      en: "Jewellery, perfume, fine tableware, living room decor: pick your themes and get ideas with prices in dirhams. Keep the ones you like, add your own and share your engagement list with your loved ones on WhatsApp.",
      ar: "الذهب، العطور، الأواني الجميلة، ديكور الصالون: اختاري المواضيع واحصلي على أفكار بأسعار بالدرهم. احتفظي بما يعجبك، وأضيفي أفكارك، وشاركي قائمة خطوبتك مع أحبّتك عبر واتساب.",
    },
    ideas: { fr: "Voir les idées de cadeaux de fiançailles", en: "See engagement gift ideas", ar: "اطّلعي على أفكار الهدايا للخطوبة" },
  },
  anniversaire: {
    h: { fr: "Liste d’anniversaire : comment ça marche", en: "Birthday gift list: how it works", ar: "قائمة عيد الميلاد: كيف تعمل" },
    p: {
      fr: "Pour un enfant ou pour un adulte, crée une liste d’anniversaire claire en quelques questions, avec des idées et des prix en dirhams. Ajoute tes envies, partage le lien, et chacun choisit un cadeau différent.",
      en: "For a child or an adult, make a clear birthday list in a few questions, with ideas and prices in dirhams. Add your wishes, share the link, and everyone picks a different gift.",
      ar: "لطفل أو لشخص بالغ، أنشئي قائمة عيد ميلاد واضحة ببضعة أسئلة، مع أفكار وأسعار بالدرهم. أضيفي رغباتك، وشاركي الرابط، فيختار كل واحد هدية مختلفة.",
    },
    ideas: { fr: "Voir les idées de cadeaux d’anniversaire", en: "See birthday gift ideas", ar: "اطّلعي على أفكار الهدايا لعيد الميلاد" },
  },
  maison: {
    h: { fr: "Liste de crémaillère : comment ça marche", en: "Housewarming gift list: how it works", ar: "قائمة المنزل الجديد: كيف تعمل" },
    p: {
      fr: "Nouvelle maison ou nouvel appartement ? Choisis tes pièces et tes besoins (cuisine, table, linge, salon, électroménager, bricolage) et reçois une liste de crémaillère avec des prix en dirhams. Tes proches t’aident à t’installer, sans offrir deux fois la même chose.",
      en: "New house or flat? Pick your rooms and needs (kitchen, table, linen, living room, appliances, DIY) and get a housewarming list with prices in dirhams. Your loved ones help you settle in, without giving the same thing twice.",
      ar: "منزل جديد أو شقة جديدة؟ اختاري الغرف والحاجيات (المطبخ، المائدة، المفروشات، الصالون، الأجهزة المنزلية، أدوات الإصلاح) واحصلي على قائمة بأسعار بالدرهم. يساعدك أحبّتك على الاستقرار، دون أن يُهدى الشيء نفسه مرتين.",
    },
    ideas: { fr: "Voir les idées de cadeaux de crémaillère", en: "See housewarming gift ideas", ar: "اطّلعي على أفكار الهدايا للمنزل الجديد" },
  },
  aid: {
    h: { fr: "Cadeaux de l’Aïd et du Ramadan : comment ça marche", en: "Eid and Ramadan gifts: how it works", ar: "هدايا العيد ورمضان: كيف تعمل" },
    p: {
      fr: "Tenues de fête, gâteaux, jouets pour les enfants, belle table pour le ftour : prépare une liste pour l’Aïd ou le Ramadan avec des prix en dirhams, et partage-la à la famille pour que chacun sache quoi offrir.",
      en: "Festive outfits, pastries, toys for the kids, a lovely table for iftar: make an Eid or Ramadan list with prices in dirhams, and share it with the family so everyone knows what to give.",
      ar: "ملابس العيد، الحلويات، ألعاب الأطفال، مائدة جميلة للفطور: حضّري قائمة للعيد أو لرمضان بأسعار بالدرهم، وشاركيها مع العائلة ليعرف كل واحد ماذا يُهدي.",
    },
    ideas: { fr: "Voir les idées de cadeaux pour l’Aïd", en: "See Eid gift ideas", ar: "اطّلعي على أفكار الهدايا للعيد" },
  },
  diplome: {
    h: { fr: "Cadeaux de diplôme : comment ça marche", en: "Graduation gifts: how it works", ar: "هدايا التخرّج: كيف تعمل" },
    p: {
      fr: "Bac, licence ou master : un ordinateur, un voyage, un beau stylo. Crée ta liste de diplôme avec des idées et des prix en dirhams, puis partage-la : tes proches fêtent ta réussite avec un cadeau utile.",
      en: "High school diploma, bachelor’s or master’s: a laptop, a trip, a fine pen. Make your graduation list with ideas and prices in dirhams, then share it: your loved ones celebrate your success with a useful gift.",
      ar: "البكالوريا، الإجازة أو الماستر: حاسوب، سفر، قلم جميل. أنشئي قائمة تخرّجك بأفكار وأسعار بالدرهم، ثم شاركيها: يحتفل أحبّتك بنجاحك بهدية مفيدة.",
    },
    ideas: { fr: "Voir les idées de cadeaux de diplôme", en: "See graduation gift ideas", ar: "اطّلعي على أفكار الهدايا للتخرّج" },
  },
  autre: {
    h: { fr: "Liste de cadeaux en ligne : comment ça marche", en: "Online gift list: how it works", ar: "قائمة الهدايا عبر الإنترنت: كيف تعمل" },
    p: {
      fr: "Une occasion à toi ? Choisis tes thèmes, garde les idées qui te plaisent (avec des prix en dirhams), ajoute tes propres cadeaux et partage ta liste sur WhatsApp. Tes proches voient ce qui reste à offrir.",
      en: "Your own occasion? Pick your themes, keep the ideas you like (with prices in dirhams), add your own gifts and share your list on WhatsApp. Your loved ones see what is left to give.",
      ar: "مناسبتك الخاصة؟ اختاري المواضيع، واحتفظي بالأفكار التي تعجبك (بأسعار بالدرهم)، وأضيفي هداياك الخاصة وشاركي قائمتك عبر واتساب. يرى أحبّتك ما بقي ليُهدى.",
    },
    ideas: { fr: "Voir les idées de cadeaux", en: "See gift ideas", ar: "اطّلعي على أفكار الهدايا" },
  },
};

/** Les 3 mêmes questions sur chaque page occasion. */
export const OCC_FAQ: Record<Locale, { q: string; a: string }[]> = {
  fr: [
    { q: `${BRAND}, c’est gratuit ?`, a: "Oui. Créer ta liste, la modifier et la partager ne coûte rien." },
    { q: "Comment mes proches voient ma liste ?", a: "Tu leur envoies le lien, par exemple sur WhatsApp. Ils ouvrent la liste et voient ce qui reste à offrir." },
    { q: "Comment éviter les cadeaux en double ?", a: "Quand un proche choisit un cadeau, il appuie sur « Je l’offre » : les autres voient qu’il est déjà pris." },
  ],
  en: [
    { q: `Is ${BRAND} free?`, a: "Yes. Creating, editing and sharing your list cost nothing." },
    { q: "How do my loved ones see my list?", a: "Send them the link, for example on WhatsApp. They open the list and see what is left to give." },
    { q: "How do I avoid duplicate gifts?", a: "When someone picks a gift, they tap « I’ll give it »: everyone else sees it is already taken." },
  ],
  ar: [
    { q: `هل ${BRAND} مجاني؟`, a: "نعم. إنشاء قائمتك وتعديلها ومشاركتها لا يكلّف شيئًا." },
    { q: "كيف يرى أحبّتي قائمتي؟", a: "أرسلي لهم الرابط، عبر واتساب مثلًا. يفتحون القائمة ويرون ما بقي ليُهدى." },
    { q: "كيف أتجنّب تكرار الهدايا؟", a: "عندما يختار أحدهم هدية، يضغط على « سأهديه أنا »: فيرى الآخرون أنها محجوزة." },
  ],
};

export const OCC_FAQ_TITLE: T = { fr: "Questions fréquentes", en: "Frequently asked questions", ar: "أسئلة متكررة" };
