-- Promo sur un produit (La boutique) : un prix promo et une date de fin, réglés dans l'admin.
-- Sans date de fin, la promo dure jusqu'à ce qu'on vide le champ. Après la date, le prix normal revient tout seul.
alter table mn_products add column if not exists promo_price int check (promo_price is null or promo_price > 0);
alter table mn_products add column if not exists promo_until timestamptz;

-- Prix payé aujourd'hui dans La boutique : le prix promo s'il est valide, sinon le prix normal.
create or replace function mn_price(p mn_products) returns int language sql stable as $$
  select case when p.promo_price is not null and p.promo_price < p.price and (p.promo_until is null or p.promo_until > now())
    then p.promo_price else p.price end
$$;
