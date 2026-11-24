import { describe, expect, it } from "vitest";
import { packSize, pickModel, qtyFor, sameProduct, type Candidate } from "../src/services/catalogue/pickModels";

const c = (id: string, price: number, shop: string, name: string, photos = 1): Candidate => ({ id, price, shop, search: name, photos });
const PYJ = [
  c("a", 80, "s1", "pyjama coton blanc naissance"),
  c("b", 120, "s1", "pyjama velours rose naissance"),
  c("c", 150, "s2", "pyjama velours bleu naissance"),
  c("d", 200, "s3", "pyjama velours ecru naissance"),
  c("e", 260, "s2", "pyjama velours gris 12 mois"),
  c("f", 400, "s4", "pyjama coton ete fille naissance"),
];

describe("pickModel (une pièce par idée)", () => {
  const id = (a: Parameters<typeof pickModel>[2], taken: Candidate[] = []) => pickModel("pyjamas", PYJ, a, taken)!.id;
  it("hiver + fille : velours rose", () => expect(id({ season: "winter", sex: "girl" })).toBe("b"));
  it("garçon : pas de rose", () => expect(id({ season: "winter", sex: "boy" })).not.toBe("b"));
  it("taille : pas de 12 mois pour un vêtement de naissance", () => {
    for (const gamme of ["low", "mid", "high"] as const) expect(id({ sex: "unknown", gamme })).not.toBe("e");
  });
  it("gamme : bas = moins cher que milieu, milieu = moins cher que haut", () => {
    const BAIN = [10, 20, 30, 40, 50, 60, 70, 80, 90].map((p, i) => c(`t${i}`, p * 10, `s${i}`, `transat bebe modele ${i}`));
    const price = (gamme: "low" | "mid" | "high") => pickModel("transat", BAIN, { gamme })!.price;
    expect(price("low")).toBeLessThan(price("mid"));
    expect(price("mid")).toBeLessThan(price("high"));
  });
  it("jamais le même produit pour deux idées", () => {
    const first = pickModel("pyjamas", PYJ, { gamme: "low" })!;
    expect(pickModel("pyjamas", PYJ, { gamme: "low" }, [first])!.id).not.toBe(first.id);
  });
});

describe("sameProduct", () => {
  it("pas deux fois presque le même produit", () => {
    expect(sameProduct("serviettes maternite abena premium 15u", "serviettes maternite abena")).toBe(true);
    expect(sameProduct("pyjama velours rose naissance", "pyjama velours ecru naissance")).toBe(false);
    expect(sameProduct("body rose sophie la girafe", "grenouillere polaire carter s")).toBe(false);
  });
});

describe("lots", () => {
  it("un lot de 4 compte pour 4 pièces", () => {
    expect(packSize("Lot de 4 Bodies à Manches Longues Éléphant")).toBe(4);
    expect(packSize("Ensemble de 2 Gigoteuses Bébé Carter's")).toBe(2);
    expect(packSize("Culottes de maternité jetables 5 pcs")).toBe(5);
    expect(packSize("Body Rose (1Mois) Sophie la girafe")).toBe(1);
    expect(packSize("Lot 2 Body demi Manches 100% Coton")).toBe(2);
    expect(packSize("Ensemble 2 Pièces Combinaison Et Bandeau")).toBe(1);
    expect(qtyFor(8, c("x", 339, "s", "Lot de 4 Bodies"))).toBe(2);
    expect(qtyFor(3, c("y", 80, "s", "Ensemble de 2 gigoteuses"))).toBe(2);
  });
});
