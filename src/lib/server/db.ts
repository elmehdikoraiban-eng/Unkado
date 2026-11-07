import "server-only";
import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

/**
 * Base Neon (Postgres). L'intégration Neon de Vercel renseigne DATABASE_URL toute seule.
 * Les tables sont créées au premier appel si elles n'existent pas (voir db/schema.sql).
 */
let client: NeonQueryFunction<false, false> | null | undefined;
let ready: Promise<void> | null = null;

const SCHEMA = [
  `create table if not exists mamanona_registries (
    id uuid primary key default gen_random_uuid(),
    code text not null unique check (code ~ '^[a-z2-9]{8}$'),
    name text not null check (char_length(name) between 1 and 40),
    lang text not null check (lang in ('fr', 'ar', 'en')),
    tier text not null check (tier in ('essentiel', 'confort', 'premium')),
    lines jsonb not null check (jsonb_typeof(lines) = 'array' and jsonb_array_length(lines) between 1 and 200),
    created_at timestamptz not null default now()
  )`,
  `create table if not exists mamanona_reservations (
    id uuid primary key default gen_random_uuid(),
    registry_id uuid not null references mamanona_registries (id) on delete cascade,
    item_id text not null check (char_length(item_id) between 1 and 60),
    giver text not null check (char_length(giver) between 1 and 40),
    created_at timestamptz not null default now(),
    unique (registry_id, item_id)
  )`,
  `create index if not exists mamanona_reservations_registry_idx on mamanona_reservations (registry_id)`,
];

function connectionString(): string | undefined {
  return process.env.DATABASE_URL ?? process.env.POSTGRES_URL;
}

/** Client prêt à l'emploi (tables créées), ou null tant qu'aucune base n'est branchée. */
export async function db(): Promise<NeonQueryFunction<false, false> | null> {
  if (client === undefined) {
    const url = connectionString();
    client = url ? neon(url) : null;
  }
  if (!client) return null;
  const sql = client;
  ready ??= (async () => {
    for (const statement of SCHEMA) await sql.query(statement);
  })().catch((e) => {
    ready = null;
    throw e;
  });
  await ready;
  return sql;
}

export { SCHEMA };
