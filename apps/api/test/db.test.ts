import { describe, expect, it } from "vitest";
import { createSql, databaseUrl } from "../src/common/db";

/** SEC-015 : un aperçu Vercel ne doit jamais utiliser la base de production. */
describe("choix de la base", () => {
  const prod = { DATABASE_URL: "postgres://prod", NEXT_PUBLIC_SITE_URL_DATABASE_URL: "postgres://prod2" };

  it("utilise la base de production en production", () => {
    expect(databaseUrl({ ...prod, VERCEL_ENV: "production" })).toBe("postgres://prod");
  });

  it("refuse la base de production dans un aperçu", async () => {
    expect(databaseUrl({ ...prod, VERCEL_ENV: "preview" })).toBeUndefined();
    await expect(createSql({ ...prod, VERCEL_ENV: "preview" })).rejects.toThrow(/Aperçu/);
  });

  it("accepte une base dédiée aux aperçus", () => {
    expect(databaseUrl({ ...prod, VERCEL_ENV: "preview", PREVIEW_DATABASE_URL: "postgres://preview" })).toBe("postgres://preview");
  });
});
