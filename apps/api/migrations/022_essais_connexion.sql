-- Essais de connexion ratés comptés par compte ET par adresse IP (audit AUD-01, 2026-11-24) :
-- quelqu'un qui tape au hasard ne bloque que lui-même, la vraie personne peut toujours se connecter.
create table if not exists mn_login_fails (
  key text primary key,
  user_id text not null,
  fails int not null default 0,
  locked_until timestamptz,
  updated_at timestamptz not null default now()
)
;
create index if not exists mn_login_fails_user_idx on mn_login_fails (user_id)
