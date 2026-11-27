import type { TrackEvent, TrackSource } from "./tracking";
import type { CategoryId } from "./catalog";
import type { ClaimStatus, DossierKind, DossierMode, DossierStatus } from "./dossier";
import type { Locale, Text } from "./locales";
import type { OccasionId } from "./occasions";

/** Formes des réponses de l'API, lues telles quelles par le site. */

export type User = {
  id: string;
  name: string;
  role: string;
  email: string | null;
  phone: string | null;
  hasPassword: boolean;
  avatarUrl: string | null;
};

export type Me =
  | { signedIn: false }
  | ({ signedIn: true; latest: string | null; admin: boolean; owner: boolean; partner?: boolean; affiliate?: boolean } & User);

export type Product = {
  id: string;
  category: CategoryId;
  emoji: string;
  name: Text;
  why: Partial<Text>;
  price: number;
  stock: number | null;
  active: boolean;
  image_url: string | null;
  sort: number;
  /** Promo de La boutique (prix et date de fin AAAA-MM-JJ), vide si aucune. */
  promo_price?: number | null;
  promo_until?: string | null;
};

export type PreviewProduct = { id: string; category: CategoryId; emoji: string; name: Text; price: number; qty: number; image: string | null; must: boolean;
  /** Stock validé (comme dans La boutique) : sinon « Bientôt disponible », jamais coché d'avance. */
  available: boolean;
  /** Coché d'avance : indispensable ou mis en avant par les réponses, en stock et dans le prix choisi. */
  pre: boolean;
  /** Nombre de vrais modèles des boutiques pour cette idée (bouton « Voir les modèles »). */
  models?: number;
  /** Les premiers vrais modèles, montrés directement sous l'idée. */
  samples?: ShopProduct[] };

export type PublicSettings = { bank_holder: string; bank_name: string; bank_rib: string; reservation_hours: string; delivery_city: string; delivery_note: string; pay_phone: string; pay_city: string; pay_wallet: string; pay_cash_holder: string; pay_intl_holder: string; pay_intl_phone: string; pay_intl_city: string; pay_inwi: string; pay_orange: string; pay_wallet_holder: string; occasions_hidden: string };

export type ViewItem = {
  id: string;
  /** Vide pour un cadeau libre ajouté par la créatrice (pas un produit du catalogue). */
  productId: string | null;
  /** Lien externe du cadeau libre (Jumia, Marjane, boutique…), où la famille peut l'acheter. */
  url?: string | null;
  category: CategoryId;
  emoji: string;
  name: Text;
  why: Partial<Text>;
  imageUrl: string | null;
  /** Photos en plus de imageUrl, montrées en carrousel sur la fiche. */
  gallery: string[];
  qty: number;
  unitPrice: number;
  /** Stock validé dans l'admin et suffisant pour la quantité demandée. */
  available: boolean;
  claim: null | {
    status: ClaimStatus;
    byName: string;
    byAvatar: string | null;
    byRole: string;
    byId: string | null;
    mine: boolean;
    /** Petit mot de la personne qui offre (visible par toute la famille). */
    note?: string | null;
    reference?: string;
    /** Référence du virement groupé, quand l'article est payé avec d'autres en un seul virement. */
    batchRef?: string | null;
    amount?: number;
    hasReceipt?: boolean;
    expiresAt?: string | null;
    adminNote?: string | null;
  };
};

/** Participation à la cagnotte. Le montant, la référence et le reçu ne sont donnés qu'à la personne qui participe. */
export type PotContribution = {
  id: string;
  status: ClaimStatus;
  amount: number;
  reference: string;
  expiresAt: string | null;
  adminNote: string | null;
  hasReceipt: boolean;
};

export type DossierView = {
  code: string;
  mode: DossierMode;
  /**
   * Cagnotte : total de la liste, montant déjà payé et montant encore libre
   * (le total moins tout ce qui est payé, en vérification ou en attente de virement).
   * Les participants sont montrés sans leur montant.
   */
  pot: null | {
    total: number;
    paid: number;
    open: number;
    mine: PotContribution[];
    givers: Array<{ id: string; name: string; role: string; avatar: string | null; note: string | null; paid: boolean }>;
  };
  /** La créatrice a passé le reste en cagnotte : on peut encore offrir un article, ou donner un montant (pot = ce qui reste). */
  restPot: boolean;
  /** Liste finalisée : fermée aux proches ; credit = cagnotte payée, creditLeft = ce qui reste à dépenser dans La boutique. */
  finalized: null | { at: string; credit: number; creditLeft: number };
  /**
   * Livraison, pour la créatrice : value = ce qui part chez elle (articles payés ou en vérification, cagnotte payée comprise),
   * left = ce qu'il manque pour la livraison gratuite, fee = prix de sa ville si on finalisait maintenant.
   */
  shipping: null | { value: number; left: number; fee: number };
  babyName: string;
  /** Occasion de la liste (naissance, mariage…). */
  occasion: OccasionId;
  shared: boolean;
  status: DossierStatus;
  topics: CategoryId[];
  isOwner: boolean;
  owner: { id: string; name: string; role: string };
  items: ViewItem[];
  members: Array<{ id: string; name: string; role: string; allPaid: boolean; count: number; avatar: string | null }>;
  progress: { paid: number; total: number };
  delivery: { city: string | null; address: string | null; phone: string | null } | null;
  /** Mot de passe à donner aux proches : seulement pour la personne qui a créé la liste. */
  accessCode: string | null;
};

/** « locked » : il faut le mot de passe du dossier. « private » : la maman ne le partage pas. */
export type DossierPage = { state: "open"; dossier: DossierView } | { state: "locked" | "private" | "missing" };

/** Image d'aperçu du lien d'une liste (WhatsApp, Instagram…). Pas de cadeaux ni de code d'accès. */
export type DossierPreview = { occasion: OccasionId; name: string; sex: "girl" | "boy" | "unknown"; topics: string[]; lang: Locale; by: string; avatarUrl: string | null };

/** paid / total : nombre d'articles payés, ou en dirhams pour une cagnotte (pot). */
export type DossierSummary = { code: string; babyName: string; occasion: OccasionId; owner: boolean; pot: boolean; paid: number; total: number; topics: string[]; createdAt: string; status: DossierStatus; pinned: boolean };

/** kind « pot » : une participation à la cagnotte (product contient alors « Cagnotte »). */
export type AdminClaim = {
  kind: "item" | "pot";
  id: string; status: ClaimStatus; reference: string; batch_ref: string | null; gift_note: string | null; amount: number; qty: number; receipt: string | null; admin_note: string | null;
  created_at: string; expires_at: string | null; payer: string; payer_role: string; payer_phone: string | null;
  product: Text; code: string; baby_name: string;
  /** « self » : achat pour soi, sans liste. */
  dossier_kind: DossierKind;
  /** Frais de livraison de la commande pour soi (0 sinon), à ajouter une fois au total du virement. */
  shipping: number;
  /** Vendeur à qui part le cadeau (null : pas de vendeur, ou cagnotte), et où il en est. */
  seller_shop: string | null; seller_city: string | null; seller_phone: string | null; ship_status: "prepared" | "shipped" | null;
};

export type AdminDossier = {
  code: string; baby_name: string; occasion: string; shared: boolean; mode: DossierMode; kind: DossierKind; status: DossierStatus; created_at: string;
  owner: string; owner_role: string; owner_phone: string | null;
  delivery_city: string | null; delivery_address: string | null; delivery_phone: string | null;
  paid: number; review: number; reserved: number; total: number; paid_amount: number;
  /** Cagnotte : montant en vérification et total de la liste, en dirhams. */
  pot_review: number; pot_total: number;
  /** Articles payés, à préparer pour la livraison. */
  paid_items: { name: string; qty: number; seller: string | null; ship: "prepared" | "shipped" | null }[];
};

export type Dist = { key: string; count: number }[];

export type AdminDashboard = {
  users: number; newUsers: number; dossiers: number; newDossiers: number; sharedDossiers: number; newUsersWithList: number;
  items: number; reserved: number; review: number; paid: number; paidAmount: number; paidAmountAll: number;
  dossiersWithGift: number;
  /** Étapes du parcours, de la visite au cadeau payé (voir AdminService.funnel). */
  funnel: AdminFunnel;
  /** « À faire » : dossiers payés à préparer, demandes de partenaires, messages non traités, produits sans stock validé. */
  toPrepare: number; pendingPartners: number; unreadMessages: number; toValidate: number;
  series: { day: string; signups: number; dossiers: number; claims: number; paid: number }[];
  roles: Dist; occasions: Dist; topics: Dist; sex: Dist; babies: Dist; stage: Dist; langs: Dist;
  topProducts: { id: string; name: { fr: string }; count: number }[];
  latestUsers: { id: string; name: string; role: string; email: string | null; created_at: string }[];
  latestDossiers: { code: string; baby_name: string; owner: string; items: number; created_at: string }[];
};

/**
 * Parcours sur la période : visiteurs → comptes → listes → partage → visites des proches → réservations → paiements.
 * Visiteurs, partages et visites des proches viennent du suivi (depuis sa mise en route : trackingSince).
 */
export type AdminFunnel = {
  trackingSince: string | null;
  visitors: number; signups: number; listCreators: number; lists: number; sharedLists: number;
  visitedLists: number; guests: number; reservedLists: number; reservations: number; paidLists: number; paid: number;
  /** Comptes créés depuis la mise en route du suivi (dans la période) : seule base juste pour comparer aux visiteurs. */
  signupsTracked: number;
  /** Où les visiteurs s'arrêtent : seulement les nouveaux visiteurs (pas les proches venus voir une liste, pas l'équipe). */
  dropoff: AdminDropoff;
};

export type AdminDropoff = {
  /** Visiteurs dont la première page est une liste (/d/…) : des proches, on ne leur demande pas de compte. */
  guestsOnly: number;
  /** Nouveaux visiteurs : tous les autres. */
  visitors: number;
  /** Ont cliqué au moins une fois (les autres sont partis sans rien toucher). */
  clicked: number;
  /** Ont ouvert le questionnaire. */
  quiz: number;
  /** Écrans du questionnaire atteints (étiquette envoyée par le site : occasion, for, role, baby, question-1…, topics, products, me). */
  steps: { label: string; count: number }[];
  /** Nouveaux visiteurs qui ont créé leur compte. */
  signups: number;
  /** Par source de la première visite (étiquette brute ; nommée côté admin avec sourceLabel). */
  sources: { source: TrackSource | null; visitors: number; clicked: number; quiz: number; signups: number }[];
  /** Pages d'arrivée les plus fréquentes. */
  landings: { path: string; visitors: number; clicked: number }[];
};

export type AdminUser = { id: string; name: string; role: string; email: string | null; phone: string | null; created_at: string; dossiers: number; claims: number; paid_amount: number;
  /** Source de la première visite (gardée à l'inscription) ; null pour les comptes créés avant le suivi. */
  source: TrackSource | null;
  /** Bloqué par l'admin : ne peut plus se connecter. */
  blocked: boolean;
  /** Venu par la liste d'une autre personne (première page vue, ou sinon la liste de son premier cadeau) : son prénom. */
  viaOwner: string | null };

export type AdminUserDetail = AdminUser & {
  /** Ce que la personne a fait sur le site (le plus récent d'abord), avant et après l'inscription. */
  events: TrackEvent[];
  /** Première visite connue de ce compte (tous ses navigateurs). */
  firstSeen: string | null;
  /** Arrivé par la liste d'une autre personne (première page vue = /xx/d/<code>) : son code, son nom et celui de qui l'a créée. */
  via: { code: string; list: string; owner: string } | null;
  lists: { code: string; baby_name: string; shared: boolean; status: DossierStatus; items: number; paid: number; created_at: string }[];
  gifts: { reference: string; status: ClaimStatus; amount: number; product: Text; code: string; baby_name: string; created_at: string }[];
};

/** E-mail tapé à la création de compte, sans compte créé ensuite (Admin → Utilisateurs). */
export type AdminLead = { id: string; email: string; at: string; source: TrackSource | null; firstPath: string | null;
  /** Arrivé par la liste partagée de quelqu'un : son prénom (« Liste de X »). */
  viaOwner: string | null };

/** Fiche d'une inscription commencée : mêmes infos qu'un compte (source, liste d'arrivée, historique). */
export type AdminLeadDetail = { id: string; email: string; at: string; source: TrackSource | null; firstSeen: string;
  via: { code: string; list: string; owner: string } | null; events: TrackEvent[] };

/** Onglet « Parcourir » de la créatrice : sujets et réponses de la liste, et à quelle idée se rattache chaque article. */
export type DossierBrowse = { topics: CategoryId[]; answers: Record<string, string>;
  links: { itemId: string; productId: string; idea: string; claimed: boolean }[] };

/** E-mail envoyé par le site (Admin → E-mails). status : sent = parti, failed = refusé, limit = pas envoyé (trop de demandes). */
export type AdminMail = { id: string; kind: string; to_email: string; user_id: string | null; status: "sent" | "failed" | "limit"; error: string | null; created_at: string };

export type AdminMessage = { id: string; user_id: string | null; name: string; email: string; phone: string | null; topic: string; message: string; lang: string; done: boolean; created_at: string };

export type AdminMember = { id: string; name: string; email: string | null; added_at: string | null };

/** Produit vendu, montré dans la boutique « Acheter pour moi ». */
/** Produit de La boutique. « price » est le prix payé aujourd'hui ; en promo, « oldPrice » est le prix normal (barré). */
export type ShopProduct = {
  id: string; category: string; emoji: string; name: Text; why: Partial<Text>; price: number; oldPrice: number | null; promoUntil: string | null;
  image: string | null; gallery: string[]; available: boolean; must: boolean;
  /** Produits des boutiques marocaines : marque, boutique (nom affiché) et lien vers la fiche chez elle. */
  brand?: string | null; shop?: string | null; url?: string | null;
};

/** Une ligne du panier : un article réservé, pas encore payé. */
export type CartItem = { itemId: string; productId: string; name: Text; emoji: string; imageUrl: string | null; qty: number; amount: number; expiresAt: string | null; adminNote: string | null };
/** Une partie du panier : les cadeaux d'une liste, ou les achats pour soi (kind « self »). */
/**
 * Une partie du panier : les cadeaux d'une liste, ou les achats pour soi (kind « self »).
 * Liste finalisée de la personne (finalized) : credit = crédit de la cagnotte utilisé, shipping = livraison de la liste,
 * freeLeft = ce qu'il manque pour la livraison gratuite, creditLeft = crédit encore disponible avant ce panier.
 */
export type CartGroup = { code: string; kind: DossierKind; title: string; occasion: string; items: CartItem[];
  finalized?: { credit: number; shipping: number; freeLeft: number; creditLeft: number } };
export type CartView = {
  groups: CartGroup[];
  total: number;
  /** Adresse de livraison des achats pour soi (préremplie avec la dernière commande). */
  delivery: { city: string; address: string; phone: string };
  /** Code de la commande pour soi en cours, null s'il n'y en a pas. */
  selfCode: string | null;
  /** Frais de livraison des achats pour soi pour la ville enregistrée (0 = offerte), déjà compris dans total. */
  shipping: number;
  /** Livraison des listes finalisées et crédit de cagnotte utilisé, déjà compris dans total. */
  listShipping: number;
  credit: number;
};
/** Prix de livraison d'une ville ; key '*' = autres villes. */
export type ShippingRate = { key: string; city: string; price: number };

/** Commande pour soi déjà payée ou en vérification, montrée dans « Mes commandes ». pay : « review » tant qu'un article attend la vérification. */
/** Historique d'achats : une commande pour soi, ou des cadeaux offerts sur une liste (articles ou cagnotte), payés ou en vérification. */
export type PurchaseEntry = {
  kind: "self" | "gift"; code: string; title: string; occasion: string; date: string; pay: ClaimStatus; status: DossierStatus;
  items: { name: Text; emoji: string; qty: number }[]; amount: number; shipping: number; city: string | null;
};
export type SelfOrder = { code: string; createdAt: string; status: DossierStatus; pay: ClaimStatus; items: { name: Text; emoji: string; qty: number }[]; amount: number; city: string | null };
