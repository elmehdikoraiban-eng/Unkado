-- Mot de passe oublié (2026-11-24) : lien envoyé par e-mail, valable 30 minutes, utilisable une seule fois.
-- Seule l'empreinte du jeton est gardée, jamais le jeton lui-même.
create table if not exists mn_password_resets (
  token_hash text primary key,
  user_id uuid not null references mn_users (id) on delete cascade,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists mn_password_resets_user_idx on mn_password_resets (user_id, created_at desc)
