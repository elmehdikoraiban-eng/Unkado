import "server-only";
import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

/**
 * Base Neon (Postgres). L'intégration Neon de Vercel renseigne DATABASE_URL toute seule.
 * Les tables sont créées au premier appel si elles n'existent pas (voir db/schema.sql).
 * En local, LOCAL_DATABASE_URL pointe vers un Postgres classique pour tester.
 */
type Sql = NeonQueryFunction<false, false>;

let client: Sql | null | undefined;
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
  // ——— v2 : comptes, dossiers de famille, produits vendus, paiements par virement ———
  `create table if not exists mn_users (
    id uuid primary key default gen_random_uuid(),
    token_hash text not null unique,
    name text not null check (char_length(name) between 1 and 40),
    role text not null check (char_length(role) between 1 and 20),
    phone text check (phone is null or char_length(phone) between 6 and 20),
    created_at timestamptz not null default now()
  )`,
  `create table if not exists mn_products (
    id text primary key check (id ~ '^[a-z0-9-]{2,60}$'),
    category text not null,
    emoji text not null default '🎁',
    name jsonb not null,
    why jsonb not null default '{}'::jsonb,
    price integer not null check (price between 0 and 100000),
    stock integer check (stock is null or stock >= 0),
    active boolean not null default true,
    image_url text,
    sort integer not null default 0,
    updated_at timestamptz not null default now()
  )`,
  `create table if not exists mn_settings (key text primary key, value text not null)`,
  `create table if not exists mn_dossiers (
    id uuid primary key default gen_random_uuid(),
    code text not null unique check (code ~ '^[a-z2-9]{8}$'),
    owner_id uuid not null references mn_users (id) on delete cascade,
    baby_name text not null check (char_length(baby_name) between 1 and 40),
    shared boolean not null default true,
    lang text not null check (lang in ('fr', 'ar', 'en')),
    topics text[] not null default '{}',
    answers jsonb not null default '{}'::jsonb,
    status text not null default 'open' check (status in ('open', 'preparing', 'shipped', 'delivered')),
    delivery_city text,
    delivery_address text,
    delivery_phone text,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists mn_dossier_items (
    id uuid primary key default gen_random_uuid(),
    dossier_id uuid not null references mn_dossiers (id) on delete cascade,
    product_id text not null references mn_products (id),
    qty integer not null check (qty between 1 and 30),
    created_at timestamptz not null default now(),
    unique (dossier_id, product_id)
  )`,
  `create table if not exists mn_claims (
    id uuid primary key default gen_random_uuid(),
    item_id uuid not null unique references mn_dossier_items (id) on delete cascade,
    user_id uuid not null references mn_users (id) on delete cascade,
    status text not null check (status in ('reserved', 'review', 'paid')),
    reference text not null unique,
    amount integer not null,
    qty integer not null,
    receipt text,
    admin_note text,
    expires_at timestamptz,
    paid_at timestamptz,
    created_at timestamptz not null default now()
  )`,
  `create index if not exists mn_dossier_items_dossier_idx on mn_dossier_items (dossier_id)`,
  `create index if not exists mn_claims_user_idx on mn_claims (user_id)`,
];

async function localClient(url: string): Promise<Sql> {
  const pg = (await import("pg")).default;
  const pool = new pg.Pool({ connectionString: url });
  const run = async (strings: TemplateStringsArray, ...values: unknown[]) => {
    const text = strings.reduce((acc, s, i) => acc + s + (i < values.length ? `$${i + 1}` : ""), "");
    return (await pool.query(text, values)).rows;
  };
  const query = async (text: string, params?: unknown[]) => (await pool.query(text, params)).rows;
  return Object.assign(run, { query }) as unknown as Sql;
}

/**
 * DATABASE_URL en temps normal. Si l'intégration Neon a été branchée avec un préfixe
 * (par exemple « NEXT_PUBLIC_SITE_DATABASE_URL »), on prend la variable qui finit par DATABASE_URL.
 * Lecture côté serveur seulement : rien n'est envoyé au navigateur.
 */
function connectionString(): string | undefined {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  if (process.env.POSTGRES_URL) return process.env.POSTGRES_URL;
  const env = process.env as Record<string, string | undefined>;
  const key = Object.keys(env).find((k) => k.endsWith("_DATABASE_URL")) ?? Object.keys(env).find((k) => k.endsWith("_POSTGRES_URL"));
  return key ? env[key] : undefined;
}

/** Ajoute au catalogue vendu les articles qui n'y sont pas encore, sans toucher à ceux déjà modifiés dans l'admin. */
async function seedProducts(sql: Sql) {
  const { ITEMS } = await import("@/lib/catalog");
  const rows = ITEMS.filter((i) => i.price[1] > 0);
  for (let i = 0; i < rows.length; i++) {
    const it = rows[i];
    await sql.query(
      `insert into mn_products (id, category, emoji, name, why, price, sort)
       values ($1, $2, $3, $4::jsonb, $5::jsonb, $6, $7) on conflict (id) do nothing`,
      [it.id, it.category, it.emoji, JSON.stringify(it.name), JSON.stringify(it.why), it.price[1], i],
    );
  }
}

/** Client prêt à l'emploi (tables créées), ou null tant qu'aucune base n'est branchée. */
export async function db(): Promise<Sql | null> {
  if (client === undefined) {
    const local = process.env.LOCAL_DATABASE_URL;
    const url = connectionString();
    client = local ? await localClient(local) : url ? neon(url) : null;
  }
  if (!client) return null;
  const sql = client;
  ready ??= (async () => {
    for (const statement of SCHEMA) await sql.query(statement);
    await seedProducts(sql);
  })().catch((e) => {
    ready = null;
    throw e;
  });
  await ready;
  return sql;
}

export { SCHEMA };
