import { describe, expect, it } from "vitest";
import { cityKey, shippingFee } from "@mamanona/shared";

describe("livraison par ville", () => {
  const rates = [{ key: "casablanca", price: 20 }, { key: "rabat", price: 30 }, { key: "*", price: 40 }];
  it("regroupe les villes écrites à la main", () => {
    expect(cityKey(" CASA ")).toBe("casablanca");
    expect(cityKey("Fès")).toBe("fes");
    expect(cityKey("")).toBe("");
  });
  it("prend le prix de la ville, sinon celui des autres villes, et offre dès 399 DH", () => {
    expect(shippingFee(100, "Casablanca", rates)).toBe(20);
    expect(shippingFee(100, "casa", rates)).toBe(20);
    expect(shippingFee(100, "Oujda", rates)).toBe(40);
    expect(shippingFee(100, "", rates)).toBe(40);
    expect(shippingFee(399, "Rabat", rates)).toBe(0);
    expect(shippingFee(0, "Rabat", rates)).toBe(0);
    expect(shippingFee(100, "Oujda", [])).toBe(0);
    expect(shippingFee(100, "Rabat", [{ key: "rabat", price: 0 }, { key: "*", price: 40 }])).toBe(0);
  });
});
