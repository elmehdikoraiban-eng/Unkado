import { describe, expect, it } from "vitest";
import { buildList, total } from "../src/engine";
import { CATEGORIES, ITEMS } from "../src/catalog";
import { questionsFor } from "../src/dossier";
import { OCCASION_IDS } from "../src/occasions";
import { decodeAnswers, encodeAnswers, QUESTIONS, type Answers } from "../src/quiz";
import { LOCALES } from "../src/locales";

const base: Answers = {
  stage: "t3", age: "a1", first: "yes", babies: "one",
  sex: "unknown", season: "mid", region: "coast", home: "lift", car: "yes",
  feeding: "breast", sleep: "parents", diapers: "disposable", budget: "confort",
  baby: "unknown", arrival: "mid", gift: "any", gamme: "mid", style: "mix", settled: "new", place: "flat", who: "both",
  party: "yes", kids: "yes", next: "near", laptop: "no", prefs: [],
};
const ids = (a: Answers) => buildList(a).lines.filter((l) => l.fits).map((l) => l.id);
const line = (a: Answers, id: string) => buildList(a).lines.find((l) => l.id === id);

describe("catalogue", () => {
  it("a des identifiants uniques et des textes dans les trois langues", () => {
    expect(new Set(ITEMS.map((i) => i.id)).size).toBe(ITEMS.length);
    for (const i of ITEMS) for (const l of LOCALES) {
      expect(i.name[l], `${i.id} name ${l}`).toBeTruthy();
      expect(i.why[l], `${i.id} why ${l}`).toBeTruthy();
    }
    for (const q of QUESTIONS) for (const l of LOCALES) expect(q.title[l]).toBeTruthy();
  });
  it("classe chaque article dans une catégorie connue, avec des prix croissants", () => {
    const cats = CATEGORIES.map((c) => c.id);
    for (const i of ITEMS) {
      expect(cats).toContain(i.category);
      expect(i.price[0]).toBeLessThanOrEqual(i.price[1]);
      expect(i.price[1]).toBeLessThanOrEqual(i.price[2]);
    }
  });
  it("n'autorise jamais la seconde main pour un siège auto ou un matelas", () => {
    for (const id of ["siege-auto", "matelas"]) expect(ITEMS.find((i) => i.id === id)?.secondhandOk).toBeFalsy();
  });
});

describe("questionnaire", () => {
  it("encode et décode les réponses sans perte", () => {
    const a: Answers = { ...base, prefs: ["sbou3", "local"] };
    expect(decodeAnswers(encodeAnswers(a))).toEqual(a);
    expect(decodeAnswers(encodeAnswers(base))).toEqual(base);
  });
  it("refuse une adresse modifiée à la main", () => {
    expect(decodeAnswers("t3-yes")).toBeNull();
    expect(decodeAnswers(encodeAnswers(base).replace("confort", "luxe"))).toBeNull();
    expect(decodeAnswers(null)).toBeNull();
  });
});

describe("questions par occasion", () => {
  it("pose au plus 4 questions, connues, pour chaque occasion", () => {
    for (const o of OCCASION_IDS) {
      const qs = questionsFor(o);
      expect(qs.length, o).toBeGreaterThan(0);
      expect(qs.length, o).toBeLessThanOrEqual(4);
      for (const q of qs) expect(QUESTIONS.some((x) => x.id === q), `${o} ${q}`).toBe(true);
    }
  });
  it("naissance : fille, garçon ou surprise, puis la gamme", () => {
    expect(questionsFor("naissance")).toEqual(["baby", "gamme"]);
    expect(QUESTIONS.find((q) => q.id === "baby")!.options.map((o) => o.value)).toEqual(["girl", "boy", "unknown"]);
  });
  it("demande l'âge avant fille ou garçon pour un anniversaire", () => {
    expect(questionsFor("anniversaire").slice(0, 2)).toEqual(["age", "sex"]);
  });
});

describe("large choix", () => {
  it("propose aussi les articles qui ne vont pas avec les réponses, sans les cocher", () => {
    const l = line({ ...base, sleep: "parents" }, "cododo");
    expect(l?.fits).toBe(false);
    expect(l?.pre).toBe(false);
    expect(line({ ...base, sleep: "parents" }, "berceau")?.pre).toBe(true);
  });
});

describe("effets des questions sur les cadeaux", () => {
  const pre = (a: Partial<Answers>, id: string) => line({ ...base, ...a }, id)?.pre;
  it("le style coche d'avance les articles de ce style", () => {
    expect(pre({ style: "trad" }, "table-theiere")).toBe(true);
    expect(pre({ style: "trad" }, "cuisine-cafe")).toBe(false);
    expect(pre({ style: "modern" }, "cuisine-cafe")).toBe(true);
  });
  it("déjà installés : la base n'est pas cochée", () => {
    expect(pre({ settled: "new" }, "cuisine-batterie")).toBe(true);
    expect(pre({ settled: "complete" }, "cuisine-batterie")).toBe(false);
  });
  it("le jardin, le sac à main, les jouets de l'Aïd et la fête suivent les réponses", () => {
    expect(ids({ ...base, place: "flat" })).not.toContain("brico-jardin");
    expect(ids({ ...base, place: "garden" })).toContain("brico-jardin");
    expect(ids({ ...base, who: "m" })).not.toContain("perso-sac");
    expect(ids({ ...base, kids: "no" })).not.toContain("aid-jouets");
    expect(ids({ ...base, party: "no", prefs: ["anniversaire"] })).not.toContain("anniv-deco");
  });
  it("diplôme : ordinateur déjà là, études loin, premier travail", () => {
    expect(pre({ laptop: "yes" }, "etudes-ordi")).toBe(false);
    expect(pre({ next: "far" }, "voyage-valise")).toBe(true);
    expect(pre({ next: "work" }, "perso-montre")).toBe(true);
  });
});

describe("anniversaire selon l'âge", () => {
  const birthday = (age: Answers["age"]) => ids({ ...base, stage: "born", age, prefs: ["anniversaire"] });
  it("propose le porteur à 1-2 ans et la draisienne ou le vélo ensuite", () => {
    expect(birthday("a1")).toContain("anniv-porteur");
    expect(birthday("a1")).not.toContain("anniv-velo");
    expect(birthday("a3")).toContain("anniv-velo");
    expect(birthday("a3")).not.toContain("anniv-porteur");
  });
  it("ne propose pas de petits cadeaux pour les enfants invités à 1 an", () => {
    expect(birthday("a1")).not.toContain("anniv-invites");
    expect(birthday("a2")).toContain("anniv-invites");
  });
});

describe("moteur de liste", () => {
  it("adapte le repas à l'allaitement ou au biberon", () => {
    expect(ids(base)).toContain("coussinets");
    expect(ids(base)).not.toContain("lait");
    const bottle = ids({ ...base, feeding: "bottle" });
    expect(bottle).toContain("lait");
    expect(bottle).toContain("sterilisateur");
    expect(bottle).not.toContain("coussinets");
    expect(line({ ...base, feeding: "bottle" }, "biberons")?.qty).toBe(6);
  });
  it("choisit le couchage selon la réponse", () => {
    expect(ids(base)).toContain("berceau");
    expect(ids({ ...base, sleep: "cosleep" })).toContain("cododo");
    const room = ids({ ...base, sleep: "room" });
    expect(room).toContain("lit-barreaux");
    expect(line({ ...base, sleep: "room" }, "babyphone")?.priority).toBe("must");
  });
  it("double les quantités par bébé pour des jumeaux", () => {
    expect(line({ ...base, babies: "twins" }, "bodies")?.qty).toBe(2 * line(base, "bodies")!.qty);
    expect(line({ ...base, babies: "twins" }, "siege-auto")?.qty).toBe(2);
    expect(line({ ...base, babies: "twins" }, "poussette")?.qty).toBe(1);
    expect(line({ ...base, babies: "twins" }, "poussette")!.unitPrice).toBeGreaterThan(line(base, "poussette")!.unitPrice);
  });
  it("ajoute l'été ou l'hiver selon la saison et la région", () => {
    const summer = ids({ ...base, season: "summer" });
    expect(summer).toContain("moustiquaire");
    expect(summer).not.toContain("combinaison");
    expect(ids({ ...base, region: "cold" })).toContain("combinaison");
  });
  it("met le porte-bébé en indispensable sans ascenseur", () => {
    const stairs = { ...base, home: "stairs" as const };
    expect(line(stairs, "porte-bebe")?.priority).toBe("must");
    expect(line(stairs, "poussette")?.priority).toBe("useful");
  });
  it("retire la valise quand bébé est né, et n'ajoute le Sbou3 que sur demande", () => {
    expect(ids({ ...base, stage: "born" })).not.toContain("valise-documents");
    expect(ids(base).some((id) => id.startsWith("sbou3"))).toBe(false);
    expect(ids({ ...base, prefs: ["sbou3"] })).toContain("sbou3-tenue");
  });
  it("met à part ce qu'une famille possède peut-être déjà, hors du total", () => {
    const again = { ...base, first: "no" as const };
    expect(line(again, "poussette")?.maybeOwned).toBe(true);
    expect(total(buildList(again).lines)).toBeLessThan(total(buildList(base).lines));
  });
  it("divise par deux le prix des gros articles en seconde main, jamais celui du siège auto", () => {
    const used = { ...base, prefs: ["secondhand" as const] };
    expect(line(used, "poussette")!.unitPrice).toBe(Math.round(line(base, "poussette")!.unitPrice / 2));
    expect(line(used, "siege-auto")!.unitPrice).toBe(line(base, "siege-auto")!.unitPrice);
  });
  it("donne un total croissant d'Essentiel à Premium", () => {
    const e = total(buildList(base, "essentiel").lines);
    const c = total(buildList(base, "confort").lines);
    const p = total(buildList(base, "premium").lines);
    expect(e).toBeLessThan(c);
    expect(c).toBeLessThan(p);
  });
});
