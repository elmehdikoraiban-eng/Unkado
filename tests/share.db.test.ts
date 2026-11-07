/**
 * Partage et réservation contre un vrai Postgres local (lancé seulement si TEST_DATABASE_URL est défini).
 * En production, les mêmes requêtes passent par le pilote Neon ; ici on le remplace par pg.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import pg from "pg";

const url = process.env.TEST_DATABASE_URL;
const pool = url ? new pg.Pool({ connectionString: url }) : null;

vi.mock("server-only", () => ({}));
vi.mock("@/lib/server/db", async () => {
  const { SCHEMA } = await vi.importActual<typeof import("@/lib/server/db")>("@/lib/server/db");
  const sql = Object.assign(
    async (strings: TemplateStringsArray, ...values: unknown[]) => {
      const text = strings.reduce((acc, s, i) => acc + s + (i < values.length ? `$${i + 1}` : ""), "");
      return (await pool!.query(text, values)).rows;
    },
    { query: async (text: string) => (await pool!.query(text)).rows },
  );
  let ready = false;
  return {
    SCHEMA,
    db: async () => {
      if (!ready) {
        for (const s of SCHEMA) await pool!.query(s);
        ready = true;
      }
      return sql;
    },
  };
});

describe.skipIf(!url)("partage et réservation", () => {
  beforeAll(async () => {
    await pool!.query("truncate table mamanona_reservations, mamanona_registries").catch(() => undefined);
  });
  afterAll(async () => {
    await pool!.end();
  });

  it("crée une liste, la relit, et n'accepte qu'une réservation par cadeau", async () => {
    const { createRegistry, reserveItem } = await import("@/app/actions");
    const { fetchRegistry } = await import("@/lib/server/registry");

    const bad = await createRegistry({ name: "Salma", lang: "fr", tier: "confort", lines: [{ id: "inconnu", qty: 1, unitPrice: 1 }] });
    expect(bad).toEqual({ ok: false, reason: "invalid" });

    const res = await createRegistry({
      name: "Salma",
      lang: "fr",
      tier: "confort",
      lines: [
        { id: "poussette", qty: 1, unitPrice: 3200 },
        { id: "bodies", qty: 8, unitPrice: 50 },
      ],
    });
    expect(res.ok).toBe(true);
    const code = (res as { code: string }).code;

    const reg = await fetchRegistry(code);
    expect(reg?.name).toBe("Salma");
    expect(reg?.lines.map((l) => l.id)).toEqual(["poussette", "bodies"]);

    expect(await reserveItem({ code, itemId: "poussette", giver: "Khalti Fatima" })).toEqual({ ok: true });
    expect(await reserveItem({ code, itemId: "poussette", giver: "Ali" })).toEqual({ ok: false, reason: "taken" });
    expect(await reserveItem({ code, itemId: "siege-auto", giver: "Ali" })).toEqual({ ok: false, reason: "invalid" });
    expect(await reserveItem({ code: "zzzzzzzz", itemId: "bodies", giver: "Ali" })).toEqual({ ok: false, reason: "notfound" });

    expect((await fetchRegistry(code))?.reservations).toEqual({ poussette: "Khalti Fatima" });
  });
});
