import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { AppModule } from "../src/app.module";
import { createApp } from "../src/bootstrap";
import { createSql, type Sql } from "../src/common/db";
import { migrate } from "../scripts/migrate";
import { listCheckout } from "@mamanona/shared";
import { outbox } from "../src/common/mailer";

/**
 * Parcours complet sur une vraie base Postgres (LOCAL_DATABASE_URL, vidée au début) :
 * comptes, dossier, mot de passe du dossier, réservation, virement, admin.
 */
const url = process.env.LOCAL_DATABASE_URL;
const run = url ? describe : describe.skip;

let app: NestExpressApplication;
let sql: Sql;
const server = () => app.getHttpServer();

const OWNER = { name: "El Mehdi", email: "elmehdikoraiban@gmail.com", phone: "0600000001", password: "motdepasse1", role: "homme" };
const MOM = { name: "Salma", email: "salma@example.com", phone: "+212 6 00 00 00 02", password: "motdepasse2", role: "maman" };
const AUNT = { name: "Nadia", email: "nadia@example.com", phone: "0600000003", password: "motdepasse3", role: "tante" };

async function signup(user: typeof OWNER) {
  const agent = request.agent(server());
  const res = await agent.post("/api/auth/signup").send(user);
  expect(res.body).toEqual({ ok: true });
  return agent;
}

run("API Mamanona", () => {
  let owner: request.Agent, mom: request.Agent, aunt: request.Agent;
  let code = "";
  let accessCode = "";
  let itemId = "";
  let productId = "";

  beforeAll(async () => {
    sql = await createSql();
    await sql.query("drop schema public cascade; create schema public");
    await migrate(sql, () => {});
    app = await createApp(AppModule);
  });

  afterAll(async () => {
    await app?.close();
  });

  it("applique les migrations une seule fois et remplit le catalogue", async () => {
    await migrate(sql, () => {});
    const [{ n }] = await sql<{ n: number }>`select count(*)::int as n from mn_products`;
    expect(n).toBeGreaterThan(50);
  });

  it("inscrit des comptes et refuse un e-mail déjà pris", async () => {
    owner = await signup(OWNER);
    mom = await signup(MOM);
    aunt = await signup(AUNT);
    const again = await request(server()).post("/api/auth/signup").send({ ...MOM, phone: "0600000009" });
    expect(again.body).toEqual({ ok: false, reason: "emailTaken" });
    const me = await mom.get("/api/auth/me");
    expect(me.body).toMatchObject({ signedIn: true, name: "Salma", role: "femme", phone: "0600000002", admin: false });
    expect((await owner.get("/api/auth/me")).body).toMatchObject({ admin: true, owner: true });
  });

  it("refuse une saisie invalide avec le champ en cause", async () => {
    const res = await request(server()).post("/api/auth/signup").send({ ...MOM, email: "pas-un-mail" });
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ ok: false, reason: "invalid", field: "email" });
  });

  it("connecte par téléphone et bloque après 5 essais ratés, seulement depuis la même adresse", async () => {
    const ok = await request(server()).post("/api/auth/login").send({ identifier: "06 00 00 00 03", password: AUNT.password });
    expect(ok.body).toEqual({ ok: true });
    expect(String(ok.headers["set-cookie"])).toMatch(/mn_s=.*HttpOnly/);
    const tries = [];
    const attacker = () => request(server()).post("/api/auth/login").set("x-forwarded-for", "203.0.113.9");
    for (let i = 0; i < 5; i++) tries.push((await attacker().send({ identifier: OWNER.email, password: "mauvais!!" })).body.reason);
    expect(tries).toEqual(["wrong", "wrong", "wrong", "wrong", "locked"]);
    // L'inconnu reste bloqué, même avec le bon mot de passe…
    expect((await attacker().send({ identifier: OWNER.email, password: OWNER.password })).body).toEqual({ ok: false, reason: "locked" });
    // … mais la vraie personne, depuis son adresse, se connecte normalement (audit AUD-01).
    const real = await request(server()).post("/api/auth/login").set("x-forwarded-for", "198.51.100.4").send({ identifier: OWNER.email, password: OWNER.password });
    expect(real.body).toEqual({ ok: true });
  });

  it("propose des produits d'après le quiz puis crée le dossier", async () => {
    const preview = await request(server()).post("/api/catalogue/preview").send({ topics: ["valise", "sommeil"], answers: { stage: "t3" } });
    expect(preview.body.ok).toBe(true);
    expect(preview.body.products.length).toBeGreaterThan(3);
    productId = preview.body.products[0].id;

    const anonymous = await request(server()).post("/api/dossiers").send({ lang: "fr", role: "maman", shared: true, babyName: "Yasmine", topics: ["valise"], answers: {} });
    expect(anonymous.status).toBe(401);

    const created = await mom.post("/api/dossiers").send({ lang: "fr", role: "maman", shared: true, babyName: "Yasmine", topics: ["valise", "sommeil"], answers: { stage: "t3" } });
    expect(created.body.ok).toBe(true);
    code = created.body.code;
    expect(code).toMatch(/^[a-z2-9]{8}$/);

    const view = await mom.get(`/api/dossiers/${code}`);
    expect(view.body.state).toBe("open");
    expect(view.body.dossier).toMatchObject({ babyName: "Yasmine", isOwner: true });
    accessCode = view.body.dossier.accessCode;
    expect(accessCode).toMatch(/^\d{6}$/);
    itemId = view.body.dossier.items.find((i: { productId: string }) => i.productId === productId).id;

    const mine = await mom.get("/api/dossiers/mine");
    expect(mine.body.map((d: { code: string }) => d.code)).toEqual([code]);
  });

  it("demande le mot de passe du dossier aux proches", async () => {
    expect((await aunt.get(`/api/dossiers/${code}`)).body).toEqual({ state: "locked" });
    expect((await aunt.post(`/api/dossiers/${code}/unlock`).send({ password: "000000" === accessCode ? "111111" : "000000" })).body).toEqual({ ok: false, reason: "wrong" });
    expect((await aunt.post("/api/paiements/claims").send({ code, itemId })).body).toEqual({ ok: false, reason: "locked" });
    expect((await aunt.post(`/api/dossiers/${code}/unlock`).send({ password: accessCode })).body).toEqual({ ok: true });
    const view = await aunt.get(`/api/dossiers/${code}`);
    expect(view.body.state).toBe("open");
    expect(view.body.dossier).toMatchObject({ isOwner: false, accessCode: null, delivery: null });
  });

  it("réserve un cadeau seulement si l'admin a validé le stock", async () => {
    expect((await aunt.post("/api/paiements/claims").send({ code, itemId })).body).toEqual({ ok: false, reason: "unavailable" });

    expect((await mom.get("/api/catalogue/products")).status).toBe(403);
    const products = await owner.get("/api/catalogue/products");
    const p = products.body.find((x: { id: string }) => x.id === productId);
    const saved = await owner.post("/api/catalogue/products").send({ id: p.id, name: { fr: p.name.fr }, price: p.price, stock: 5, active: true });
    expect(saved.body).toEqual({ ok: true, id: p.id });

    expect((await aunt.post("/api/paiements/claims").send({ code, itemId })).body).toEqual({ ok: true });
    expect((await mom.post("/api/paiements/claims").send({ code, itemId })).body).toEqual({ ok: false, reason: "taken" });

    const view = await aunt.get(`/api/dossiers/${code}`);
    const item = view.body.dossier.items.find((i: { id: string }) => i.id === itemId);
    expect(item.claim).toMatchObject({ status: "reserved", mine: true, byName: "Nadia" });
    expect(item.claim.reference).toMatch(/^MN-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
    const momView = await mom.get(`/api/dossiers/${code}`);
    expect(momView.body.dossier.items.find((i: { id: string }) => i.id === itemId).claim.reference).toBeUndefined();
  });

  it("suit le virement jusqu'au paiement confirmé par l'admin", async () => {
    const receipt = "data:image/jpeg;base64,/9j/4AAQSkZJRg==";
    expect((await aunt.put(`/api/paiements/claims/${itemId}/receipt`).send({ receipt })).body).toEqual({ ok: true });

    // Reçu envoyé : la personne ne peut plus annuler, la trace du virement reste pour l'admin.
    expect((await aunt.delete(`/api/paiements/claims/${itemId}`)).body).toEqual({ ok: false, reason: "locked" });
    const mine = (await aunt.get(`/api/dossiers/${code}`)).body.dossier.items.find((i: { id: string }) => i.id === itemId);
    expect(mine.claim).toMatchObject({ status: "review", mine: true, hasReceipt: true });

    expect((await aunt.get("/api/admin/claims")).status).toBe(403);
    const claims = await owner.get("/api/admin/claims");
    const claim = claims.body.find((c: { code: string }) => c.code === code);
    // La liste ne recopie plus la capture : elle donne son adresse, lisible seulement par l'admin.
    expect(claim).toMatchObject({ status: "review", payer: "Nadia", receipt: `/api/admin/receipts/${claim.id}` });
    const img = await owner.get(claim.receipt);
    expect(img.status).toBe(200);
    expect(img.headers["content-type"]).toBe("image/jpeg");
    expect(img.headers["cache-control"]).toBe("private, no-store");
    expect((await aunt.get(claim.receipt)).status).toBe(403);

    expect((await owner.post(`/api/paiements/admin/${claim.id}/confirm`)).body).toEqual({ ok: true });
    const view = await mom.get(`/api/dossiers/${code}`);
    expect(view.body.dossier.progress.paid).toBe(1);
    expect(view.body.dossier.members.map((m: { name: string }) => m.name)).toEqual(["Salma", "Nadia"]);
  });

  it("garde la trace de l'argent : ni la liste ni le compte ne peuvent être supprimés", async () => {
    expect((await mom.delete(`/api/dossiers/${code}`)).body).toEqual({ ok: false, reason: "locked" });
    const users = await owner.get("/api/admin/users");
    const nadia = users.body.find((u: { name: string }) => u.name === "Nadia");
    expect(nadia).toMatchObject({ claims: 1 });
    expect((await owner.delete(`/api/admin/users/${nadia.id}`)).body).toEqual({ ok: false, reason: "money" });
  });

  it("montre le tableau de bord et gère les rôles admin", async () => {
    const dash = await owner.get("/api/admin/dashboard?days=7");
    // Le compte du propriétaire (et ceux des admins) ne compte pas dans les chiffres.
    expect(dash.body).toMatchObject({ users: 2, dossiers: 1, paid: 1 });
    // Période choisie par dates (du … au, inclus) : une période passée est vide.
    expect((await owner.get("/api/admin/dashboard?du=2020-01-01&au=2020-01-31")).body).toMatchObject({ newUsers: 0, newDossiers: 0, users: 2 });
    const today = new Date().toISOString().slice(0, 10);
    expect((await owner.get(`/api/admin/dashboard?du=${today}&au=${today}`)).body).toMatchObject({ newUsers: 2, newDossiers: 1 });
    expect(dash.body.series.length).toBeGreaterThan(0);

    expect((await owner.post("/api/admin/members").send({ email: AUNT.email })).body).toEqual({ ok: true });
    expect((await aunt.get("/api/admin/claims")).status).toBe(200);
    // Une admin ajoutée ne peut pas donner l'accès à d'autres : seul le propriétaire le peut.
    expect((await aunt.post("/api/admin/members").send({ email: MOM.email })).status).toBe(403);
  });

  it("paie plusieurs articles en un seul virement", async () => {
    const view = await aunt.get(`/api/dossiers/${code}`);
    const free = view.body.dossier.items.filter((i: { claim: unknown }) => !i.claim).slice(0, 2) as { id: string; productId: string; qty: number; unitPrice: number }[];
    expect(free).toHaveLength(2);
    const products = (await owner.get("/api/catalogue/products")).body as { id: string; name: { fr: string }; price: number }[];
    for (const f of free) {
      const p = products.find((x) => x.id === f.productId)!;
      await owner.post("/api/catalogue/products").send({ id: p.id, name: { fr: p.name.fr }, price: p.price, stock: 10, active: true });
      expect((await aunt.post("/api/paiements/claims").send({ code, itemId: f.id })).body).toEqual({ ok: true });
    }

    expect((await mom.post("/api/paiements/batch").send({ code })).body).toEqual({ ok: false, reason: "notfound" });
    const batch = await aunt.post("/api/paiements/batch").send({ code });
    expect(batch.body.ok).toBe(true);
    expect(batch.body.reference).toMatch(/^MN-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
    // Même groupe : même référence, pour qu'un virement déjà fait reste valable.
    expect((await aunt.post("/api/paiements/batch").send({ code })).body.reference).toBe(batch.body.reference);

    const after = await aunt.get(`/api/dossiers/${code}`);
    const grouped = after.body.dossier.items.filter((i: { claim: { batchRef?: string } | null }) => i.claim?.batchRef === batch.body.reference);
    expect(grouped).toHaveLength(2);

    const receipt = "data:image/jpeg;base64,/9j/4AAQSkZJRg==";
    expect((await mom.put("/api/paiements/batch/receipt").send({ code, reference: batch.body.reference, receipt })).body).toEqual({ ok: false, reason: "error" });
    expect((await aunt.put("/api/paiements/batch/receipt").send({ code, reference: batch.body.reference, receipt, note: "Mabrouk !" })).body).toEqual({ ok: true });
    // Un seul mot pour tout le virement : affiché une fois sur la liste.
    const notes = (await mom.get(`/api/dossiers/${code}`)).body.dossier.items.map((i: { claim: { note?: string | null } | null }) => i.claim?.note).filter(Boolean);
    expect(notes).toEqual(["Mabrouk !"]);

    const claims = (await owner.get("/api/admin/claims")).body as { id: string; status: string; batch_ref: string | null }[];
    const inBatch = claims.filter((c) => c.batch_ref === batch.body.reference);
    expect(inBatch.map((c) => c.status)).toEqual(["review", "review"]);

    expect((await owner.post(`/api/paiements/admin/batch/${batch.body.reference}/reject`).send({ note: "Montant incomplet" })).body).toEqual({ ok: true });
    const rejected = await aunt.get(`/api/dossiers/${code}`);
    for (const i of rejected.body.dossier.items.filter((x: { claim: { batchRef?: string } | null }) => x.claim?.batchRef === batch.body.reference))
      expect(i.claim).toMatchObject({ status: "reserved", adminNote: "Montant incomplet" });

    expect((await aunt.put("/api/paiements/batch/receipt").send({ code, reference: batch.body.reference, receipt })).body).toEqual({ ok: true });
    expect((await mom.post(`/api/paiements/admin/batch/${batch.body.reference}/confirm`)).status).toBe(403);
    expect((await owner.post(`/api/paiements/admin/batch/${batch.body.reference}/confirm`)).body).toEqual({ ok: true });
    expect((await mom.get(`/api/dossiers/${code}`)).body.dossier.progress.paid).toBe(3);
  });

  it("met à jour le compte et la photo de profil", async () => {
    const photo = "data:image/png;base64,iVBORw0KGgo=";
    const res = await mom.put("/api/auth/avatar").send({ photo });
    expect(res.body.url).toMatch(/^\/api\/auth\/avatar\/[0-9a-f-]{36}\?v=/);
    const img = await request(server()).get(res.body.url.split("?")[0]);
    expect(img.status).toBe(200);
    expect(img.headers["content-type"]).toBe("image/png");

    expect((await mom.put("/api/auth/account").send({ name: "Salma B", email: MOM.email, phone: "0600000002", password: "" })).body).toEqual({ ok: true });
    expect((await mom.put("/api/auth/account").send({ name: "Salma B", email: AUNT.email, phone: "0600000002", password: "", currentPassword: MOM.password })).body).toEqual({ ok: false, reason: "emailTaken" });
  });

  it("reçoit les messages de la page Contact et les montre à l'admin", async () => {
    const msg = { name: "Visiteuse", email: "v@example.com", topic: "question", message: "Bonjour, comment ça marche ?", lang: "fr" };
    expect((await request(server()).post("/api/contact").send(msg)).body).toEqual({ ok: true });
    // Robot (champ caché rempli) : « ok » mais rien n'est gardé.
    expect((await request(server()).post("/api/contact").send({ ...msg, website: "http://spam" })).body).toEqual({ ok: true });
    expect((await request(server()).post("/api/contact").send({ ...msg, message: "court" })).status).toBe(400);
    // Une personne connectée est reliée à son compte.
    expect((await mom.post("/api/contact").send({ ...msg, name: "Salma", email: MOM.email, topic: "account" })).body).toEqual({ ok: true });
    // Au plus 5 par heure et par e-mail.
    for (let i = 0; i < 4; i++) await request(server()).post("/api/contact").send(msg);
    expect((await request(server()).post("/api/contact").send(msg)).body).toEqual({ ok: false, reason: "limit" });

    expect((await mom.get("/api/admin/messages")).status).toBe(403);
    const list = (await owner.get("/api/admin/messages")).body as { id: string; user_id: string | null; topic: string }[];
    expect(list).toHaveLength(6);
    expect(list.filter((m) => m.user_id)).toHaveLength(1);
    expect((await owner.get("/api/admin/messages/unread")).body).toEqual({ count: 6 });
    expect((await owner.put(`/api/admin/messages/${list[0].id}/done`).send({ done: true })).body).toEqual({ ok: true });
    expect((await owner.delete(`/api/admin/messages/${list[1].id}`)).body).toEqual({ ok: true });
    expect((await owner.get("/api/admin/messages/unread")).body).toEqual({ count: 4 });
  });

  it("admin : tableau de bord, cagnotte comptée, dossiers à préparer et versements aux partenaires", async () => {
    // Une cagnotte payée compte dans « encaissé ». Nadia redevient une invitée simple : les gestes des admins ne comptent pas.
    const nadiaAdmin = ((await owner.get("/api/admin/members")).body as { id: string; email: string }[]).find((m) => m.email === AUNT.email)!;
    expect((await owner.delete(`/api/admin/members/${nadiaAdmin.id}`)).status).toBe(200);
    const before = (await owner.get("/api/admin/dashboard?days=0")).body;
    const pot = await mom.post("/api/dossiers").send({ lang: "fr", role: "maman", shared: true, babyName: "Cagnotte", mode: "pot", topics: ["valise"], answers: {} });
    const view = await mom.get(`/api/dossiers/${pot.body.code}`);
    expect((await aunt.post(`/api/dossiers/${pot.body.code}/unlock`).send({ password: view.body.dossier.accessCode })).body).toEqual({ ok: true });
    const gift = await aunt.post("/api/paiements/contributions").send({ code: pot.body.code, amount: 100 });
    expect(gift.body.ok).toBe(true);
    expect((await aunt.put(`/api/paiements/contributions/${gift.body.id}/receipt`).send({ receipt: "data:image/jpeg;base64,/9j/4AAQSkZJRg==" })).body).toEqual({ ok: true });
    expect((await owner.get("/api/admin/dashboard?days=0")).body.review).toBe(before.review + 1);
    expect((await owner.post(`/api/paiements/admin/${gift.body.id}/confirm`)).body).toEqual({ ok: true });
    const after = (await owner.get("/api/admin/dashboard?days=0")).body;
    expect(after.paidAmountAll).toBe(before.paidAmountAll + 100);
    expect(after.paid).toBe(before.paid + 1);
    expect(after.toPrepare).toBe(before.toPrepare + 1);
    expect(after.occasions.find((o: { key: string }) => o.key === "naissance").count).toBeGreaterThan(0);
    expect(typeof after.toValidate).toBe("number");

    // Historique des paiements : 7 jours par défaut, 90 jours pour l'onglet Virements ; les dossiers listent les articles payés.
    expect((await owner.get("/api/admin/claims?jours=90")).body.some((c: { id: string; status: string }) => c.id === gift.body.id && c.status === "paid")).toBe(true);
    const dossiers = (await owner.get("/api/admin/dossiers")).body as { code: string; paid_items: unknown[] }[];
    expect(dossiers.every((d) => Array.isArray(d.paid_items))).toBe(true);

    // Versements : refusé pour un compte qui n'est pas partenaire, noté pour une boutique, puis annulé.
    const users = (await owner.get("/api/admin/users")).body as { id: string; email: string }[];
    const auntId = users.find((u) => u.email === AUNT.email)!.id;
    expect((await mom.post("/api/admin/payouts").send({ userId: auntId, kind: "supplier", amount: 50 })).status).toBe(403);
    expect((await owner.post("/api/admin/payouts").send({ userId: auntId, kind: "supplier", amount: 50 })).body).toEqual({ ok: false, reason: "missing" });
    expect((await aunt.post("/api/catalogue/fournisseur").send({ shop: "Chez Nadia", city: "Fès", phone: "", about: "" })).body).toEqual({ ok: true });
    expect((await owner.post("/api/admin/payouts").send({ userId: auntId, kind: "supplier", amount: 0 })).status).toBe(400);
    expect((await owner.post("/api/admin/payouts").send({ userId: auntId, kind: "supplier", amount: 50, note: "Virement" })).body).toEqual({ ok: true });
    const shop = ((await owner.get("/api/catalogue/admin/fournisseurs")).body as { userId: string; paidOut: number }[]).find((x) => x.userId === auntId)!;
    expect(shop.paidOut).toBe(50);
    const payouts = (await owner.get("/api/admin/payouts")).body as { id: string; name: string; amount: number }[];
    expect(payouts[0]).toMatchObject({ name: "Chez Nadia", amount: 50 });
    expect((await owner.delete(`/api/admin/payouts/${payouts[0].id}`)).body).toEqual({ ok: true });
    expect((await owner.get("/api/admin/payouts")).body).toHaveLength(0);
  });

  it("achète pour soi et paie la liste et ses achats en un seul virement (panier)", async () => {
    const products = (await owner.get("/api/catalogue/products")).body as { id: string; name: { fr: string }; price: number; stock: number | null }[];
    const view = await aunt.get(`/api/dossiers/${code}`);
    const free = (view.body.dossier.items as { id: string; productId: string; claim: unknown }[]).find((i) => !i.claim)!;
    const listProduct = products.find((x) => x.id === free.productId)!;
    await owner.post("/api/catalogue/products").send({ id: listProduct.id, name: { fr: listProduct.name.fr }, price: listProduct.price, stock: 10, active: true });
    expect((await aunt.post("/api/paiements/claims").send({ code, itemId: free.id })).body).toEqual({ ok: true });

    // La boutique montre les vrais prix, et un produit sans stock validé comme indisponible.
    const own = products.find((x) => x.id !== listProduct.id && x.price > 0 && x.stock === null)!;
    const shop = (await request(server()).get("/api/catalogue/shop")).body as { id: string; price: number; available: boolean }[];
    expect(shop.find((x) => x.id === own.id)).toMatchObject({ price: own.price, available: false });
    expect((await request(server()).post("/api/paiements/self").send({ productId: own.id })).status).toBe(401);
    expect((await aunt.post("/api/paiements/self").send({ productId: own.id })).body).toEqual({ ok: false, reason: "unavailable" });
    await owner.post("/api/catalogue/products").send({ id: own.id, name: { fr: own.name.fr }, price: own.price, stock: 3, active: true });
    expect((await aunt.post("/api/paiements/self").send({ productId: own.id, lang: "fr" })).body).toEqual({ ok: true });
    expect((await aunt.post("/api/paiements/self").send({ productId: own.id })).body).toEqual({ ok: true });
    expect(((await owner.get("/api/catalogue/products")).body as { id: string; stock: number }[]).find((x) => x.id === own.id)!.stock).toBe(1);

    // Un seul panier : la partie de la liste et la partie « pour moi ».
    const cart = (await aunt.get("/api/paiements/cart")).body;
    const self = cart.groups.find((g: { kind: string }) => g.kind === "self");
    const list = cart.groups.find((g: { code: string }) => g.code === code);
    expect(self.items).toHaveLength(1);
    expect(self.items[0]).toMatchObject({ productId: own.id, qty: 2, amount: own.price * 2 });
    expect(list.items.some((i: { itemId: string }) => i.itemId === free.id)).toBe(true);
    expect(cart.total).toBe(cart.groups.flatMap((g: { items: { amount: number }[] }) => g.items).reduce((a: number, i: { amount: number }) => a + i.amount, 0));
    expect(cart.selfCode).toBe(self.code);
    // La commande pour soi n'est pas une liste : elle n'apparaît pas dans « Mes listes ».
    expect(((await aunt.get("/api/dossiers/mine")).body as { code: string }[]).some((d) => d.code === self.code)).toBe(false);
    expect((await mom.get(`/api/dossiers/${self.code}`)).body).toEqual({ state: "private" });

    // Pas d'adresse : on la demande avant le virement.
    expect((await aunt.post("/api/paiements/cart/batch")).body).toEqual({ ok: false, reason: "delivery" });
    expect((await aunt.put(`/api/dossiers/${self.code}/delivery`).send({ city: "Rabat", address: "3 rue des Orangers", phone: "0600000003" })).body).toEqual({ ok: true });
    const batch = (await aunt.post("/api/paiements/cart/batch")).body;
    expect(batch.reference).toMatch(/^MN-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
    expect((await aunt.post("/api/paiements/cart/batch")).body.reference).toBe(batch.reference);
    const receipt = "data:image/jpeg;base64,/9j/4AAQSkZJRg==";
    expect((await mom.put("/api/paiements/cart/receipt").send({ reference: batch.reference, receipt })).body).toEqual({ ok: false, reason: "error" });
    expect((await aunt.put("/api/paiements/cart/receipt").send({ reference: batch.reference, receipt, note: "Pour bébé" })).body).toEqual({ ok: true });
    expect((await aunt.get("/api/paiements/cart")).body.groups).toHaveLength(0);

    // Le petit mot reste sur la liste, pas sur l'achat pour soi.
    const claims = (await owner.get("/api/admin/claims")).body as { batch_ref: string; dossier_kind: string; gift_note: string | null; status: string; code: string }[];
    const grouped = claims.filter((c) => c.batch_ref === batch.reference);
    expect(grouped.every((c) => c.status === "review")).toBe(true);
    expect(grouped.find((c) => c.dossier_kind === "self")!.gift_note).toBeNull();
    expect(grouped.find((c) => c.code === code)!.gift_note).toBe("Pour bébé");
    // Prix de livraison par ville (admin) : « casa » et « Casablanca » donnent la même ville.
    expect((await mom.put("/api/admin/shipping").send({ rates: [], other: 1 })).status).toBe(403);
    expect((await owner.put("/api/admin/shipping").send({ rates: [{ city: "Rabat", price: 30 }, { city: "casa", price: 20 }, { city: "Fès", price: null }], other: 40 })).body).toEqual({ ok: true });
    expect((await owner.get("/api/admin/shipping")).body).toEqual(expect.arrayContaining([
      { key: "rabat", city: "Rabat", price: 30 }, { key: "casablanca", city: "casa", price: 20 }, { key: "*", city: "Autres villes", price: 40 }]));
    expect((await owner.get("/api/admin/shipping")).body).toHaveLength(3);
    await owner.put("/api/admin/shipping").send({ rates: [], other: null });
    expect((await owner.get("/api/admin/shipping")).body).toEqual([]);
    const adminDossiers = (await owner.get("/api/admin/dossiers")).body as { code: string; kind: string; delivery_city: string }[];
    expect(adminDossiers.find((d) => d.code === self.code)).toMatchObject({ kind: "self", delivery_city: "Rabat" });

    // Commande envoyée : visible dans « Mes commandes », et le prochain achat ouvre une nouvelle commande.
    expect((await aunt.get("/api/paiements/orders")).body[0]).toMatchObject({ code: self.code, pay: "review", amount: own.price * 2, city: "Rabat" });
    // Historique d'achats : la commande pour soi et le cadeau offert sur la liste, chacun sur sa ligne.
    const history = (await aunt.get("/api/paiements/history")).body as { kind: string; code: string; pay: string; amount: number }[];
    expect(history.find((h) => h.kind === "self")).toMatchObject({ code: self.code, pay: "review", amount: own.price * 2 });
    expect(history.some((h) => h.kind === "gift" && h.code === code)).toBe(true);
    expect((await request(app.getHttpServer()).get("/api/paiements/history")).status).toBe(401);
    expect((await owner.post(`/api/paiements/admin/batch/${batch.reference}/confirm`)).body).toEqual({ ok: true });
    expect((await aunt.get("/api/paiements/orders")).body[0]).toMatchObject({ code: self.code, pay: "paid" });
    expect((await aunt.post("/api/paiements/self").send({ productId: own.id })).body).toEqual({ ok: true });
    const next = (await aunt.get("/api/paiements/cart")).body;
    expect(next.selfCode).not.toBe(self.code);
    // L'adresse de la commande précédente est reprise.
    expect(next.delivery).toMatchObject({ city: "Rabat", address: "3 rue des Orangers" });
    // Annuler retire l'article de la commande et rend le stock.
    const again = next.groups[0].items[0];
    expect((await aunt.delete(`/api/paiements/claims/${again.itemId}`)).body).toEqual({ ok: true });
    expect((await aunt.get("/api/paiements/cart")).body.groups).toHaveLength(0);
    expect(((await owner.get("/api/catalogue/products")).body as { id: string; stock: number }[]).find((x) => x.id === own.id)!.stock).toBe(1);
  });

  it("passe le reste en cagnotte, finalise la liste et dépense le crédit dans La boutique", async () => {
    const receipt = "data:image/jpeg;base64,/9j/4AAQSkZJRg==";
    const created = await mom.post("/api/dossiers").send({ lang: "fr", role: "maman", shared: true, babyName: "Reste", mode: "items", topics: ["valise"], answers: {} });
    const rcode = created.body.code as string;
    type Item = { id: string; productId: string; qty: number; unitPrice: number; claim: unknown };
    const first = (await mom.get(`/api/dossiers/${rcode}`)).body.dossier;
    const items = first.items as Item[];
    expect(items.length).toBeGreaterThan(2);
    const products = (await owner.get("/api/catalogue/products")).body as { id: string; name: { fr: string }; price: number }[];
    for (const i of items) {
      const p = products.find((x) => x.id === i.productId)!;
      await owner.post("/api/catalogue/products").send({ id: p.id, name: { fr: p.name.fr }, price: p.price, stock: 20, active: true });
    }
    expect((await aunt.post(`/api/dossiers/${rcode}/unlock`).send({ password: first.accessCode })).body).toEqual({ ok: true });

    // Un proche offre un article, payé et confirmé.
    expect((await aunt.post("/api/paiements/claims").send({ code: rcode, itemId: items[0].id })).body).toEqual({ ok: true });
    const one = (await aunt.post("/api/paiements/batch").send({ code: rcode })).body;
    expect((await aunt.put("/api/paiements/batch/receipt").send({ code: rcode, reference: one.reference, receipt })).body).toEqual({ ok: true });
    expect((await owner.post(`/api/paiements/admin/batch/${one.reference}/confirm`)).body).toEqual({ ok: true });

    // Seule la créatrice passe le reste en cagnotte.
    expect((await aunt.put(`/api/dossiers/${rcode}/rest-pot`).send({ on: true })).body).toEqual({ ok: false, reason: "locked" });
    expect((await aunt.post("/api/paiements/contributions").send({ code: rcode, amount: 100 })).body).toEqual({ ok: false, reason: "notfound" });
    expect((await mom.put(`/api/dossiers/${rcode}/rest-pot`).send({ on: true })).body).toEqual({ ok: true });
    const rest = items.slice(1).reduce((n, i) => n + i.qty * i.unitPrice, 0);
    const restView = (await aunt.get(`/api/dossiers/${rcode}`)).body.dossier;
    expect(restView).toMatchObject({ mode: "items", restPot: true, finalized: null, shipping: null });
    expect(restView.pot).toMatchObject({ total: rest, paid: 0, open: rest });
    // La créatrice voit ce qui part chez elle et ce qui manque pour la livraison gratuite.
    expect((await mom.get(`/api/dossiers/${rcode}`)).body.dossier.shipping.value).toBe(items[0].qty * items[0].unitPrice);

    // Tout le reste est pris par la cagnotte : plus d'article à réserver.
    const gift = (await aunt.post("/api/paiements/contributions").send({ code: rcode, amount: rest })).body;
    expect(gift.ok).toBe(true);
    expect((await aunt.post("/api/paiements/claims").send({ code: rcode, itemId: items[1].id })).body).toEqual({ ok: false, reason: "pot" });
    expect((await aunt.put(`/api/paiements/contributions/${gift.id}/receipt`).send({ receipt })).body).toEqual({ ok: true });
    expect((await mom.put(`/api/dossiers/${rcode}/rest-pot`).send({ on: false })).body).toEqual({ ok: false, reason: "locked" });
    // Participation en vérification : on attend la confirmation avant de finaliser.
    expect((await mom.put(`/api/dossiers/${rcode}/delivery`).send({ city: "casa", address: "5 rue Atlas", phone: "0600000002" })).body).toEqual({ ok: true });
    expect((await mom.post(`/api/dossiers/${rcode}/finalize`)).body).toEqual({ ok: false, reason: "pending" });
    expect((await owner.post(`/api/paiements/admin/${gift.id}/confirm`)).body).toEqual({ ok: true });
    expect((await aunt.post(`/api/dossiers/${rcode}/finalize`)).body).toEqual({ ok: false, reason: "missing" });
    expect((await mom.post(`/api/dossiers/${rcode}/finalize`)).body).toEqual({ ok: true });
    expect((await mom.post(`/api/dossiers/${rcode}/finalize`)).body).toEqual({ ok: false, reason: "done" });

    // Liste fermée aux proches ; le crédit est à la créatrice.
    expect((await aunt.post("/api/paiements/claims").send({ code: rcode, itemId: items[1].id })).body).toEqual({ ok: false, reason: "closed" });
    expect((await aunt.post("/api/paiements/contributions").send({ code: rcode, amount: 50 })).body).toEqual({ ok: false, reason: "notfound" });
    expect((await aunt.post("/api/paiements/list").send({ code: rcode, productId: items[1].productId })).body).toEqual({ ok: false, reason: "notfound" });
    const fin = (await mom.get(`/api/dossiers/${rcode}`)).body.dossier;
    expect(fin.finalized).toMatchObject({ credit: rest, creditLeft: rest });

    // Elle prend un article restant et un article de La boutique ; la livraison de sa ville compte si on est sous 399 DH.
    await owner.put("/api/admin/shipping").send({ rates: [{ city: "Casablanca", price: 25 }], other: 40 });
    expect((await mom.post("/api/paiements/claims").send({ code: rcode, itemId: items[1].id })).body).toEqual({ ok: true });
    const extra = products.find((x) => x.price > 0 && !items.some((i) => i.productId === x.id))!;
    await owner.post("/api/catalogue/products").send({ id: extra.id, name: { fr: extra.name.fr }, price: extra.price, stock: 5, active: true });
    expect((await mom.post("/api/paiements/list").send({ code: rcode, productId: extra.id })).body).toEqual({ ok: true });
    expect((await mom.post("/api/paiements/list").send({ code: rcode, productId: extra.id })).body).toEqual({ ok: true });
    const cart = (await mom.get("/api/paiements/cart")).body;
    const group = cart.groups.find((g: { code: string }) => g.code === rcode);
    const goods = group.items.reduce((n: number, i: { amount: number }) => n + i.amount, 0);
    expect(goods).toBe(items[1].qty * items[1].unitPrice + 2 * extra.price);
    const co = listCheckout({ goods, shippedBefore: items[0].qty * items[0].unitPrice, shippingPaid: 0, credit: rest, city: "casa", rates: [{ key: "casablanca", price: 25 }, { key: "*", price: 40 }] });
    expect(group.finalized).toMatchObject({ credit: co.credit, shipping: co.shipping, creditLeft: rest });
    expect(cart.total).toBe(co.payable);
    // La liste n'a plus de virement à part : tout passe par le panier.
    expect((await mom.post("/api/paiements/batch").send({ code: rcode })).body).toEqual({ ok: false, reason: "notfound" });
    const pay = (await mom.post("/api/paiements/cart/batch")).body;
    expect(pay).toMatchObject({ ok: true, total: co.payable, paid: co.payable === 0 });
    if (!pay.paid) {
      expect((await mom.put("/api/paiements/cart/receipt").send({ reference: pay.reference, receipt })).body).toEqual({ ok: true });
      const net = ((await owner.get("/api/admin/claims")).body as { batch_ref: string; amount: number }[]).filter((c) => c.batch_ref === pay.reference);
      expect(net.reduce((n, c) => n + c.amount, 0)).toBe(co.payable);
      expect((await owner.post(`/api/paiements/admin/batch/${pay.reference}/confirm`)).body).toEqual({ ok: true });
    }
    expect((await mom.get(`/api/dossiers/${rcode}`)).body.dossier.finalized.creditLeft).toBe(rest - co.credit);
    await owner.put("/api/admin/shipping").send({ rates: [], other: null });
  });

  it("déconnecte", async () => {
    expect((await mom.post("/api/auth/logout")).body).toEqual({ ok: true });
    expect((await mom.get("/api/auth/me")).body).toEqual({ signedIn: false });
  });
  it("mot de passe oublié : lien par e-mail, 30 minutes, une seule fois", async () => {
    const who = { name: "Samira Alaoui", email: "samira@example.com", phone: "0600000077", password: "ancienmdp1", role: "femme" };
    expect((await request(server()).post("/api/auth/signup").send(who)).body).toEqual({ ok: true });
    // Même réponse qu'un compte existe ou non, et aucun e-mail pour une adresse inconnue.
    const before = outbox.length;
    expect((await request(server()).post("/api/auth/forgot").send({ email: "personne@example.com" })).body).toEqual({ ok: true });
    expect(outbox.length).toBe(before);
    expect((await request(server()).post("/api/auth/forgot").send({ email: "SAMIRA@example.com", lang: "ar" })).body).toEqual({ ok: true });
    const mail = outbox[outbox.length - 1];
    expect(mail.to).toBe("samira@example.com");
    expect(mail.text).toContain("مرحبًا Samira");
    const token = /\/ar\/mot-de-passe\?t=([A-Za-z0-9_-]+)/.exec(mail.text)![1];
    expect((await request(server()).post("/api/auth/reset/check").send({ token })).body).toEqual({ ok: true });
    const reset = await request(server()).post("/api/auth/reset").send({ token, password: "nouveaumdp2" });
    expect(reset.body).toEqual({ ok: true });
    expect(String(reset.headers["set-cookie"])).toMatch(/mn_s=/);
    // Le lien ne sert qu'une fois ; l'ancien mot de passe ne marche plus, le nouveau oui.
    expect((await request(server()).post("/api/auth/reset").send({ token, password: "autremdp33" })).body).toEqual({ ok: false, reason: "expired" });
    expect((await request(server()).post("/api/auth/login").send({ identifier: who.email, password: who.password })).body).toEqual({ ok: false, reason: "wrong" });
    expect((await request(server()).post("/api/auth/login").send({ identifier: who.email, password: "nouveaumdp2" })).body).toEqual({ ok: true });
    // Pas plus de 3 e-mails par heure pour un même compte.
    for (let i = 0; i < 4; i++) await request(server()).post("/api/auth/forgot").send({ email: who.email });
    expect(outbox.filter((m) => m.to === who.email)).toHaveLength(3);
    // L'admin voit chaque demande : envoyée, ou bloquée par la limite.
    const log = ((await owner.get("/api/admin/messages/envoyes")).body as { to_email: string; status: string; kind: string }[]).filter((m) => m.to_email === who.email);
    // Sans SMTP (tests), l'envoi est noté « échec : SMTP non configuré ».
    expect(log.filter((m) => m.status === "failed")).toHaveLength(3);
    expect(log.filter((m) => m.status === "limit")).toHaveLength(2);
    expect((await mom.get("/api/admin/messages/envoyes")).status).toBe(403);
  });
});
