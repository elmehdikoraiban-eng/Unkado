import type { DossierSummary, DossierView, ViewItem } from "@mamanona/shared";

/** Aperçu « plateforme générale » : une liste de mariage factice, sans base de données. */
type Claim = ViewItem["claim"];
const by = (name: string, role: string, id: string, status: "reserved" | "review" | "paid", note?: string): Claim => ({ status, byName: name, byAvatar: null, byRole: role, byId: id, mine: false, note: note ?? null });

const item = (id: string, category: ViewItem["category"], fr: string, ar: string, price: number, claim: Claim = null, qty = 1, why = ""): ViewItem => ({
  id, productId: id, category, emoji: "🎁", name: { fr, en: fr, ar }, why: { fr: why }, imageUrl: `/apercu/p-${id}.webp`, qty, unitPrice: price, available: true, claim,
});

export const WEDDING_VIEW: DossierView = {
  code: "salma-youssef",
  mode: "items",
  pot: null,
  babyName: "Salma & Youssef",
  shared: true,
  status: "open",
  topics: ["cuisine", "linge", "salon", "voyage"],
  isOwner: true,
  owner: { id: "u-salma", name: "Salma", role: "amie" },
  items: [
    item("service", "cuisine", "Service de table 12 personnes", "طقم ديال الطبسيل 12 واحد", 1450, by("Khadija", "tante", "u-kha", "paid", "Mabrouk mes chéris !")),
    item("casseroles", "cuisine", "Batterie de cuisine 10 pièces", "طقم ديال الكاسرونات 10 قطع", 1200, by("Omar", "oncle", "u-omar", "review")),
    item("theiere", "cuisine", "Théière et 12 verres beldi", "البراد و12 كاس بلدي", 650),
    item("cafe", "cuisine", "Machine à café expresso", "ماكينة ديال القهوة", 2300),
    item("couteaux", "cuisine", "Bloc de couteaux de cuisine", "طقم ديال الجناوي", 480, by("Lina", "amie", "u-lina", "reserved")),
    item("verres", "cuisine", "Verres à jus (lot de 12)", "كيسان ديال العصير (12)", 320),
    item("parure", "linge", "Parure de lit 2 personnes", "فراش ديال جوج", 900, by("Mama Fatima", "grand-mere", "u-fat", "paid")),
    item("serviettes", "linge", "Serviettes de bain brodées", "فوطات مطروزين", 560),
    item("lampe", "salon", "Lampadaire de salon", "لامبادير للصالون", 750),
    item("cadre", "salon", "Grand cadre photo du mariage", "إطار كبير لتصويرة العرس", 380, by("Yasmine", "cousine", "u-yas", "paid")),
    item("plante", "salon", "Grande plante d’intérieur", "نبتة كبيرة للدار", 290),
    item("miroir", "salon", "Miroir rond doré", "مراية دايرة مذهبة", 690),
    item("voyage", "voyage", "Nuit d’hôtel à Chefchaouen", "ليلة فأوطيل بشفشاون", 1100, by("Hamza", "frere", "u-ham", "paid")),
    item("valise", "voyage", "Valise cabine", "باليزا صغيرة للطيارة", 850),
  ],
  members: [
    { id: "u-salma", name: "Salma", role: "amie", allPaid: true, count: 0, avatar: null },
    { id: "u-kha", name: "Khadija", role: "tante", allPaid: true, count: 1, avatar: null },
    { id: "u-fat", name: "Mama Fatima", role: "grand-mere", allPaid: true, count: 1, avatar: null },
    { id: "u-yas", name: "Yasmine", role: "cousine", allPaid: true, count: 1, avatar: null },
    { id: "u-ham", name: "Hamza", role: "frere", allPaid: true, count: 1, avatar: null },
    { id: "u-omar", name: "Omar", role: "oncle", allPaid: false, count: 1, avatar: null },
    { id: "u-lina", name: "Lina", role: "amie", allPaid: false, count: 1, avatar: null },
  ],
  progress: { paid: 4, total: 14 },
  delivery: null,
  accessCode: "418027",
};

const list = (code: string, babyName: string, topics: string[], paid: number, total: number): DossierSummary => ({ code, babyName, owner: true, pot: false, paid, total, topics, createdAt: "2026-11-01T10:00:00Z", status: "open", pinned: false });

export const DEMO_LISTS: DossierSummary[] = [
  list("salma-youssef", "Salma & Youssef", ["cuisine"], 4, 14),
  list("nadia-30", "Les 30 ans de Nadia", ["anniversaire"], 2, 6),
  list("maison-rabat", "Notre maison à Rabat", ["salon"], 1, 9),
  list("bebe-adam", "Adam", ["valise"], 3, 8),
];
