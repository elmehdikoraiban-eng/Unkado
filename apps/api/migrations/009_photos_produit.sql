-- Photos en plus de la photo principale d'un produit (carrousel), de 1 à 3. Leurs adresses sont copiées dans mn_products.gallery.
create table if not exists mn_product_gallery (
  product_id text not null references mn_products (id) on delete cascade,
  pos int not null check (pos between 1 and 3),
  data text not null,
  updated_at timestamptz not null default now(),
  primary key (product_id, pos)
);
alter table mn_products add column if not exists gallery text[] not null default '{}';
