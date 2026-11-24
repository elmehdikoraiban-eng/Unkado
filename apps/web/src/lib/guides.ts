import { BRAND, type Locale } from "@mamanona/shared";
import { BUDGET_GUIDES } from "@/lib/guide-budget";
import { GIFT_GUIDES } from "@/lib/guides-cadeaux";
/** Guides SEO. Rédigés en français pour l'instant ; les versions arabe et anglaise viendront ensuite. */
export type Block = { h2: string } | { h3: string } | { p: string } | { ul: string[] } | { table: { head: string[]; rows: string[][] } };

export type Guide = {
  slug: string;
  /** Langue du guide (français par défaut). Un même slug peut exister en plusieurs langues. */
  lang?: Locale;
  /** Nom de l'image dans /public/guides (le slug par défaut). */
  image?: string;
  /** Page du bouton en bas du guide, sans la langue (« /liste-de-mariage ») ; le quiz par défaut. */
  cta?: string;
  title: string;
  description: string;
  emoji: string;
  updated: string;
  minutes: number;
  body: Block[];
};

export const GUIDES: Guide[] = [
  {
    slug: "liste-de-naissance-maroc",
    title: "Liste de naissance au Maroc : la liste complète et le budget",
    description:
      "Ce qu'il faut vraiment acheter avant l'arrivée de bébé au Maroc, ce qui peut attendre, et combien prévoir en dirhams selon votre budget.",
    emoji: "📝",
    updated: "2026-11-07",
    minutes: 7,
    body: [
      { p: "Préparer l'arrivée de bébé, c'est souvent recevoir dix conseils contradictoires et des listes de cent articles. Bonne nouvelle : le vrai indispensable tient en une trentaine de lignes. Le reste peut attendre, s'offrir, ou s'emprunter." },
      { h2: "Les indispensables avant la naissance" },
      { ul: [
        "**Un couchage sûr** : berceau, lit cododo ou lit à barreaux, avec un matelas neuf et ferme à la bonne taille.",
        "**Deux ou trois gigoteuses** : elles remplacent couvertures et couettes, déconseillées avant un an.",
        "**Un siège auto homologué** (groupe 0+ ou i-Size), neuf, pour le trajet de retour de la maternité, y compris en taxi.",
        "**Des couches et de quoi changer bébé** : quelques paquets en taille 1 et 2, du liniment, des cotons.",
        "**Les premiers vêtements** : 8 à 10 bodies, 4 à 6 pyjamas, un ou deux bonnets.",
        "**La trousse santé** : thermomètre, sérum physiologique, mouche-bébé.",
        "**Le nécessaire pour les repas** : coussinets et crème pour l'allaitement, ou biberons, goupillon et lait infantile choisi avec le pédiatre.",
      ] },
      { h2: "Ce qui peut attendre" },
      { p: "Le tapis d'éveil, le transat, le mobile ou le chauffe-biberon ne servent pas les premiers jours. Ce sont de très bonnes idées de cadeaux pour la famille, à mettre en bas de la liste." },
      { h2: "Combien prévoir en dirhams ?" },
      { p: "Pour une liste complète d'un premier bébé, avec couchage, poussette, siège auto, vêtements et soins, comptez à titre indicatif :" },
      { ul: [
        "**Essentiel** : environ 8 000 MAD, dont un peu plus de la moitié pour les indispensables.",
        "**Confort** : environ 18 000 MAD, avec des marques reconnues en parapharmacie et en boutique bébé.",
        "**Premium** : 35 000 MAD et plus, surtout à cause de la poussette, du siège auto et du lit.",
      ] },
      { p: `Ces montants sont calculés à partir des prix indicatifs de ${BRAND} et varient selon les villes et les promotions. La seconde main pour les gros articles (poussette, lit, transat) divise souvent leur prix par deux. Le siège auto et le matelas, eux, s'achètent toujours neufs.` },
      { h2: "Adapter la liste à votre vie" },
      { h3: "Selon votre logement" },
      { p: "Sans ascenseur, une poussette lourde devient vite une corvée : un porte-bébé et une poussette légère sont souvent plus pratiques. En maison, un babyphone peut être utile." },
      { h3: "Selon la saison" },
      { p: "Une naissance en été à Marrakech ou à Fès demande des bodies légers, une moustiquaire et un chapeau. Une naissance en hiver, ou en montagne, demande une combinaison chaude et une chancelière pour la poussette." },
      { h3: "Si ce n'est pas votre premier enfant" },
      { p: "Faites d'abord le tour de vos affaires : poussette, lit, baignoire et transat servent souvent pour plusieurs enfants. Vérifiez seulement la date et l'état du siège auto." },
      { h2: "Partager la liste avec la famille" },
      { p: "Au Maroc, la famille et les amis aiment offrir à la naissance. Une liste partagée par WhatsApp évite de recevoir trois baignoires et aucun siège auto : chacun réserve ce qu'il offre, et vous voyez ce qui reste." },
    ],
  },
  {
    slug: "valise-maternite",
    title: "Valise maternité : quoi emporter à la clinique ou à l'hôpital",
    description:
      "La liste de la valise maternité pour maman et bébé, avec les documents à ne pas oublier, que vous accouchiez en clinique privée ou à l'hôpital public au Maroc.",
    emoji: "🧳",
    updated: "2026-11-07",
    minutes: 5,
    body: [
      { p: "Préparez la valise vers le 7e mois et laissez-la près de la porte. Le jour J, vous n'aurez à penser qu'à vous. Avant tout, demandez à votre clinique ou à votre hôpital sa propre liste : certains fournissent les couches et les draps, d'autres non." },
      { h2: "Les documents" },
      { ul: [
        "Carte d'identité nationale des deux parents.",
        "Carnet de suivi de grossesse, échographies et résultats d'analyses (groupe sanguin notamment).",
        "Attestation d'assurance ou de mutuelle (AMO, CNSS, CNOPS ou assurance privée), et le devis de la clinique si vous en avez un.",
        "Le livret de famille, utile pour la déclaration de naissance.",
      ] },
      { h2: "Pour maman" },
      { ul: [
        "Deux chemises de nuit ou pyjamas qui s'ouvrent devant.",
        "Des serviettes hygiéniques spéciales maternité et des culottes jetables.",
        "Deux soutiens-gorge d'allaitement et des coussinets si vous allaitez.",
        "Une trousse de toilette : brosse à dents, gel douche doux, brumisateur, élastiques.",
        "Des chaussons, un gilet, et une tenue confortable pour la sortie.",
        "Un chargeur de téléphone, et une grande gourde.",
      ] },
      { h2: "Pour bébé" },
      { ul: [
        "Trois pyjamas et trois bodies en taille naissance.",
        "Un bonnet, des chaussettes, un gilet.",
        "Une gigoteuse ou une turbulette légère.",
        "Quelques couches taille 1 et des cotons, si la maternité ne les fournit pas.",
        "Le siège auto, installé dans la voiture avant le jour J. En taxi, il s'emporte aussi.",
      ] },
      { h2: "Clinique ou hôpital : ce qui change" },
      { p: "En clinique privée, le séjour dure souvent deux à trois jours après un accouchement par voie basse, un peu plus après une césarienne. À l'hôpital public, prévoyez davantage d'autonomie : draps, couches, serviettes et de quoi manger peuvent être à apporter. Dans les deux cas, renseignez-vous à l'avance." },
      { p: `Dans votre liste ${BRAND}, la valise maternité est déjà rangée dans sa propre catégorie. Si bébé est déjà né, elle disparaît automatiquement.` },
    ],
  },
  {
    slug: "sbou3",
    title: "Organiser le Sbou3 : la liste, le budget et les idées",
    description:
      "Comment préparer le Sbou3, la fête du septième jour, sans s'épuiser : la tenue de bébé et de maman, les petits cadeaux pour les invités, et un budget à adapter.",
    emoji: "🎉",
    updated: "2026-11-07",
    minutes: 5,
    body: [
      { p: "Le Sbou3 célèbre le prénom de bébé, sept jours après sa naissance. C'est une belle fête, mais elle arrive à un moment où maman récupère encore. Le secret : tout préparer avant l'accouchement, et déléguer le jour même." },
      { h2: "Préparer avant la naissance" },
      { ul: [
        "**Choisir la formule** : petit repas en famille, ou grande réception avec traiteur. Le budget n'est pas du tout le même.",
        "**Réserver le traiteur ou la neggafa** tôt, surtout en été, la saison des mariages.",
        "**Acheter la tenue de bébé** : une gandoura ou un petit caftan en coton doux, sans perles qui se détachent ni boutons qu'il pourrait avaler.",
        "**Penser à votre tenue** : une coupe confortable, qui permet d'allaiter et ne serre pas le ventre.",
      ] },
      { h2: "Les petits cadeaux pour les invités" },
      { p: "Dragées, petites boîtes décorées, savons parfumés ou mini-pots de miel : choisissez une idée simple, que la famille peut aider à préparer. Comptez le nombre d'invités avant de commander." },
      { h2: "Préserver bébé et maman" },
      { ul: [
        "Prévoyez une pièce calme où maman peut se reposer et allaiter.",
        "Limitez les bisous et les passages de bras en bras : un nouveau-né attrape facilement les virus.",
        "Gardez bébé loin de l'encens, de la fumée et des parfums forts.",
        "Laissez quelqu'un d'autre recevoir les invités : vous avez le droit de vous asseoir.",
      ] },
      { h2: "Un budget à adapter" },
      { p: `Dans ${BRAND}, la catégorie Sbou3 apparaît si vous la choisissez dans le questionnaire. Elle reste séparée du reste de la liste, pour que vous voyiez d'un coup d'œil ce que coûte la fête. La décoration ou le coin photo sont aussi de jolis cadeaux à partager entre plusieurs membres de la famille.` },
    ],
  },
  ...BUDGET_GUIDES,
  ...GIFT_GUIDES,
];

export function getGuide(slug: string, lang: Locale = "fr"): Guide | undefined {
  return GUIDES.find((g) => g.slug === slug && (g.lang ?? "fr") === lang);
}

export const guideLang = (g: Guide): Locale => g.lang ?? "fr";
export const guideImage = (g: Guide) => `/guides/${g.image ?? g.slug}.webp`;
export const guideHref = (g: Guide) => `/${guideLang(g)}/guides/${g.slug}`;

/** Guides à montrer dans une langue : ceux de cette langue d'abord, puis ceux en français. */
export function guidesFor(lang: Locale): Guide[] {
  const own = GUIDES.filter((g) => guideLang(g) === lang);
  return lang === "fr" ? own : [...own, ...GUIDES.filter((g) => guideLang(g) === "fr" && !own.some((o) => o.slug === g.slug))];
}
