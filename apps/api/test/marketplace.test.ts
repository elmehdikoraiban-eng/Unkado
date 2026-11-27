import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { AppModule } from "../src/app.module";
import { createApp } from "../src/bootstrap";
import { createSql, type Sql } from "../src/common/db";
import { outbox } from "../src/common/mailer";
import { rankOffers } from "../src/common/offers";
import { migrate } from "../scripts/migrate";

/**
 * Marketplace (2026-11-25) : le vendeur choisit un produit du catalogue et ne met que son prix et son stock ;
 * un produit introuvable est demandé puis validé par l'admin ; plusieurs vendeurs par produit, la meilleure offre gagne.
 */
const url = process.env.LOCAL_DATABASE_URL;
const run = url ? describe : describe.skip;

let app: NestExpressApplication;
let sql: Sql;
const server = () => app.getHttpServer();

const OWNER = { name: "El Mehdi", email: "elmehdikoraiban@gmail.com", phone: "0600000001", password: "motdepasse1", role: "homme" };
const SHOP_A = { name: "Amina", email: "a@example.com", phone: "0600000011", password: "motdepasse2", role: "femme" };
const SHOP_B = { name: "Brahim", email: "b@example.com", phone: "0600000012", password: "motdepasse3", role: "homme" };
const MOM = { name: "Salma", email: "salma@example.com", phone: "0600000002", password: "motdepasse4", role: "maman" };

async function signup(user: typeof OWNER) {
  const agent = request.agent(server());
  expect((await agent.post("/api/auth/signup").send(user)).body).toEqual({ ok: true });
  return agent;
}

describe("rankOffers", () => {
  it("prend la moins chère, sauf une boutique de la ville de livraison à moins de 5 % de plus", () => {
    const offers = [{ id: "rabat", price: 100, stock: 3, city: "Rabat" }, { id: "casa", price: 104, stock: 1, city: "Casablanca" }, { id: "fes", price: 90, stock: 0, city: "Fès" }];
    expect(rankOffers(offers).map((o) => o.id)).toEqual(["rabat", "casa"]);
    expect(rankOffers(offers, "casablanca").map((o) => o.id)).toEqual(["casa", "rabat"]);
    expect(rankOffers([{ ...offers[0] }, { ...offers[1], price: 120 }], "Casablanca").map((o) => o.id)).toEqual(["rabat", "casa"]);
  });
});

run("Marketplace des vendeurs", () => {
  let owner: request.Agent, a: request.Agent, b: request.Agent, mom: request.Agent;
  let productId = "";

  beforeAll(async () => {
    sql = await createSql();
    await sql.query("drop schema public cascade; create schema public");
    await migrate(sql, () => {});
    app = await createApp(AppModule);
    owner = await signup(OWNER);
    a = await signup(SHOP_A);
    b = await signup(SHOP_B);
    mom = await signup(MOM);
    for (const [agent, shop, city] of [[a, "Chez Amina", "Rabat"], [b, "Bébé Brahim", "Casablanca"]] as const) {
      expect((await agent.post("/api/catalogue/fournisseur").send({ shop, city, phone: "", about: "" })).body).toEqual({ ok: true });
    }
    for (const s of (await owner.get("/api/catalogue/admin/fournisseurs")).body as { userId: string }[]) {
      expect((await owner.put(`/api/catalogue/admin/fournisseurs/${s.userId}`).send({ status: "active" })).body).toEqual({ ok: true });
    }
  });

  afterAll(async () => {
    await app?.close();
  });

  it("le vendeur cherche dans le catalogue et vend un produit avec seulement son prix et son stock", async () => {
    const hits = (await a.get("/api/catalogue/fournisseur/catalogue?q=poussette")).body as { id: string; sellers: number; mine: unknown }[];
    expect(hits.length).toBeGreaterThan(0);
    expect(hits[0]).toMatchObject({ sellers: 0, mine: null });
    productId = hits[0].id;
    expect((await a.put(`/api/catalogue/fournisseur/offres/${productId}`).send({ price: 1000, stock: 5 })).body).toEqual({ ok: true });
    const again = ((await a.get(`/api/catalogue/fournisseur/catalogue?ids=${productId}`)).body as { id: string; mine: unknown; sellers: number }[])[0];
    expect(again).toMatchObject({ id: productId, mine: { price: 1000, stock: 5 }, sellers: 1 });
    // Le nom, les photos et le sujet ne bougent pas : la fiche reste celle du catalogue.
    const [p] = await sql<{ name: { fr: string }; supplier_id: string | null }>`select name, supplier_id from mn_products where id = ${productId}`;
    expect(p.supplier_id).toBeNull();
    // Pas de vente sans boutique validée.
    expect((await mom.put(`/api/catalogue/fournisseur/offres/${productId}`).send({ price: 10, stock: 5 })).body).toEqual({ ok: false, reason: "forbidden" });
  });

  it("deux vendeurs sur le même produit : chacun voit s'il a la meilleure offre", async () => {
    expect((await b.put(`/api/catalogue/fournisseur/offres/${productId}`).send({ price: 950, stock: 6 })).body).toEqual({ ok: true });
    const offerA = ((await a.get("/api/catalogue/fournisseur")).body.offers as { productId: string; winning: boolean; best: number | null; sellers: number }[]).find((o) => o.productId === productId);
    const offerB = ((await b.get("/api/catalogue/fournisseur")).body.offers as { productId: string; winning: boolean; best: number | null }[]).find((o) => o.productId === productId);
    expect(offerA).toMatchObject({ winning: false, best: 950, sellers: 2 });
    expect(offerB).toMatchObject({ winning: true, best: 1000 });
  });

  it("e-mail quand le stock est bas, une seule fois jusqu'au réassort", async () => {
    const before = outbox.length;
    expect((await b.put(`/api/catalogue/fournisseur/offres/${productId}`).send({ price: 950, stock: 1 })).body).toEqual({ ok: true });
    expect(outbox.length).toBe(before + 1);
    expect(outbox.at(-1)).toMatchObject({ to: SHOP_B.email, subject: expect.stringContaining("Stock bas") });
    await b.put(`/api/catalogue/fournisseur/offres/${productId}`).send({ price: 950, stock: 0 });
    expect(outbox.length).toBe(before + 1);
    await b.put(`/api/catalogue/fournisseur/offres/${productId}`).send({ price: 950, stock: 9 });
    await b.put(`/api/catalogue/fournisseur/offres/${productId}`).send({ price: 950, stock: 2 });
    expect(outbox.length).toBe(before + 2);
    // Seuil à 0 : plus d'alerte.
    expect((await b.put("/api/catalogue/fournisseur/alerte").send({ lowStock: 0 })).body).toEqual({ ok: true });
    await b.put(`/api/catalogue/fournisseur/offres/${productId}`).send({ price: 950, stock: 9 });
    await b.put(`/api/catalogue/fournisseur/offres/${productId}`).send({ price: 950, stock: 1 });
    expect(outbox.length).toBe(before + 2);
    const logged = await sql<{ n: number }>`select count(*)::int as n from mn_mail_log where kind = 'stock'`;
    expect(logged[0].n).toBe(2);
  });

  it("le cadeau payé va à la meilleure offre et retire son stock", async () => {
    await sql`update mn_offers set stock = 3 where product_id = ${productId}`;
    const created = await mom.post("/api/dossiers").send({ lang: "fr", role: "maman", shared: true, babyName: "Rim", topics: ["sorties"], answers: {}, products: [productId] });
    expect(created.body.ok).toBe(true);
    const item = ((await mom.get(`/api/dossiers/${created.body.code}`)).body.dossier.items as { id: string; productId: string }[]).find((i) => i.productId === productId)!;
    await sql`update mn_dossiers set access_code = null, delivery_city = 'Rabat' where code = ${created.body.code}`;
    const aunt = await signup({ name: "Nadia", email: "n@example.com", phone: "0600000013", password: "motdepasse5", role: "tante" });
    expect((await aunt.post("/api/paiements/claims").send({ code: created.body.code, itemId: item.id })).body).toEqual({ ok: true });
    // Livraison à Rabat : Brahim (Casablanca, 950) est moins cher de plus de 5 % qu'Amina (Rabat, 1000) → Brahim.
    const [c] = await sql<{ seller_id: string }>`select seller_id from mn_claims where item_id = ${item.id}`;
    const [bid] = await sql<{ id: string }>`select id from mn_users where email = ${SHOP_B.email}`;
    expect(c.seller_id).toBe(bid.id);
    const stocks = await sql<{ stock: number; supplier_id: string }>`select stock, supplier_id from mn_offers where product_id = ${productId}`;
    expect(stocks.find((s) => s.supplier_id === bid.id)!.stock).toBe(2);
    // Annulée : le stock revient chez Brahim.
    expect((await aunt.delete(`/api/paiements/claims/${item.id}`)).body).toEqual({ ok: true });
    const back = await sql<{ stock: number }>`select stock from mn_offers where product_id = ${productId} and supplier_id = ${bid.id}`;
    expect(back[0].stock).toBe(3);
  });

  it("commande payée : e-mail au vendeur, il la marque Préparé puis Envoyé, l'admin voit le vendeur", async () => {
    await sql`update mn_offers set stock = 3 where product_id = ${productId}`;
    const created = await mom.post("/api/dossiers").send({ lang: "fr", role: "maman", shared: true, babyName: "Yasmine", topics: ["sorties"], answers: {}, products: [productId] });
    const item = ((await mom.get(`/api/dossiers/${created.body.code}`)).body.dossier.items as { id: string; productId: string }[]).find((i) => i.productId === productId)!;
    await sql`update mn_dossiers set access_code = null, delivery_city = 'Rabat' where code = ${created.body.code}`;
    const uncle = await signup({ name: "Karim", email: "k@example.com", phone: "0600000014", password: "motdepasse6", role: "oncle" });
    expect((await uncle.post("/api/paiements/claims").send({ code: created.body.code, itemId: item.id })).body).toEqual({ ok: true });
    const claim = ((await owner.get("/api/admin/claims")).body as { id: string; code: string; seller_shop: string | null; ship_status: string | null }[]).find((c) => c.code === created.body.code)!;
    expect(claim).toMatchObject({ seller_shop: "Bébé Brahim", ship_status: null });

    const before = outbox.length;
    expect((await owner.post(`/api/paiements/admin/${claim.id}/confirm`)).body).toEqual({ ok: true });
    expect(outbox.length).toBe(before + 1);
    expect(outbox.at(-1)).toMatchObject({ to: SHOP_B.email, subject: expect.stringContaining("Nouvelle commande") });
    expect((await sql<{ n: number }>`select count(*)::int as n from mn_mail_log where kind = 'order'`)[0].n).toBe(1);

    // Le vendeur la voit « À préparer » ; l'autre vendeur ne peut pas la marquer.
    const order = ((await b.get("/api/catalogue/fournisseur")).body.orders as { id: string; ship: string | null }[]).find((o) => o.id === claim.id)!;
    expect(order.ship).toBeNull();
    expect((await a.put(`/api/catalogue/fournisseur/commandes/${claim.id}`).send({ status: "prepared" })).body).toEqual({ ok: false, reason: "forbidden" });
    expect((await b.put(`/api/catalogue/fournisseur/commandes/${claim.id}`).send({ status: "prepared" })).body).toEqual({ ok: true });
    expect((await b.put(`/api/catalogue/fournisseur/commandes/${claim.id}`).send({ status: "shipped" })).body).toEqual({ ok: true });

    // L'admin suit l'état : dans Paiements, et sous la boutique dans Partenaires.
    const paid = ((await owner.get("/api/admin/claims?jours=90")).body as { id: string; ship_status: string | null }[]).find((c) => c.id === claim.id)!;
    expect(paid.ship_status).toBe("shipped");
    const shops = (await owner.get("/api/catalogue/admin/fournisseurs")).body as { shop: string; orders: { id: string; ship: string | null }[] }[];
    expect(shops.find((x) => x.shop === "Bébé Brahim")!.orders.find((o) => o.id === claim.id)!.ship).toBe("shipped");
    // Pas de deuxième e-mail pour la même commande.
    expect(outbox.length).toBe(before + 1);
  });

  it("produit introuvable : demande, « est-ce celui-là ? », puis validation par l'admin", async () => {
    const dup = (await a.get("/api/catalogue/fournisseur/semblables?q=poussette%20compacte%20noire")).body as unknown[];
    expect(Array.isArray(dup)).toBe(true);
    const added = await a.post("/api/catalogue/fournisseur/produits").send({ category: "sommeil", name: "Gigoteuse brodée main Amina", price: 320, stock: 4 });
    expect(added.body.ok).toBe(true);
    const id = added.body.id as string;
    // En attente : invisible dans le catalogue, visible dans « Mes demandes ».
    expect(((await b.get("/api/catalogue/fournisseur/catalogue?q=gigoteuse brodee main amina")).body as unknown[]).length).toBe(0);
    expect((await a.get("/api/catalogue/fournisseur")).body.requests).toMatchObject([{ id, review: "pending", price: 320, stock: 4 }]);
    const pending = (await owner.get("/api/catalogue/admin/demandes")).body as { id: string; shop: string }[];
    expect(pending).toMatchObject([{ id, shop: "Chez Amina" }]);
    expect((await mom.get("/api/catalogue/admin/demandes")).status).toBe(403);
    // L'admin corrige le nom et valide : le produit entre dans le catalogue de tous, l'offre d'Amina s'ouvre.
    const before = outbox.length;
    expect((await owner.put(`/api/catalogue/admin/demandes/${id}`).send({ decision: "accept", name: "Gigoteuse brodée à la main" })).body).toEqual({ ok: true });
    expect(outbox.length).toBe(before + 1);
    const hit = ((await b.get("/api/catalogue/fournisseur/catalogue?q=gigoteuse brodee a la main")).body as { id: string; sellers: number; best: number }[]).find((h) => h.id === id);
    expect(hit).toMatchObject({ sellers: 1, best: 320 });
    expect((await a.get("/api/catalogue/fournisseur")).body.requests).toEqual([]);
    expect((await owner.put(`/api/catalogue/admin/demandes/${id}`).send({ decision: "refuse" })).body).toEqual({ ok: false, reason: "missing" });

    // Refus avec raison : le vendeur la voit.
    const other = (await b.post("/api/catalogue/fournisseur/produits").send({ category: "sommeil", name: "Doublon test", price: 99, stock: 1 })).body.id as string;
    expect((await owner.put(`/api/catalogue/admin/demandes/${other}`).send({ decision: "refuse", note: "Existe déjà" })).body).toEqual({ ok: true });
    expect((await b.get("/api/catalogue/fournisseur")).body.requests).toMatchObject([{ id: other, review: "refused", note: "Existe déjà" }]);
  });

  it("import Excel : par référence ou par nom exact, lignes inconnues signalées", async () => {
    const [p2] = await sql<{ id: string; name: { fr: string } }>`select id, name from mn_products where shop is not null and active and id <> ${productId} order by id limit 1`;
    const res = await a.post("/api/catalogue/fournisseur/import").send({ rows: [
      { line: 2, ref: productId.toUpperCase(), name: "", price: 990, stock: 7 },
      { line: 3, ref: "", name: p2.name.fr, price: 120, stock: 3 },
      { line: 4, ref: "nexiste-pas", name: "", price: 10, stock: 1 },
      // Sans prix et pas encore vendu : le vendeur doit mettre son prix (plus de « Prix conseillé »).
      { line: 5, ref: p2.id, name: "", price: null, stock: 8 },
    ] });
    expect(res.body).toEqual({ ok: true, result: { updated: 2, unknown: [{ line: 4, label: "nexiste-pas", reason: "notfound" }, { line: 5, label: p2.id, reason: "price" }] } });
    const offers = (await a.get("/api/catalogue/fournisseur")).body.offers as { productId: string; price: number; stock: number }[];
    expect(offers.find((o) => o.productId === productId)).toMatchObject({ price: 990, stock: 7 });
    expect(offers.find((o) => o.productId === p2.id)).toMatchObject({ stock: 3 });
    expect((await a.delete(`/api/catalogue/fournisseur/offres/${p2.id}`)).body).toEqual({ ok: true });
  });

  it("catalogue propre : noms sans boutique, doublons sûrs déjà fusionnés, pas de « Prix conseillé » pour le vendeur", async () => {
    const [shopWords] = await sql<{ n: number }>`select count(*)::int as n from mn_products where shop is not null and active and (name->>'fr' ~* 'baby and mom|au maroc')`;
    expect(shopWords.n).toBe(0);
    const [alias] = await sql<{ old_id: string; new_id: string }>`select old_id, new_id from mn_product_alias limit 1`;
    expect(alias).toBeTruthy();
    const [old] = await sql<{ active: boolean }>`select active from mn_products where id = ${alias.old_id}`;
    expect(old?.active ?? false).toBe(false);
    const hits = (await a.get("/api/catalogue/fournisseur/catalogue?q=poussette")).body as Record<string, unknown>[];
    expect(hits[0]).not.toHaveProperty("refPrice");
  });

  it("l'admin fusionne deux fiches : listes et offres passent sur la fiche gardée", async () => {
    const [x, y] = await sql<{ id: string }>`select id from mn_products where shop is not null and active and category = 'sommeil' order by id limit 2`;
    const created = await mom.post("/api/dossiers").send({ lang: "fr", role: "maman", shared: true, babyName: "Doublon", topics: ["valise"], answers: {} });
    expect(created.body.ok).toBe(true);
    const [d] = await sql<{ id: string }>`select id from mn_dossiers where baby_name = 'Doublon'`;
    await sql`insert into mn_dossier_items (dossier_id, product_id, qty) values (${d.id}, ${y.id}, 1)`;
    expect((await a.put(`/api/catalogue/fournisseur/offres/${y.id}`).send({ price: 300, stock: 4 })).body).toEqual({ ok: true });

    expect((await mom.post("/api/catalogue/admin/doublons/fusion").send({ keep: x.id, ids: [x.id, y.id] })).status).toBe(403);
    expect((await owner.post("/api/catalogue/admin/doublons/fusion").send({ keep: "autre", ids: [x.id, y.id] })).body).toEqual({ ok: false, reason: "invalid" });
    expect((await owner.post("/api/catalogue/admin/doublons/fusion").send({ keep: x.id, ids: [x.id, y.id] })).body).toEqual({ ok: true });

    const [gone] = await sql<{ active: boolean; admin_locked: boolean }>`select active, admin_locked from mn_products where id = ${y.id}`;
    expect(gone).toEqual({ active: false, admin_locked: true });
    expect((await sql<{ product_id: string }>`select product_id from mn_dossier_items where dossier_id = ${d.id}`).map((r) => r.product_id)).toContain(x.id);
    expect((await sql<{ product_id: string }>`select product_id from mn_dossier_items where dossier_id = ${d.id}`).map((r) => r.product_id)).not.toContain(y.id);
    const offers = (await a.get("/api/catalogue/fournisseur")).body.offers as { productId: string }[];
    expect(offers.some((o) => o.productId === x.id)).toBe(true);
    expect(offers.some((o) => o.productId === y.id)).toBe(false);
    await a.delete(`/api/catalogue/fournisseur/offres/${x.id}`);

    // Le déploiement suivant ne remet pas la fiche fusionnée.
    await migrate(sql, () => {});
    expect((await sql<{ active: boolean }>`select active from mn_products where id = ${y.id}`)[0].active).toBe(false);
  });

  it("doublons à vérifier : liste pour l'admin, « Pas des doublons » les retire", async () => {
    // Le fichier n'en laisse plus (tous revus le 2026-11-25) : on ajoute deux groupes pour le test.
    const two = await sql<{ id: string }>`select id from mn_products where shop is not null and active order by id desc limit 4`;
    await sql`insert into mn_dup_groups (ids) values (${[two[0].id, two[1].id]}), (${[two[2].id, two[3].id]})`;
    const list = (await owner.get("/api/catalogue/admin/doublons")).body as { total: number; groups: { key: string; items: { id: string }[] }[] };
    expect(list.total).toBeGreaterThan(0);
    expect(list.groups[0].items.length).toBeGreaterThanOrEqual(2);
    expect((await owner.post("/api/catalogue/admin/doublons/ignorer").send({ key: list.groups[0].key })).body).toEqual({ ok: true });
    const after = (await owner.get("/api/catalogue/admin/doublons")).body as { total: number };
    expect(after.total).toBe(list.total - 1);
    const shop = (await owner.get("/api/catalogue/admin/boutiques?photos=1")).body as { total: number; counts: { photos: number; doublons: number } };
    expect(shop.counts.doublons).toBe(after.total);
    expect(shop.total).toBeGreaterThan(0);
  });
});
