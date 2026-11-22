import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { sourceLabel, type AdminDashboard, type AdminUser, type AdminUserDetail } from "@mamanona/shared";
import { AppModule } from "../src/app.module";
import { createApp } from "../src/bootstrap";
import { createSql, type Sql } from "../src/common/db";
import { OWNER_EMAILS } from "../src/common/session";
import { migrate } from "../scripts/migrate";

/** Suivi des visites : source de la première visite, historique relié au compte, étapes du tableau de bord. */
const url = process.env.LOCAL_DATABASE_URL;
const run = url ? describe : describe.skip;

let app: NestExpressApplication;
let sql: Sql;
const server = () => app.getHttpServer();
const VID = "11111111-2222-4333-8444-555555555555";
const GUEST = "99999999-2222-4333-8444-555555555555";
const OWNER = { name: "Admin", email: OWNER_EMAILS[0], phone: "0600000001", password: "motdepasse1", role: "homme" };
const MOM = { name: "Salma", email: "salma@example.com", phone: "0600000002", password: "motdepasse2", role: "maman" };

describe("sourceLabel", () => {
  it("nomme la source simplement", () => {
    expect(sourceLabel(null)).toBe("Inconnu");
    expect(sourceLabel({})).toBe("Direct");
    expect(sourceLabel({ fb: true, c: "unkado test" })).toBe("Pub Meta");
    expect(sourceLabel({ r: "l.instagram.com" })).toBe("Instagram");
    expect(sourceLabel({ s: "ig", m: "paid" })).toBe("Pub Instagram");
    expect(sourceLabel({ s: "origine" })).toBe("origine");
    expect(sourceLabel({ r: "www.google.com" })).toBe("Google");
    expect(sourceLabel({ ref: "salma" })).toBe("Affilié (salma)");
    expect(sourceLabel({ r: "web.whatsapp.com" })).toBe("WhatsApp");
  });
});

run("Suivi des visites", () => {
  beforeAll(async () => {
    sql = await createSql();
    await sql.query("drop schema public cascade; create schema public");
    await migrate(sql, () => {});
    app = await createApp(AppModule);
  });
  afterAll(async () => {
    await app?.close();
  });

  it("garde la source, relie l'historique au compte à l'inscription et le montre dans l'admin", async () => {
    const mom = request.agent(server());
    mom.set("Cookie", `un_vid=${VID}`);
    // Arrivée par une pub Meta, puis un clic, avant d'avoir un compte.
    expect((await mom.post("/api/track").send({ v: VID, src: { fb: true, c: "Test posts", l: "/fr" }, e: [{ k: "view", p: "/fr" }] })).status).toBe(204);
    await mom.post("/api/track").send({ v: VID, e: [{ k: "click", p: "/fr", l: "Créer ma liste", h: "/fr/quiz" }, { k: "view", p: "/fr/quiz" }] });
    // Une deuxième source plus tard ne remplace pas la première.
    await mom.post("/api/track").send({ v: VID, src: { r: "google.com" }, e: [{ k: "view", p: "/fr" }] });
    expect((await mom.post("/api/auth/signup").send(MOM)).body).toEqual({ ok: true });
    await mom.post("/api/track").send({ v: VID, e: [{ k: "view", p: "/fr/moi" }] });

    const owner = request.agent(server());
    expect((await owner.post("/api/auth/signup").send(OWNER)).body).toEqual({ ok: true });
    const users = (await owner.get("/api/admin/users")).body as AdminUser[];
    const salma = users.find((u) => u.name === "Salma")!;
    expect(sourceLabel(salma.source)).toBe("Pub Meta");
    expect(users.find((u) => u.name === "Admin")!.source).toBeNull();

    const detail = (await owner.get(`/api/admin/users/${salma.id}`)).body as AdminUserDetail;
    expect(detail.events.map((e) => `${e.kind} ${e.path}`)).toEqual(["view /fr/moi", "view /fr", "view /fr/quiz", "click /fr", "view /fr"]);
    expect(detail.events.find((e) => e.kind === "click")).toMatchObject({ label: "Créer ma liste", href: "/fr/quiz" });
    expect(detail.events.at(-1)!.source).toMatchObject({ fb: true, c: "Test posts" });
    expect(detail.firstSeen).toBeTruthy();
  });

  it("refuse un envoi mal formé et ignore les robots", async () => {
    expect((await request(server()).post("/api/track").send({ v: "pas-un-id", e: [{ k: "view", p: "/" }] })).status).toBe(400);
    expect((await request(server()).post("/api/track").send({ v: VID, e: [{ k: "hack", p: "/" }] })).status).toBe(400);
    await request(server()).post("/api/track").set("User-Agent", "facebookexternalhit/1.1").send({ v: GUEST, e: [{ k: "view", p: "/fr" }] });
    expect(await sql`select 1 from mn_visitors where id = ${GUEST}`).toHaveLength(0);
  });

  it("compte les étapes : liste créée, partagée, ouverte par un proche", async () => {
    const mom = request.agent(server());
    expect((await mom.post("/api/auth/login").send({ identifier: MOM.email, password: MOM.password })).body).toEqual({ ok: true });
    const created = await mom.post("/api/dossiers").send({ lang: "fr", role: "maman", shared: false, babyName: "Rayan", topics: ["valise"], answers: {} });
    const code = created.body.code as string;
    expect(code).toBeTruthy();
    const owner = request.agent(server());
    await owner.post("/api/auth/login").send({ identifier: OWNER.email, password: OWNER.password });
    const before = ((await owner.get("/api/admin/dashboard?days=0")).body as AdminDashboard).funnel;
    // Le propriétaire (« Admin ») ne compte pas : ni son inscription ni ses visites.
    expect(before).toMatchObject({ visitors: 1, signups: 1, listCreators: 1, lists: 1, sharedLists: 0, visitedLists: 0 });

    // La créatrice partage et revoit sa liste (ne compte pas comme un proche) ; un proche l'ouvre depuis WhatsApp.
    await mom.set("Cookie", `un_vid=${VID}`).post("/api/track").send({ v: VID, e: [{ k: "share", p: `/fr/d/${code}`, l: "whatsapp", h: `https://unkado.com/fr/d/${code}` }, { k: "view", p: `/fr/d/${code}` }] });
    await request(server()).post("/api/track").send({ v: GUEST, src: { r: "web.whatsapp.com" }, e: [{ k: "view", p: `/fr/d/${code}` }] });
    const f = ((await owner.get("/api/admin/dashboard?days=0")).body as AdminDashboard).funnel;
    expect(f).toMatchObject({ visitors: 2, lists: 1, sharedLists: 1, visitedLists: 1, guests: 1, reservedLists: 0 });
    expect(f.trackingSince).toBeTruthy();
  });

  it("montre où les nouveaux visiteurs s'arrêtent (sans les proches ni l'équipe)", async () => {
    const BOUNCE = "aaaaaaaa-2222-4333-8444-555555555555";
    const QUIZ = "bbbbbbbb-2222-4333-8444-555555555555";
    // Arrivé d'Instagram, reparti sans rien toucher.
    await request(server()).post("/api/track").send({ v: BOUNCE, src: { r: "l.instagram.com", l: "/fr" }, e: [{ k: "view", p: "/fr" }] });
    // Entré dans le questionnaire, arrêté aux thèmes.
    await request(server()).post("/api/track").send({ v: QUIZ, e: [
      { k: "view", p: "/fr" }, { k: "click", p: "/fr", l: "Anniversaire" }, { k: "view", p: "/fr/quiz" },
      { k: "step", p: "/fr/quiz", l: "for" }, { k: "step", p: "/fr/quiz", l: "question-1" }, { k: "step", p: "/fr/quiz", l: "topics" }, { k: "step", p: "/fr/quiz", l: "topics" },
    ] });
    const owner = request.agent(server());
    await owner.post("/api/auth/login").send({ identifier: OWNER.email, password: OWNER.password });
    const f = ((await owner.get("/api/admin/dashboard?days=0")).body as AdminDashboard).funnel;
    expect(f.signupsTracked).toBe(1);
    const d = f.dropoff;
    expect(d).toMatchObject({ guestsOnly: 1, visitors: 3, clicked: 2, quiz: 2, signups: 1 });
    expect(Object.fromEntries(d.steps.map((x) => [x.label, x.count]))).toEqual({ for: 1, "question-1": 1, topics: 1 });
    expect(sourceLabel(d.sources.find((x) => x.visitors === 1 && x.clicked === 0)!.source)).toBe("Instagram");
    expect(d.landings[0]).toMatchObject({ path: "/fr", visitors: 3 });
  });

  it("Admin : bloque, débloque et change le mot de passe d'un compte", async () => {
    const owner = request.agent(server());
    await owner.post("/api/auth/login").send({ identifier: OWNER.email, password: OWNER.password });
    const mom = request.agent(server());
    expect((await mom.post("/api/auth/login").send({ identifier: MOM.email, password: MOM.password })).body).toEqual({ ok: true });
    const id = ((await owner.get("/api/admin/users")).body as AdminUser[]).find((u) => u.name === "Salma")!.id;
    const ownerId = ((await owner.get("/api/admin/users")).body as AdminUser[]).find((u) => u.name === "Admin")!.id;

    expect((await owner.put(`/api/admin/users/${id}/blocked`).send({ blocked: true })).body).toEqual({ ok: true });
    expect(((await owner.get("/api/admin/users")).body as AdminUser[]).find((u) => u.id === id)!.blocked).toBe(true);
    expect((await mom.get("/api/auth/me")).body).toEqual({ signedIn: false });
    expect((await request(server()).post("/api/auth/login").send({ identifier: MOM.email, password: MOM.password })).body).toEqual({ ok: false, reason: "blocked" });
    expect((await request(server()).post("/api/auth/login").send({ identifier: MOM.email, password: "mauvais-mdp" })).body).toEqual({ ok: false, reason: "wrong" });
    expect((await owner.put(`/api/admin/users/${ownerId}/blocked`).send({ blocked: true })).body).toEqual({ ok: false, reason: "self" });
    // Personne d'autre que l'admin.
    expect((await mom.put(`/api/admin/users/${id}/blocked`).send({ blocked: false })).status).toBeGreaterThanOrEqual(401);

    expect((await owner.put(`/api/admin/users/${id}/blocked`).send({ blocked: false })).body).toEqual({ ok: true });
    const again = request.agent(server());
    expect((await again.post("/api/auth/login").send({ identifier: MOM.email, password: MOM.password })).body).toEqual({ ok: true });

    expect((await owner.put(`/api/admin/users/${id}/password`).send({ password: "court" })).status).toBe(400);
    expect((await owner.put(`/api/admin/users/${id}/password`).send({ password: "nouveau-mdp-1" })).body).toEqual({ ok: true });
    expect((await again.get("/api/auth/me")).body).toEqual({ signedIn: false });
    expect((await request(server()).post("/api/auth/login").send({ identifier: MOM.email, password: MOM.password })).body).toEqual({ ok: false, reason: "wrong" });
    expect((await request(server()).post("/api/auth/login").send({ identifier: MOM.email, password: "nouveau-mdp-1" })).body).toEqual({ ok: true });
  });
});
