-- Prix de livraison par ville, réglés dans Admin → Livraison par ville.
-- city_key = ville simplifiée (minuscules, sans accents, « casa » = « casablanca ») ; '*' = toutes les autres villes.
-- Le prix ne s'applique qu'aux achats pour soi sous le seuil de livraison gratuite (399 DH).
create table if not exists mn_shipping_rates (
  city_key text primary key,
  city text not null,
  price int not null check (price between 0 and 10000)
);
-- Frais de livraison retenus au moment de payer une commande pour soi (0 = offerte).
alter table mn_dossiers add column if not exists shipping_fee int not null default 0;
