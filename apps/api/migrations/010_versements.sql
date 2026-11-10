-- Versements faits aux boutiques et aux affiliés : l'admin note chaque virement envoyé, pour savoir ce qu'il reste à verser.
create table if not exists mn_payouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references mn_users (id) on delete cascade,
  kind text not null check (kind in ('supplier', 'affiliate')),
  amount integer not null check (amount > 0),
  note text not null default '' check (char_length(note) <= 200),
  created_by uuid references mn_users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists mn_payouts_user_idx on mn_payouts (user_id, kind);
