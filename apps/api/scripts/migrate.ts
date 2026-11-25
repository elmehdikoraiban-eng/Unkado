import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { connectionString, createSql, type Sql } from "../src/common/db";
import { fillIdeaPhotos, photosFromModels, refreshIdeaModels, seedDupGroups, seedProducts, seedShopProducts, type ShopImportRow } from "../src/services/catalogue/catalogue.service";

/**
 * Applique les migrations SQL pas encore passées (dossier migrations/, dans l'ordre des numéros),
 * puis ajoute au catalogue les nouveaux articles. Lancé à chaque déploiement de l'API.
 */
const DIR = join(import.meta.dirname, "..", "migrations");

export async function migrate(sql: Sql, log = console.log) {
  await sql`create table if not exists mn_migrations (name text primary key, applied_at timestamptz not null default now())`;
  const done = new Set((await sql<{ name: string }>`select name from mn_migrations`).map((r) => r.name));
  for (const file of (await readdir(DIR)).filter((f) => f.endsWith(".sql")).sort()) {
    if (done.has(file)) continue;
    const text = await readFile(join(DIR, file), "utf8");
    for (const statement of text.split(/;\s*\n/).map((s) => s.replace(/^\s*--.*$/gm, "").trim()).filter(Boolean)) {
      await sql.query(statement);
    }
    await sql`insert into mn_migrations (name) values (${file})`;
    log(`migration appliquée : ${file}`);
  }
  await seedProducts(sql);
  // Catalogue des boutiques marocaines (fichier préparé par scripts/import-boutiques.mjs).
  const file = join(import.meta.dirname, "..", "data", "boutiques.json");
  const rows = await readFile(file, "utf8").then((t) => JSON.parse(t) as ShopImportRow[]).catch(() => null);
  if (rows) {
    await seedShopProducts(sql, rows);
    log(`catalogue des boutiques : ${rows.length} produits`);
    const dups = await readFile(join(import.meta.dirname, "..", "data", "doublons.json"), "utf8").then((t) => JSON.parse(t) as string[][]).catch(() => []);
    await seedDupGroups(sql, dups);
    log(`doublons à vérifier : ${dups.length} groupes`);
    log(`modèles des idées : ${await refreshIdeaModels(sql)}`);
    log(`idées sans photo complétées : ${await fillIdeaPhotos(sql)}`);
    if (!done.has("photos-modeles-2026-11-21")) {
      log(`photos des idées remplacées par un vrai modèle : ${await photosFromModels(sql)}`);
      await sql`insert into mn_migrations (name) values ('photos-modeles-2026-11-21') on conflict do nothing`;
    }
  }
}

if (process.argv[1]?.endsWith("migrate.ts")) {
  if (!process.env.LOCAL_DATABASE_URL && !connectionString()) {
    console.log("Pas de base configurée : migrations ignorées.");
  } else {
    createSql()
      .then((sql) => migrate(sql))
      .then(() => process.exit(0))
      .catch((e) => {
        console.error(e);
        process.exit(1);
      });
  }
}
