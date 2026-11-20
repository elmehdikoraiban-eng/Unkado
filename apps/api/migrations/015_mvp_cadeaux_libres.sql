-- MVP « outil seulement » (choix d'El Mehdi et Abdellah, 2026-11-20) : plus d'achat sur le site.
-- 1) Cadeaux libres : la créatrice ajoute un cadeau à elle (nom, prix indicatif, lien externe, photo), sans produit du catalogue.
alter table mn_dossier_items alter column product_id drop not null;
alter table mn_dossier_items add column if not exists custom_name text check (custom_name is null or char_length(custom_name) between 1 and 80);
alter table mn_dossier_items add column if not exists custom_price integer check (custom_price is null or custom_price between 0 and 1000000);
alter table mn_dossier_items add column if not exists custom_url text check (custom_url is null or char_length(custom_url) <= 500);
alter table mn_dossier_items add column if not exists custom_note text check (custom_note is null or char_length(custom_note) <= 200);
alter table mn_dossier_items add column if not exists photo_v text;
create table if not exists mn_item_photos (
  item_id uuid primary key references mn_dossier_items (id) on delete cascade,
  data text not null,
  updated_at timestamptz not null default now()
);
-- 2) « Je l'offre » : le proche réserve le cadeau (personne d'autre ne le prend) et l'achète où il veut. Statut « offered », sans délai ni paiement.
do $$ declare c record; begin for c in select conname from pg_constraint where conrelid = 'mn_claims'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%status%' loop execute format('alter table mn_claims drop constraint %I', c.conname); end loop; end $$;
alter table mn_claims add constraint mn_claims_status_check check (status in ('reserved', 'review', 'paid', 'offered'))
