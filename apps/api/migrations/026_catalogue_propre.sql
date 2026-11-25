-- Catalogue propre (2026-11-25) : photo sur fond blanc ou non, doublons fusionnés, doublons probables à vérifier dans l'Admin.
alter table mn_products add column if not exists photo_white boolean;
-- Fiche fusionnée dans une autre : les listes et les offres qui l'utilisaient passent sur la fiche gardée.
create table if not exists mn_product_alias (
  old_id text primary key,
  new_id text not null,
  created_at timestamptz not null default now()
);
-- Doublons probables (calculés par scripts/clean-catalogue.mjs, rechargés à chaque déploiement).
create table if not exists mn_dup_groups (
  id serial primary key,
  ids text[] not null
);
-- Groupes marqués « Pas des doublons » par l'admin (ids triés, séparés par des espaces).
create table if not exists mn_dup_ignored (
  key text primary key,
  created_at timestamptz not null default now()
)
