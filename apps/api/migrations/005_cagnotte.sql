-- Mode de participation choisi par la maman : chaque proche offre un article (« items »),
-- ou chaque proche donne le montant qu'il veut sur le total de la liste (« pot », la cagnotte).
alter table mn_dossiers add column if not exists mode text not null default 'items' check (mode in ('items', 'pot'));

-- Participations à la cagnotte : un montant libre, payé par virement comme un cadeau.
create table if not exists mn_contributions (
  id uuid primary key default gen_random_uuid(),
  dossier_id uuid not null references mn_dossiers (id) on delete cascade,
  user_id uuid not null references mn_users (id) on delete cascade,
  status text not null check (status in ('reserved', 'review', 'paid')),
  reference text not null unique,
  amount integer not null check (amount between 1 and 100000),
  receipt text,
  gift_note text,
  admin_note text,
  expires_at timestamptz,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists mn_contributions_dossier_idx on mn_contributions (dossier_id);
create index if not exists mn_contributions_user_idx on mn_contributions (user_id);
