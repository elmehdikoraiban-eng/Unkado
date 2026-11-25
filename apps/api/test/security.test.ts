import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { AppModule } from "../src/app.module";
import { createApp } from "../src/bootstrap";
import { createSql, type Sql } from "../src/common/db";
import { migrate } from "../scripts/migrate";
import { MAX_OPEN_CLAIMS } from "../src/services/paiements/paiements.service";

/**
 * Tests de non-régression de l'audit de sécurité du 2026-11-09 (SECURITY_AUDIT_REPORT.md, SEC-xxx).
 * Même base locale que api.test.ts (LOCAL_DATABASE_URL, vidée au début).
 */
const url = process.env.LOCAL_DATABASE_URL;
const run = url ? describe : describe.skip;

let app: NestExpressApplication;
let sql: Sql;
const server = () => app.getHttpServer();

const OWNER = { name: "El Mehdi", email: "elmehdikoraiban@gmail.com", phone: "0600000001", password: "motdepasse1", role: "homme" };
const MOM = { name: "Salma", email: "salma@example.com", phone: "0600000002", password: "motdepasse2", role: "maman" };
const AUNT = { name: "Nadia", email: "nadia@example.com", phone: "0600000003", password: "motdepasse3", role: "tante" };
const SHOP = { name: "Boutique", email: "shop@example.com", phone: "0600000004", password: "motdepasse4", role: "femme" };

async function signup(user: typeof OWNER) {
  const agent = request.agent(server());
  expect((await agent.post("/api/auth/signup").send(user)).body).toEqual({ ok: true });
  return agent;
}

async function stockOf(id: string) {
  return (await sql<{ stock: number | null }>`select stock from mn_products where id = ${id}`)[0].stock;
}

/** Crée une liste partagée et met du stock sur tous ses articles. */
async function listWithStock(agent: request.Agent, stock = 10) {
  const created = await agent.post("/api/dossiers").send({ lang: "fr", role: "maman", shared: true, babyName: "Yasmine", topics: ["valise", "sommeil"], answers: { stage: "t3" } });
  expect(created.body.ok).toBe(true);
  const code = created.body.code as string;
  const view = (await agent.get(`/api/dossiers/${code}`)).body.dossier;
  await sql`update mn_products set stock = ${stock} where id = any(${view.items.map((i: { productId: string }) => i.productId)})`;
  await sql`update mn_dossiers set shared = true, access_code = null where code = ${code}`;
  return { code, items: view.items as { id: string; productId: string; qty: number }[] };
}

run("Audit de sécurité", () => {
  let owner: request.Agent, mom: request.Agent, aunt: request.Agent;

  beforeAll(async () => {
    sql = await createSql();
    await sql.query("drop schema public cascade; create schema public");
    await migrate(sql, () => {});
    app = await createApp(AppModule);
    owner = await signup(OWNER);
    mom = await signup(MOM);
    aunt = await signup(AUNT);
  });

  afterAll(async () => {
    await app?.close();
  });

  it("SEC-001 : changer le mot de passe ou l'e-mail demande le mot de passe actuel", async () => {
    const base = { name: "Salma", email: MOM.email, phone: MOM.phone };
    expect((await mom.put("/api/auth/account").send({ ...base, password: "nouveaumdp1" })).body).toEqual({ ok: false, reason: "currentWrong" });
    expect((await mom.put("/api/auth/account").send({ ...base, password: "nouveaumdp1", currentPassword: "mauvais!!" })).body).toEqual({ ok: false, reason: "currentWrong" });
    expect((await mom.put("/api/auth/account").send({ ...base, email: "pirate@example.com", password: "" })).body).toEqual({ ok: false, reason: "currentWrong" });
    // Le nom et le téléphone se changent sans mot de passe.
    expect((await mom.put("/api/auth/account").send({ ...base, name: "Salma B", password: "" })).body).toEqual({ ok: true });
    expect((await mom.put("/api/auth/account").send({ ...base, password: "nouveaumdp1", currentPassword: MOM.password })).body).toEqual({ ok: true });
    MOM.password = "nouveaumdp1";
  });

  it("SEC-002 : un nouveau mot de passe ferme les autres sessions", async () => {
    const other = request.agent(server());
    expect((await other.post("/api/auth/login").send({ identifier: AUNT.email, password: AUNT.password })).body).toEqual({ ok: true });
    expect((await other.get("/api/auth/me")).body.signedIn).toBe(true);
    const base = { name: "Nadia", email: AUNT.email, phone: AUNT.phone };
    expect((await aunt.put("/api/auth/account").send({ ...base, password: "nouveaumdp3", currentPassword: AUNT.password })).body).toEqual({ ok: true });
    AUNT.password = "nouveaumdp3";
    expect((await other.get("/api/auth/me")).body).toEqual({ signedIn: false });
    // La session qui a fait le changement reste ouverte.
    expect((await aunt.get("/api/auth/me")).body.signedIn).toBe(true);
  });

  it("SEC-003 : l'e-mail du propriétaire ne peut être ni pris ni quitté", async () => {
    const base = { name: "Nadia", phone: AUNT.phone, password: "", currentPassword: AUNT.password };
    expect((await aunt.put("/api/auth/account").send({ ...base, email: OWNER.email })).body).toEqual({ ok: false, reason: "emailTaken" });
    const ownerBase = { name: "El Mehdi", phone: OWNER.phone, password: "", currentPassword: OWNER.password };
    expect((await owner.put("/api/auth/account").send({ ...ownerBase, email: "autre@example.com" })).body).toEqual({ ok: false, reason: "emailTaken" });
    expect((await owner.get("/api/auth/me")).body).toMatchObject({ owner: true, email: OWNER.email });
  });

  it("SEC-004 : supprimer une liste rend le stock des réservations en attente", async () => {
    const { code, items } = await listWithStock(mom, 5);
    const it0 = items[0];
    expect((await aunt.post("/api/paiements/claims").send({ code, itemId: it0.id })).body).toEqual({ ok: true });
    expect(await stockOf(it0.productId)).toBe(5 - it0.qty);
    expect((await mom.delete(`/api/dossiers/${code}`)).body).toEqual({ ok: true });
    expect(await stockOf(it0.productId)).toBe(5);
  });

  it("SEC-005 : supprimer un compte rend le stock, et refuse s'il a payé une cagnotte", async () => {
    const temp = await signup({ name: "Temp", email: "temp@example.com", phone: "0600000010", password: "motdepasse9", role: "femme" });
    const { code, items } = await listWithStock(mom, 5);
    const it0 = items[0];
    expect((await temp.post("/api/paiements/claims").send({ code, itemId: it0.id })).body).toEqual({ ok: true });
    const users = (await owner.get("/api/admin/users")).body as { id: string; name: string }[];
    const tempId = users.find((u) => u.name === "Temp")!.id;
    expect((await owner.delete(`/api/admin/users/${tempId}`)).body).toEqual({ ok: true });
    expect(await stockOf(it0.productId)).toBe(5);

    // Participation à une cagnotte avec reçu : l'argent doit rester traçable.
    const giver = await signup({ name: "Giver", email: "giver@example.com", phone: "0600000011", password: "motdepasse8", role: "femme" });
    const pot = await mom.post("/api/dossiers").send({ lang: "fr", role: "maman", shared: true, babyName: "Pot", mode: "pot", topics: ["valise"], answers: {} });
    await sql`update mn_dossiers set access_code = null where code = ${pot.body.code}`;
    const c = await giver.post("/api/paiements/contributions").send({ code: pot.body.code, amount: 50 });
    expect(c.body.ok).toBe(true);
    expect((await giver.put(`/api/paiements/contributions/${c.body.id}/receipt`).send({ receipt: "data:image/jpeg;base64,/9j/4AAQ" })).body).toEqual({ ok: true });
    const giverId = ((await owner.get("/api/admin/users")).body as { id: string; name: string }[]).find((u) => u.name === "Giver")!.id;
    expect((await owner.delete(`/api/admin/users/${giverId}`)).body).toEqual({ ok: false, reason: "money" });
    // Après confirmation dans l'admin (force=1), le compte part quand même, avec ses paiements.
    expect((await owner.delete(`/api/admin/users/${giverId}?force=1`)).body).toEqual({ ok: true });
    expect(await sql`select 1 from mn_users where id = ${giverId}`).toHaveLength(0);
    expect(await sql`select 1 from mn_contributions where id = ${c.body.id}`).toHaveLength(0);
  });

  it("SEC-006 : la capture d'un virement n'est lisible que par l'admin, jamais en cache", async () => {
    const { code, items } = await listWithStock(mom, 5);
    expect((await aunt.post("/api/paiements/claims").send({ code, itemId: items[0].id })).body).toEqual({ ok: true });
    const receipt = "data:image/png;base64,iVBORw0KGgo=";
    expect((await aunt.put(`/api/paiements/claims/${items[0].id}/receipt`).send({ receipt })).body).toEqual({ ok: true });
    const claim = ((await owner.get("/api/admin/claims")).body as { code: string; receipt: string | null }[]).find((x) => x.code === code)!;
    expect(claim.receipt).toMatch(/^\/api\/admin\/receipts\/[0-9a-f-]{36}$/);
    const img = await owner.get(claim.receipt!);
    expect(img.status).toBe(200);
    expect(img.headers["cache-control"]).toBe("private, no-store");
    expect(img.headers["x-content-type-options"]).toBe("nosniff");
    expect((await aunt.get(claim.receipt!)).status).toBe(403);
    expect((await request(server()).get(claim.receipt!)).status).toBe(403);
  });

  it("SEC-007 : une personne ne peut pas bloquer tout le stock, ni réserver un article dans une cagnotte", async () => {
    const products = await sql<{ id: string }>`select id from mn_products where active order by id limit ${MAX_OPEN_CLAIMS + 2}`;
    await sql`update mn_products set stock = 100 where id = any(${products.map((p) => p.id)})`;
    const hoarder = await signup({ name: "Hoarder", email: "hoard@example.com", phone: "0600000012", password: "motdepasse7", role: "femme" });
    const [{ id: ownerId }] = await sql<{ id: string }>`select id from mn_users where email = ${MOM.email}`;
    const [{ id: dossierId }] = await sql<{ id: string }>`insert into mn_dossiers (code, owner_id, baby_name, shared, lang, topics)
      values ('zzzz2222', ${ownerId}, 'Stock', true, 'fr', '{valise}') returning id`;
    const itemIds = await sql<{ id: string }>`insert into mn_dossier_items (dossier_id, product_id, qty)
      select ${dossierId}, id, 1 from mn_products where id = any(${products.map((p) => p.id)}) returning id`;
    const reasons: string[] = [];
    for (const { id } of itemIds) reasons.push((await hoarder.post("/api/paiements/claims").send({ code: "zzzz2222", itemId: id })).body.reason ?? "ok");
    expect(reasons.filter((r) => r === "ok")).toHaveLength(MAX_OPEN_CLAIMS);
    expect(reasons.at(-1)).toBe("limit");

    const pot = await mom.post("/api/dossiers").send({ lang: "fr", role: "maman", shared: true, babyName: "Pot2", mode: "pot", topics: ["valise"], answers: {} });
    const potItem = (await mom.get(`/api/dossiers/${pot.body.code}`)).body.dossier.items[0];
    await sql`update mn_dossiers set access_code = null where code = ${pot.body.code}`;
    await sql`update mn_products set stock = 10 where id = ${potItem.productId}`;
    expect((await aunt.post("/api/paiements/claims").send({ code: pot.body.code, itemId: potItem.id })).body).toEqual({ ok: false, reason: "notfound" });
  });

  it("SEC-008 : une boutique non validée ne vend plus et ne modifie plus ses produits", async () => {
    const shop = await signup(SHOP);
    expect((await shop.post("/api/catalogue/fournisseur").send({ shop: "Ma boutique", city: "Rabat", phone: "", about: "" })).body).toEqual({ ok: true });
    const shopId = ((await owner.get("/api/catalogue/admin/fournisseurs")).body as { userId: string }[])[0].userId;
    expect((await owner.put(`/api/catalogue/admin/fournisseurs/${shopId}`).send({ status: "active" })).body).toEqual({ ok: true });
    const added = await shop.post("/api/catalogue/fournisseur/produits").send({ category: "valise", name: "Body brodé", price: 150, stock: 5 });
    expect(added.body.ok).toBe(true);
    // Marketplace : la demande passe par l'admin, puis le produit entre dans le catalogue commun avec l'offre de la boutique.
    expect((await owner.put(`/api/catalogue/admin/demandes/${added.body.id}`).send({ decision: "accept" })).body).toEqual({ ok: true });
    const hits = async () => ((await shop.get("/api/catalogue/fournisseur/catalogue?q=body brode")).body as { id: string; sellers: number }[]).find((h) => h.id === added.body.id);
    expect(await hits()).toMatchObject({ sellers: 1 });

    // L'admin repasse la boutique en « refusée » : ses offres ne comptent plus et elle ne peut plus rien modifier.
    expect((await owner.put(`/api/catalogue/admin/fournisseurs/${shopId}`).send({ status: "refused" })).body).toEqual({ ok: true });
    expect((await shop.put(`/api/catalogue/fournisseur/offres/${added.body.id}`).send({ price: 1, stock: 99 })).body).toEqual({ ok: false, reason: "forbidden" });
    expect((await shop.put(`/api/catalogue/fournisseur/produits/${added.body.id}/stock`).send({ stock: 99 })).body).toEqual({ ok: false, reason: "forbidden" });
    expect((await owner.get("/api/catalogue/admin/demandes")).body).toEqual([]);
    const [{ n }] = await sql<{ n: number }>`select count(*)::int as n from mn_offers o join mn_suppliers s on s.user_id = o.supplier_id and s.status = 'active' where o.product_id = ${added.body.id}`;
    expect(n).toBe(0);
  });

  it("SEC-009 : les routes admin refusent les visiteurs et les comptes simples", async () => {
    const anon = request(server());
    for (const path of ["/api/admin/claims", "/api/admin/users", "/api/admin/dashboard", "/api/admin/messages", "/api/catalogue/products", "/api/catalogue/admin/fournisseurs", "/api/dossiers/admin/affilies"]) {
      expect((await anon.get(path)).status, path).toBe(403);
      expect((await mom.get(path)).status, path).toBe(403);
    }
    expect((await mom.post("/api/admin/members").send({ email: MOM.email })).status).toBe(403);
    expect((await mom.put("/api/catalogue/settings").send({ bank_rib: "FR76 PIRATE" })).status).toBe(403);
  });
  it("L'admin ouvre une liste protégée ou privée sans le code d'accès, pas les autres comptes", async () => {
    const { code } = await listWithStock(mom);
    await sql`update mn_dossiers set access_code = '123456' where code = ${code}`;
    expect((await aunt.get(`/api/dossiers/${code}`)).body).toEqual({ state: "locked" });
    expect((await request(server()).get(`/api/dossiers/${code}`)).body).toEqual({ state: "locked" });
    const seen = (await owner.get(`/api/dossiers/${code}`)).body;
    expect(seen.state).toBe("open");
    // En lecture : l'admin n'a ni le code ni les droits de la créatrice.
    expect(seen.dossier).toMatchObject({ isOwner: false, accessCode: null });
    await sql`update mn_dossiers set shared = false where code = ${code}`;
    expect((await aunt.get(`/api/dossiers/${code}`)).body).toEqual({ state: "private" });
    expect((await owner.get(`/api/dossiers/${code}`)).body.state).toBe("open");
  });
  it("L'admin remet un compte à zéro (listes, cadeaux réservés, visites), le compte reste", async () => {
    const before = (await sql<{ n: number }>`select count(*)::int as n from mn_dossiers d join mn_users u on u.id = d.owner_id where u.email = ${MOM.email}`)[0].n;
    expect(before).toBeGreaterThan(0);
    const momId = (await sql<{ id: string }>`select id from mn_users where email = ${MOM.email}`)[0].id;
    expect((await mom.delete(`/api/admin/users/${momId}/dossiers`)).status).toBe(403);
    expect((await owner.delete(`/api/admin/users/${momId}/dossiers`)).body).toEqual({ ok: true, count: before });
    expect((await sql`select 1 from mn_dossiers where owner_id = ${momId}`)).toHaveLength(0);
    expect((await sql`select 1 from mn_claims where user_id = ${momId}`)).toHaveLength(0);
    expect((await sql`select 1 from mn_contributions where user_id = ${momId}`)).toHaveLength(0);
    expect((await mom.get("/api/auth/me")).body.signedIn).toBe(true);
  });
});
