-- Produit de boutique modifié dans l'admin (caché, ou sujet changé) : l'import suivant ne le remet pas comme avant.
alter table mn_products add column if not exists admin_locked boolean not null default false
