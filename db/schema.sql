-- Référence : ces tables sont créées automatiquement au premier partage (src/lib/server/db.ts).
-- Elles ne sont lues et écrites que par le serveur, via DATABASE_URL.

create table if not exists mamanona_registries (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z2-9]{8}$'),
  name text not null check (char_length(name) between 1 and 40),
  lang text not null check (lang in ('fr', 'ar', 'en')),
  tier text not null check (tier in ('essentiel', 'confort', 'premium')),
  lines jsonb not null check (jsonb_typeof(lines) = 'array' and jsonb_array_length(lines) between 1 and 200),
  created_at timestamptz not null default now()
);

create table if not exists mamanona_reservations (
  id uuid primary key default gen_random_uuid(),
  registry_id uuid not null references mamanona_registries (id) on delete cascade,
  item_id text not null check (char_length(item_id) between 1 and 60),
  giver text not null check (char_length(giver) between 1 and 40),
  created_at timestamptz not null default now(),
  unique (registry_id, item_id)
);

create index if not exists mamanona_reservations_registry_idx on mamanona_reservations (registry_id);
