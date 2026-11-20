import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import type { NestExpressApplication } from "@nestjs/platform-express";
import type { Sql } from "../src/common/db";

/**
 * MVP « outil seulement » (vente coupée) : cadeaux libres, idées du catalogue, « Je l'offre » sans paiement.
 * La vente est coupée avant de charger l'API (les autres fichiers de test la rallument).
 */
process.env.MN_SALES = "0";
const url = process.env.LOCAL_DATABASE_URL;
const run = url ? describe : describe.skip;

let app: NestExpressApplication;
let sql: Sql;
const server = () => app.getHttpServer();
const PHOTO = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

async function signup(name: string, email: string, phone: string) {
  const agent = request.agent(server());
  expect((await agent.post("/api/auth/signup").send({ name, email, phone, password: "motdepasse1", role: "femme" })).body).toEqual({ ok: true });
  return agent;
}

run("MVP sans vente", () => {
  let mom: request.Agent, aunt: request.Agent, cousin: request.Agent;
  let code = "";

  beforeAll(async () => {
    const { createSql } = await import("../src/common/db");
    const { migrate } = await import("../scripts/migrate");
    const { AppModule } = await import("../src/app.module");
    const { createApp } = await import("../src/bootstrap");
    sql = await createSql();
    await sql.query("drop schema public cascade; create schema public");
    await migrate(sql, () => {});
    app = await createApp(AppModule);
    mom = await signup("Salma", "salma@example.com", "0600000002");
    aunt = await signup("Nadia", "nadia@example.com", "0600000003");
    cousin = await signup("Imane", "imane@example.com", "0600000004");
  });

  afterAll(async () => {
    await app?.close();
  });

  it("crée une liste sans cagnotte, avec tous les produits disponibles", async () => {
    const created = await mom.post("/api/dossiers").send({ lang: "fr", role: "moi", shared: true, mode: "pot", babyName: "Salma", occasion: "mariage", topics: ["cuisine"], answers: {} });
    expect(created.body.ok).toBe(true);
    code = created.body.code;
    const view = (await mom.get(`/api/dossiers/${code}`)).body.dossier;
    expect(view.mode).toBe("items");
    expect(view.items.length).toBeGreaterThan(0);
    expect(view.items.every((i: { available: boolean }) => i.available)).toBe(true);
  });

  it("ajoute un cadeau libre avec lien et photo, refuse un lien qui n'est pas http", async () => {
    expect((await mom.post(`/api/dossiers/${code}/gifts`).send({ name: "Robot pâtissier", price: 1290, url: "javascript:alert(1)" })).status).toBe(400);
    expect((await aunt.post(`/api/dossiers/${code}/gifts`).send({ name: "Pirate" })).body).toEqual({ ok: false, reason: "missing" });
    expect((await mom.post(`/api/dossiers/${code}/gifts`).send({ name: "Robot pâtissier", price: 1290, url: "https://www.jumia.ma/robot", note: "Couleur rouge", photo: PHOTO })).body).toEqual({ ok: true });
    const view = (await mom.get(`/api/dossiers/${code}`)).body.dossier;
    const gift = view.items[0];
    expect(gift).toMatchObject({ productId: null, url: "https://www.jumia.ma/robot", unitPrice: 1290, available: true, name: { fr: "Robot pâtissier" }, why: { fr: "Couleur rouge" } });
    const photo = await request(server()).get(gift.imageUrl);
    expect(photo.status).toBe(200);
    expect(photo.headers["content-type"]).toBe("image/png");
  });

  it("ajoute une de nos idées à la liste", async () => {
    const shop = (await request(server()).get("/api/catalogue/shop")).body as { id: string; category: string }[];
    const before = (await mom.get(`/api/dossiers/${code}`)).body.dossier.items as { productId: string | null }[];
    const idea = shop.find((p) => !before.some((i) => i.productId === p.id))!;
    expect((await mom.post(`/api/dossiers/${code}/products`).send({ productId: idea.id })).body).toEqual({ ok: true });
    const after = (await mom.get(`/api/dossiers/${code}`)).body.dossier.items as { productId: string | null }[];
    expect(after.length).toBe(before.length + 1);
  });

  it("« Je l'offre » : réservé pour un seul proche, sans paiement, annulable", async () => {
    const view = (await mom.get(`/api/dossiers/${code}`)).body.dossier;
    const unlock = async (a: request.Agent) => expect((await a.post(`/api/dossiers/${code}/unlock`).send({ password: view.accessCode })).body).toEqual({ ok: true });
    await unlock(aunt);
    await unlock(cousin);
    const gift = view.items[0];
    // La vente est coupée : l'ancienne réservation payante est refusée.
    expect((await aunt.post("/api/paiements/claims").send({ code, itemId: gift.id })).body).toEqual({ ok: false, reason: "notfound" });
    expect((await aunt.post("/api/dossiers/offer").send({ code, itemId: gift.id, note: "Avec amour" })).body).toEqual({ ok: true });
    expect((await cousin.post("/api/dossiers/offer").send({ code, itemId: gift.id })).body).toEqual({ ok: false, reason: "taken" });
    const seen = (await cousin.get(`/api/dossiers/${code}`)).body.dossier;
    expect(seen.items[0].claim).toMatchObject({ status: "offered", byName: "Nadia", mine: false, note: "Avec amour" });
    expect(seen.progress.paid).toBe(1);
    // Pas dans les paiements de l'admin.
    const [{ n }] = await sql<{ n: number }>`select count(*)::int as n from mn_claims where status = 'offered' and expires_at is null`;
    expect(n).toBe(1);
    expect((await cousin.delete(`/api/dossiers/offer/${gift.id}`)).body).toEqual({ ok: false, reason: "missing" });
    expect((await aunt.delete(`/api/dossiers/offer/${gift.id}`)).body).toEqual({ ok: true });
    expect((await cousin.post("/api/dossiers/offer").send({ code, itemId: gift.id })).body).toEqual({ ok: true });
    const mine = (await cousin.get("/api/dossiers/mine")).body as { code: string; paid: number }[];
    expect(mine.find((d) => d.code === code)?.paid).toBe(1);
  });

  it("retire un cadeau libre pas encore pris", async () => {
    const view = (await mom.get(`/api/dossiers/${code}`)).body.dossier;
    const free = view.items.find((i: { claim: unknown }) => !i.claim);
    expect((await mom.delete(`/api/dossiers/${code}/items/${free.id}`)).body).toEqual({ ok: true });
    expect((await mom.get(`/api/dossiers/${code}`)).body.dossier.items.length).toBe(view.items.length - 1);
  });
});
