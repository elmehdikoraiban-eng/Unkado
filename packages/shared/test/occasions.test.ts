import { describe, expect, it } from "vitest";
import { CATEGORIES, completeAnswers, GIFT_ITEMS, ITEMS, linesFor, OCCASIONS, occasionOf, questionsFor, REF_CODE_RE } from "../src";

describe("occasions", () => {
  it("chaque occasion a des sujets connus, une adresse unique et ses textes", () => {
    const slugs = new Set(OCCASIONS.map((o) => o.slug));
    expect(slugs.size).toBe(OCCASIONS.length);
    for (const o of OCCASIONS) {
      expect(o.topics.length).toBeGreaterThan(0);
      for (const t of o.topics) expect(CATEGORIES.some((c) => c.id === t)).toBe(true);
      for (const l of ["fr", "en", "ar"] as const) expect(o.name[l] && o.title[l] && o.intro[l] && o.seo[l]).toBeTruthy();
    }
  });

  it("une occasion inconnue retombe sur la naissance", () => {
    expect(occasionOf("nimporte").id).toBe("naissance");
  });

  it("chaque sujet cadeau propose des articles, sans question bébé", () => {
    const baby = ["baby", "arrival", "first", "feeding", "babies", "stage", "season"];
    const ids = new Set(ITEMS.map((i) => i.id));
    expect(ids.size).toBe(ITEMS.length);
    for (const o of OCCASIONS.filter((x) => x.id !== "naissance" && x.id !== "anniversaire")) {
      expect(questionsFor(o.id).filter((q) => baby.includes(q))).toEqual([]);
      expect(linesFor(o.topics, completeAnswers({}, o.topics)).length).toBeGreaterThan(0);
    }
    for (const it of GIFT_ITEMS) expect(CATEGORIES.some((c) => c.id === it.category)).toBe(true);
  });

  it("codes d'affiliation", () => {
    expect(REF_CODE_RE.test("salma-events")).toBe(true);
    expect(REF_CODE_RE.test("ab")).toBe(false);
    expect(REF_CODE_RE.test("Salma")).toBe(false);
  });
});
