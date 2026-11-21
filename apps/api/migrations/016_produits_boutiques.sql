-- Catalogue des boutiques marocaines (choix d'El Mehdi, 2026-11-21) : des milliers de vrais produits (nom, marque, prix, photo, lien).
-- Ils vivent dans mn_products pour pouvoir être ajoutés à une liste, mais restent à part : « shop » non vide.
-- Le même produit vendu par plusieurs boutiques n'apparaît qu'une fois (offre la moins chère) ; les autres boutiques sont dans « offers ».
alter table mn_products add column if not exists brand text;
alter table mn_products add column if not exists shop text;
alter table mn_products add column if not exists source_url text;
alter table mn_products add column if not exists offers jsonb not null default '[]'::jsonb;
alter table mn_products add column if not exists search text;
create index if not exists mn_products_shop_idx on mn_products (shop, category) where shop is not null
