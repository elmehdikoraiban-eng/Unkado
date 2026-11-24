import { describe, expect, it } from "vitest";
import { pickModels, sameProduct, type Candidate } from "../src/services/catalogue/pickModels";

const c = (id: string, price: number, shop: string, name: string, photos = 1): Candidate => ({ id, price, shop, search: name, photos });
const PYJ = [
  c("a", 80, "s1", "pyjama coton blanc naissance"),
  c("b", 120, "s1", "pyjama velours rose naissance"),
  c("c", 150, "s2", "pyjama velours bleu naissance"),
  c("d", 200, "s3", "pyjama velours ecru naissance"),
  c("e", 260, "s2", "pyjama velours gris 12 mois"),
  c("f", 400, "s4", "pyjama coton ete fille naissance"),
];

describe("pickModels (méthode en 4 étapes)", () => {
  it("hiver + fille : velours rose d'abord, jamais le bleu", () => {
    const r = pickModels("pyjamas", 3, PYJ, { season: "winter", sex: "girl", gift: "mid" });
    expect(r[0].id).toBe("b");
    expect(r.map((x) => x.id)).not.toContain("c");
  });
  it("garçon : pas de rose", () => {
    const r = pickModels("pyjamas", 3, PYJ, { season: "winter", sex: "boy", gift: "mid" });
    expect(r.map((x) => x.id)).not.toContain("b");
  });
  it("taille : pas de 12 mois pour un vêtement de naissance", () => {
    const r = pickModels("pyjamas", 3, PYJ, { season: "winter", sex: "unknown", gift: "any" });
    expect(r.map((x) => x.id)).not.toContain("e");
  });
  it("× 3 = 3 modèles de boutiques différentes, quantité répartie", () => {
    const r = pickModels("pyjamas", 3, PYJ, { season: "mid", sex: "unknown", gift: "mid" });
    expect(r).toHaveLength(3);
    expect(new Set(r.map((x) => PYJ.find((p) => p.id === x.id)!.shop)).size).toBe(3);
    expect(r.reduce((s, x) => s + x.qty, 0)).toBe(3);
  });
  it("× 8 = au plus 3 modèles, total 8", () => {
    const r = pickModels("bodies", 8, PYJ, { gift: "mid" });
    expect(r).toHaveLength(3);
    expect(r.reduce((s, x) => s + x.qty, 0)).toBe(8);
  });
  it("petit budget : parmi les moins chers ; grand budget : parmi les plus chers", () => {
    const cheap = pickModels("x", 1, PYJ, { gift: "small" })[0].id;
    const dear = pickModels("x", 1, PYJ, { gift: "any" })[0].id;
    expect(PYJ.find((p) => p.id === cheap)!.price).toBeLessThan(PYJ.find((p) => p.id === dear)!.price);
  });
});

describe("sameProduct", () => {
  it("pas deux fois presque le même produit", () => {
    expect(sameProduct("serviettes maternite abena premium 15u", "serviettes maternite abena")).toBe(true);
    expect(sameProduct("pyjama velours rose naissance", "pyjama velours ecru naissance")).toBe(false);
    expect(sameProduct("body rose sophie la girafe", "grenouillere polaire carter s")).toBe(false);
  });
});
