import { z } from "zod";
import { ACCOUNT_KINDS, DOSSIER_MODES, DOSSIER_STATUSES, POT_MIN, ROLE_IDS, TOPIC_IDS } from "./dossier";
import { CATEGORIES } from "./catalog";
import { LOCALES } from "./locales";
import { OCCASION_IDS } from "./occasions";
import { AFFILIATE_STATUSES, REF_CODE_RE, SUPPLIER_STATUSES } from "./partners";
import { QUESTIONS } from "./quiz";

/**
 * Règles de validation partagées par le site (formulaires) et l'API (contrôle final).
 * Une règle n'est écrite qu'une fois.
 */

export const PASSWORD_MIN = 8;

/** Numéro marocain ramené à une seule forme : « +212 6 12… », « 00212612… » et « 0612… » donnent « 0612… ». */
export function normalizePhone(raw: string): string {
  let d = raw.replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("212") && d.length === 12) d = `0${d.slice(3)}`;
  return d;
}

export const normalizeEmail = (raw: string) => raw.trim().toLowerCase();

export const CODE_RE = /^[a-z2-9]{8}$/;
export const PRODUCT_ID_RE = /^[a-z0-9-]{2,60}$/;
export const IMAGE_DATA_RE = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;

export const Name = z.string().trim().min(1).max(40);
export const Email = z.string().trim().max(120).transform(normalizeEmail).pipe(z.email());
export const Phone = z
  .string()
  .trim()
  .max(24)
  .transform(normalizePhone)
  .refine((v) => v.length >= 9 && v.length <= 15);
export const Password = z.string().min(PASSWORD_MIN).max(100);
export const Code = z.string().regex(CODE_RE);
export const Uuid = z.uuid();
export const ProductId = z.string().regex(PRODUCT_ID_RE);

// ——— Comptes ———

export const SignupInput = z.object({
  name: z.string().trim().min(2).max(40),
  email: Email,
  phone: Phone,
  password: Password,
  role: z.enum([...ACCOUNT_KINDS, ...ROLE_IDS] as [string, ...string[]]),
});

/** Admin → Utilisateurs : bloquer / débloquer un compte, lui donner un nouveau mot de passe. */
export const UserBlockInput = z.object({ blocked: z.boolean() });
export const UserPasswordInput = z.object({ password: Password });

export const LoginInput = z.object({ identifier: z.string().trim().min(3).max(120), password: z.string().min(1).max(100) });

export const AccountInput = z.object({
  name: z.string().trim().min(2).max(40),
  email: Email,
  phone: Phone,
  password: z.union([z.literal(""), Password]),
  /** Mot de passe actuel : exigé pour changer le mot de passe ou l'e-mail d'un compte qui en a déjà un. */
  currentPassword: z.string().max(100).default(""),
});

export const AvatarInput = z.object({ photo: z.union([z.null(), z.string().max(200_000).regex(IMAGE_DATA_RE)]) });

// ——— Quiz et dossiers ———

/** Réponses autorisées, d'après les options du questionnaire. */
const answerShape = Object.fromEntries(
  QUESTIONS.filter((q) => !q.multiple && q.id !== "budget").map((q) => [
    q.id,
    z.enum(q.options.map((o) => o.value) as [string, ...string[]]).optional(),
  ]),
);

export const Topics = z.array(z.enum(TOPIC_IDS as [string, ...string[]])).min(1).max(TOPIC_IDS.length);
export const QuizAnswers = z.object(answerShape).strict();

export const PreviewInput = z.object({ topics: Topics, answers: QuizAnswers });

export const CreateDossierInput = z.object({
  lang: z.enum(LOCALES),
  role: z.enum(ROLE_IDS as [string, ...string[]]),
  shared: z.boolean(),
  babyName: Name,
  topics: Topics,
  answers: QuizAnswers,
  products: z.array(ProductId).min(1).max(200).optional(),
  mode: z.enum(DOSSIER_MODES).default("items"),
  occasion: z.enum(OCCASION_IDS).default("naissance"),
});

export const SharedInput = z.object({ shared: z.boolean() });
export const PinInput = z.object({ pin: z.boolean() });
/** La créatrice passe le reste de sa liste en cagnotte, ou revient à la liste normale. */
export const RestPotInput = z.object({ on: z.boolean() });
export const UnlockInput = z.object({ password: z.string().max(20) });
export const DeliveryInput = z.object({
  city: z.string().trim().max(60),
  address: z.string().trim().max(300),
  phone: z.string().trim().max(20),
});

// ——— Cadeaux et virements ———

export const ClaimInput = z.object({ code: Code, itemId: Uuid });
/** « Je l'offre » (MVP) : petit mot facultatif pour la famille. */
export const OfferInput = z.object({ code: Code, itemId: Uuid, note: z.string().trim().max(200).optional() });
/** Lien externe d'un cadeau libre : seulement http(s). */
export const GiftUrl = z.string().trim().max(500).refine((u) => /^https?:\/\/[^\s]+\.[^\s]+$/i.test(u), "url");
/** Cadeau libre ajouté par la créatrice. La photo est réduite dans le navigateur avant l'envoi. */
export const GiftInput = z.object({
  name: z.string().trim().min(1).max(80),
  price: z.number().int().min(0).max(1_000_000).optional(),
  url: z.union([z.literal(""), GiftUrl]).optional(),
  note: z.string().trim().max(200).optional(),
  photo: z.union([z.null(), z.string().max(400_000).regex(IMAGE_DATA_RE)]).optional(),
});
/** Ajouter une de nos idées (produit du catalogue) à sa liste. */
export const AddProductInput = z.object({ productId: ProductId, qty: z.number().int().min(1).max(20).optional() });
/** La capture est réduite dans le navigateur en JPEG (environ 100 à 300 Ko). */
/** note : petit mot facultatif écrit au moment du paiement, affiché sur la liste. */
export const ReceiptInput = z.object({ receipt: z.string().max(1_400_000).regex(IMAGE_DATA_RE), note: z.string().trim().max(200).optional() });
/** Virement groupé : tous les articles réservés (pas encore payés) par la personne dans ce dossier. */
export const BatchInput = z.object({ code: Code });
/** Cagnotte : le proche choisit son montant (au moins POT_MIN dirhams). */
export const ContributeInput = z.object({ code: Code, amount: z.number().int().min(POT_MIN).max(100000) });
export const BatchReceiptInput = ReceiptInput.extend({ code: Code, reference: z.string().min(4).max(40) });
/** « Acheter pour moi » : un article ajouté à sa propre commande (sans liste). */
export const SelfAddInput = z.object({ productId: ProductId, lang: z.enum(LOCALES).optional() });
/** Liste finalisée : la créatrice ajoute un article de La boutique à sa liste, payé avec le crédit de la cagnotte. */
export const ListAddInput = z.object({ code: Code, productId: ProductId });
/** Panier : un seul virement pour tout ce que la personne a réservé (cadeaux des listes et achats pour elle). */
export const CartReceiptInput = ReceiptInput.extend({ reference: z.string().min(4).max(40) });

// ——— Admin ———

export const SETTING_KEYS = ["bank_holder", "bank_name", "bank_rib", "reservation_hours", "delivery_city", "delivery_note", "pay_phone", "pay_city", "pay_wallet", "pay_cash_holder", "pay_intl_holder", "pay_intl_phone", "pay_intl_city", "pay_inwi", "pay_orange", "pay_wallet_holder", "occasions_hidden"] as const;
export type SettingKey = (typeof SETTING_KEYS)[number];
export type Settings = Record<SettingKey, string>;

export const SettingsInput = z.object(
  Object.fromEntries(SETTING_KEYS.map((k) => [k, z.string().trim().max(300).optional()])) as Record<SettingKey, z.ZodOptional<z.ZodString>>,
);

const intOrNull = z
  .union([z.number(), z.string(), z.null()])
  .transform((v) => (v === null || v === "" ? null : Math.max(0, Math.min(100000, Math.round(Number(v))))))
  .refine((v) => v === null || Number.isFinite(v));

export const ProductInput = z.object({
  id: z.string().trim().max(60).optional(),
  category: z.enum(CATEGORIES.map((c) => c.id) as [string, ...string[]]).optional(),
  emoji: z.string().trim().max(8).optional(),
  name: z.object({ fr: z.string().trim().max(120), ar: z.string().trim().max(120).optional(), en: z.string().trim().max(120).optional() }),
  price: intOrNull.optional(),
  stock: intOrNull.optional(),
  promoPrice: intOrNull.optional(),
  promoUntil: z.union([z.string().regex(/^\d{4}-\d{2}-\d{2}$/), z.literal(""), z.null()]).optional(),
  active: z.boolean(),
  imageUrl: z
    .string()
    .trim()
    .max(500)
    .regex(/^((https:\/\/|\/)[^\s"'<>]+)?$/)
    .optional(),
});

/** `pos` 0 = photo principale, 1 à 3 = photos en plus pour le carrousel. */
export const PhotoInput = z.object({ photo: z.union([z.null(), z.string().max(1_300_000).regex(IMAGE_DATA_RE)]), pos: z.number().int().min(0).max(3).default(0) });
export const RejectInput = z.object({ note: z.string().trim().max(200).default("") });
export const DossierStatusInput = z.object({ status: z.enum(DOSSIER_STATUSES) });
export const GrantInput = z.object({ email: z.email() });
export const PayoutInput = z.object({
  userId: Uuid,
  kind: z.enum(["supplier", "affiliate"]),
  amount: z.coerce.number().int().min(1).max(1_000_000),
  note: z.string().trim().max(200).default(""),
});
export const MessageDoneInput = z.object({ done: z.boolean() });

// ——— Contact ———

/** Sujets proposés sur la page Contact (le texte de chaque sujet est dans le site). */
export const CONTACT_TOPICS = ["question", "gift", "delivery", "account", "other"] as const;
export type ContactTopic = (typeof CONTACT_TOPICS)[number];
export const ContactInput = z.object({
  name: z.string().trim().min(2).max(60),
  email: Email,
  phone: z.string().trim().max(20).optional(),
  topic: z.enum(CONTACT_TOPICS),
  message: z.string().trim().min(10).max(2000),
  lang: z.enum(["fr", "ar", "en"]).default("fr"),
  /** Champ caché : un robot le remplit, une personne non. */
  website: z.string().max(200).optional(),
});

/** Réponse commune de l'API : « ok » ou une raison courte que le site traduit. */
export type Result<T = object> = ({ ok: true } & T) | { ok: false; reason: string };

/** Admin → Livraison par ville : prix par ville (prix vide = la ville suit « autres villes ») et prix des autres villes. */
export const ShippingRatesInput = z.object({
  rates: z.array(z.object({ city: z.string().trim().min(1).max(60), price: z.number().int().min(0).max(10000).nullable() })).max(200),
  other: z.number().int().min(0).max(10000).nullable(),
});

/** Espaces partenaires (boutiques et affiliés). Rangés ici avec les autres schémas : le site ne charge pas zod. */
export const SupplierApplyInput = z.object({
  shop: z.string().trim().min(2).max(60),
  city: z.string().trim().max(40).default(""),
  phone: z.string().trim().max(24).default(""),
  about: z.string().trim().max(300).default(""),
});

export const SupplierProductInput = z.object({
  category: z.enum(CATEGORIES.map((c) => c.id) as [string, ...string[]]),
  name: z.string().trim().min(2).max(120),
  price: z.coerce.number().int().min(1).max(100000),
  stock: z.coerce.number().int().min(0).max(100000),
});

/** Marketplace : le vendeur ne met que son prix et son stock sur un produit du catalogue. */
export const SellerOfferInput = z.object({
  price: z.coerce.number().int().min(1).max(100000),
  stock: z.coerce.number().int().min(0).max(100000),
});
export const LowStockInput = z.object({ lowStock: z.coerce.number().int().min(0).max(1000) });
/** Import Excel : une ligne = référence unkado (ou nom exact), prix (facultatif : garde l'ancien) et stock. */
export const OfferImportInput = z.object({
  rows: z.array(z.object({
    line: z.number().int().min(1).max(100000),
    ref: z.string().trim().max(80).default(""),
    name: z.string().trim().max(200).default(""),
    price: z.coerce.number().int().min(1).max(100000).nullable().default(null),
    stock: z.coerce.number().int().min(0).max(100000),
  })).min(1).max(3000),
});
/** Admin : valider (en corrigeant au besoin le nom, le sujet ou le prix) ou refuser un produit demandé par un vendeur. */
export const RequestReviewInput = z.object({
  decision: z.enum(["accept", "refuse"]),
  name: z.string().trim().min(2).max(120).optional(),
  category: z.enum(CATEGORIES.map((c) => c.id) as [string, ...string[]]).optional(),
  price: z.coerce.number().int().min(1).max(100000).optional(),
  note: z.string().trim().max(300).default(""),
});

export const SupplierStatusInput = z.object({ status: z.enum(SUPPLIER_STATUSES), commission: z.coerce.number().int().min(0).max(50).optional() });

export const AffiliateJoinInput = z.object({
  code: z.string().trim().toLowerCase().regex(REF_CODE_RE),
  channel: z.string().trim().max(80).default(""),
});

export const AffiliateUpdateInput = z.object({ active: z.boolean(), status: z.enum(AFFILIATE_STATUSES).optional(), rate: z.coerce.number().int().min(0).max(30).optional() });

/** Le vendeur marque un cadeau payé : préparé, envoyé, ou de nouveau à préparer (null). */
export const ShipInput = z.object({ status: z.enum(["prepared", "shipped"]).nullable() });
