-- « Acheter pour moi » : une commande pour soi, sans liste ni partage. Elle est gardée comme un dossier privé
-- de type « self » (une commande = un dossier), pour réutiliser les réservations, le virement groupé, le reçu et la livraison.
alter table mn_dossiers add column if not exists kind text not null default 'list' check (kind in ('list', 'self'));
create index if not exists mn_dossiers_self_idx on mn_dossiers (owner_id) where kind = 'self';
