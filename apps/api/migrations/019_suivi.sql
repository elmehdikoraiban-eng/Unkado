-- Suivi des visites (Admin → Utilisateurs : d'où vient chaque compte et ce qu'il a fait sur le site).
-- Un « visiteur » = un navigateur (cookie un_vid) ; il est relié au compte à l'inscription ou à la connexion.
create table if not exists mn_visitors (
  id uuid primary key,
  user_id uuid references mn_users (id) on delete set null,
  source jsonb,
  created_at timestamptz not null default now(),
  last_seen timestamptz not null default now()
);
create index if not exists mn_visitors_user_idx on mn_visitors (user_id);
create table if not exists mn_track_events (
  id bigserial primary key,
  visitor_id uuid not null references mn_visitors (id) on delete cascade,
  user_id uuid references mn_users (id) on delete cascade,
  kind text not null,
  path text not null,
  label text,
  href text,
  source jsonb,
  created_at timestamptz not null default now()
);
create index if not exists mn_track_events_user_idx on mn_track_events (user_id, created_at desc);
create index if not exists mn_track_events_visitor_idx on mn_track_events (visitor_id, created_at desc);
create index if not exists mn_track_events_created_idx on mn_track_events (created_at desc);
-- Source de la toute première visite, gardée sur le compte à l'inscription.
alter table mn_users add column if not exists source jsonb
