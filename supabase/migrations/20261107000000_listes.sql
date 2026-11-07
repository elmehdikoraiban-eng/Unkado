-- Listes de naissance partagées et réservations de cadeaux.
-- Les tables ne sont lues et écrites que par le serveur (clé service_role) :
-- la sécurité au niveau des lignes est activée sans aucune règle, donc la clé publique n'y a pas accès.

create table public.mamanona_registries (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z2-9]{8}$'),
  name text not null check (char_length(name) between 1 and 40),
  lang text not null check (lang in ('fr', 'ar', 'en')),
  tier text not null check (tier in ('essentiel', 'confort', 'premium')),
  -- [{ "id": "poussette", "qty": 1, "unitPrice": 3200 }, …]
  lines jsonb not null check (jsonb_typeof(lines) = 'array' and jsonb_array_length(lines) between 1 and 200),
  created_at timestamptz not null default now()
);

create table public.mamanona_reservations (
  id uuid primary key default gen_random_uuid(),
  registry_id uuid not null references public.mamanona_registries (id) on delete cascade,
  item_id text not null check (char_length(item_id) between 1 and 60),
  giver text not null check (char_length(giver) between 1 and 40),
  created_at timestamptz not null default now(),
  -- Un cadeau ne peut être réservé qu'une fois : c'est ce qui évite les doublons.
  unique (registry_id, item_id)
);

create index mamanona_reservations_registry_idx on public.mamanona_reservations (registry_id);

alter table public.mamanona_registries enable row level security;
alter table public.mamanona_reservations enable row level security;
