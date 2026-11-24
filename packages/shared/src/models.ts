/**
 * Les vrais modèles des boutiques pour chaque idée du quiz (« Siège auto coque » → tous les sièges auto).
 * Format : groupes de mots séparés par « | » (un produit garde s'il a tous les mots d'un groupe),
 * puis « ! » et les mots qui l'excluent. Les mots sont comparés entiers, sans accents, pluriel en « s » accepté.
 */
export const MODEL_QUERIES: Record<string, string> = {
  "valise-pyjamas-bebe": "pyjama naissance|pyjama 1mois|pyjama 0 3|grenouillere naissance|pyjama|grenouillere ! deguisement pyjamasques",
  "valise-chemises": "chemise de nuit|chemise allaitement|pyjama allaitement|nuisette",
  "valise-serviettes": "serviettes maternite|serviettes hygieniques|serviette post",
  "valise-culottes": "culottes jetables|culotte maternite|culotte post",
  "valise-trousse": "trousse de toilette",
  "berceau": "berceau|couffin ! drap housse parure tour moustiquaire nid reducteur ciel linge protege organisateur poupee jouet",
  "cododo": "cododo|co dodo ! drap housse parure tour moustiquaire nid reducteur ciel linge protege set organisateur",
  "lit-barreaux": "lit bebe|lit parapluie|lit a barreaux|lit evolutif ! drap matelas parure nid reducteur ciel moustiquaire couffin tour linge housse protege barriere",
  "matelas": "matelas lit|matelas bebe|matelas 60 ! tapis eau gonflable protege protection alese langer housse drap",
  "draps": "drap housse|draps",
  "gigoteuse": "gigoteuse|turbulette|sac de couchage",
  "moustiquaire": "moustiquaire",
  "babyphone": "babyphone|ecoute bebe|baby phone|moniteur ! thermometre",
  "coussin-allaitement": "coussin allaitement|coussin d allaitement",
  "coussinets": "coussinets",
  "creme-mamelons": "mamelon|lanoline",
  "soutien-gorge": "soutien gorge",
  "tire-lait": "tire lait ! valve insert teterelle rechange adaptateur bouteille membrane piece tuyau connecteur connection tube joint diaphragme",
  "biberons": "biberon ! chauffe preparateur goupillon sterilisateur egouttoir doseur sac isotherme kit",
  "sterilisateur": "sterilisateur ! filtre remplacement sucette",
  "goupillon": "goupillon|egouttoir",
  "lait": "lait 1er age|lait infantile|lait premier age|lait 1 ! hydratant tire croutes 2eme 3eme eme croissance 2 3 pyjama biscuit",
  "chauffe-biberon": "chauffe biberon",
  "bavoirs": "bavoir|langes",
  "couches": "couches",
  "lingettes": "lingettes|cotons ! tiges tige",
  "matelas-langer": "matelas a langer|table a langer|matelas langer ! sac",
  "baignoire": "baignoire",
  "thermometre-bain": "thermometre de bain|thermometre bain",
  "capes": "cape de bain|sortie de bain",
  "liniment": "liniment",
  "creme-change": "creme change|pommade|creme pour le change|change creme",
  "gel-lavant": "gel lavant|shampoing|gel douche|lavant",
  "serum-phy": "serum physiologique",
  "creme-hydratante": "creme hydratante|lait hydratant|hydratante",
  "ciseaux": "ciseaux|lime a ongles|coupe ongle",
  "brosse": "brosse cheveux|brosse bebe|brosse et peigne|brosse douce",
  "bodies": "body|bodies",
  "pyjamas": "pyjama|grenouillere",
  "gilets": "gilet|cardigan",
  "bonnets": "bonnet|chaussettes",
  "combinaison": "combinaison",
  "chapeau-soleil": "chapeau|bob anti",
  "caftan-local": "caftan|jabador|gandoura|selham|tenue traditionnelle|grenouillere traditionnelle",
  "siege-auto": "siege auto|cosy|coque i size|siege coque ! adaptateur reducteur miroir housse protection care poussette retroviseur organisateur matelas nacelle rehausseur",
  "poussette": "poussette ! adaptateur ombrelle moustiquaire chanceliere sac accroche crochet habillage plateau protection organisateur housse support barre pare jouet coussin mobile arche poupee reborn balancelle",
  "porte-bebe": "porte bebe|echarpe de portage|porte-bebe",
  "sac-langer": "sac a langer|sac langer",
  "ombrelle": "ombrelle|voile poussette|moustiquaire poussette",
  "chanceliere": "chanceliere|nid d ange",
  "thermometre": "thermometre",
  "mouche-bebe": "mouche bebe|aspirateur nasal|mouche-bebe",
  "trousse-soins": "trousse de soin|trousse soin|compresses",
  "humidificateur": "humidificateur",
  "transat": "transat|balancelle",
  "tapis-eveil": "tapis d eveil|tapis eveil|tapis de jeu",
  "mobile": "mobile musical|mobile ! telephone",
  "doudou": "doudou|hochet",
  "ceinture": "ceinture post|ceinture grossesse|ceinture de soutien|ceinture maternite",
  "bouteille": "gourde",
  "coussin-maman": "coussin maternite|coussin grossesse|coussin de siege",
  "sbou3-tenue": "caftan|jabador|selham|tenue traditionnelle|grenouillere traditionnelle|ensemble bapteme",
  "anniv-jouet": "jouet|jeu",
  "anniv-livres": "livre",
  "anniv-porteur": "porteur|draisienne",
  "anniv-velo": "draisienne|velo",
  "aid-jouets": "jouet|jeu",
  "aid-dattes": "dattes",
  "anniv-photo": "album photo|album naissance|album mes|cadre photo",
  "anniv-deco": "guirlande|decoration murale|ballon baudruche",
  "anniv-tenue": "robe bebe|robe fille|ensemble bebe|ensemble fille|ensemble garcon|chemise garcon ! poupee barbie deguisement",
  "aid-tenue": "caftan|jabador|gandoura|selham|tenue traditionnelle",
};

const words = (s: string) => s.trim().split(/\s+/).filter((w) => /^[a-z0-9]+$/.test(w));
const word = (w: string) => `\\m${w}s?\\M`;

/** Expressions régulières Postgres (ARE) : celle qui doit correspondre et celle qui exclut (null si rien). */
export function modelRegex(id: string): { match: string; exclude: string | null } | null {
  const spec = MODEL_QUERIES[id];
  if (!spec) return null;
  const [pos, neg = ""] = spec.split("!");
  const groups = pos.split("|").map(words).filter((g) => g.length);
  if (!groups.length) return null;
  const match = `^(${groups.map((g) => g.map((w) => `(?=.*${word(w)})`).join("")).join("|")})`;
  const no = words(neg);
  return { match, exclude: no.length ? `\\m(${no.join("|")})s?\\M` : null };
}
