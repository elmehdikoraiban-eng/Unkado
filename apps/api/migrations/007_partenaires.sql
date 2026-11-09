-- Espace fournisseur : une boutique par compte, validée par l'admin avant de vendre.
create table if not exists mn_suppliers (
  user_id uuid primary key references mn_users (id) on delete cascade,
  shop text not null check (char_length(shop) between 2 and 60),
  city text not null default '',
  phone text not null default '',
  about text not null default '',
  status text not null default 'pending' check (status in ('pending', 'active', 'refused')),
  commission integer not null default 15 check (commission between 0 and 50),
  created_at timestamptz not null default now()
);
-- Produits proposés par une boutique : inactifs tant que l'admin ne les a pas validés.
alter table mn_products add column if not exists supplier_id uuid references mn_users (id) on delete set null;
create index if not exists mn_products_supplier_idx on mn_products (supplier_id) where supplier_id is not null;

-- Affiliation : un code par compte, partagé en lien (?ref=code). Les listes créées avec ce lien gardent le code.
create table if not exists mn_affiliates (
  user_id uuid primary key references mn_users (id) on delete cascade,
  code text not null unique check (code ~ '^[a-z0-9-]{3,20}$'),
  channel text not null default '',
  rate integer not null default 5 check (rate between 0 and 30),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table mn_dossiers add column if not exists ref_code text;
create index if not exists mn_dossiers_ref_idx on mn_dossiers (ref_code) where ref_code is not null;
