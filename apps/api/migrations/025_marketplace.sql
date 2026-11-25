-- Marketplace (2026-11-25) : un vendeur choisit un produit du catalogue et ne met que SON prix et SON stock.
-- La fiche (nom, photos, sujet) reste commune ; un même produit peut avoir plusieurs vendeurs.
create table if not exists mn_offers (
  supplier_id uuid not null references mn_users (id) on delete cascade,
  product_id text not null references mn_products (id) on delete cascade,
  price integer not null check (price between 1 and 100000),
  stock integer not null default 0 check (stock between 0 and 100000),
  -- Dernière alerte « stock bas » envoyée ; remise à vide quand le stock remonte.
  alerted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (supplier_id, product_id)
);
create index if not exists mn_offers_product_idx on mn_offers (product_id);
-- Alerte par e-mail quand une offre descend à ce stock ou moins (0 = jamais).
alter table mn_suppliers add column if not exists low_stock integer not null default 2 check (low_stock between 0 and 1000);
-- Produit demandé par un vendeur (introuvable dans le catalogue) : « pending » tant que l'admin n'a pas répondu, puis « refused » ou vide (validé).
alter table mn_products add column if not exists review text check (review in ('pending', 'refused'));
alter table mn_products add column if not exists review_note text;
-- Vendeur qui a demandé le produit (il reste à lui seul tant que l'admin ne l'a pas validé, puis entre dans le catalogue commun).
alter table mn_products add column if not exists requested_by uuid references mn_users (id) on delete set null;
-- Vendeur choisi pour un cadeau payé (la meilleure offre au moment de la réservation).
alter table mn_claims add column if not exists seller_id uuid references mn_users (id) on delete set null;
-- Les produits déjà proposés par les boutiques deviennent leurs offres ; ceux pas encore validés passent « en attente ».
insert into mn_offers (supplier_id, product_id, price, stock)
  select supplier_id, id, greatest(price, 1), coalesce(stock, 0) from mn_products where supplier_id is not null
  on conflict do nothing;
update mn_products set review = 'pending', requested_by = supplier_id where supplier_id is not null and not active and review is null
