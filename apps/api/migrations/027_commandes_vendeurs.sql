-- Commandes des vendeurs (2026-11-26) : le vendeur marque chaque cadeau payé « préparé » puis « envoyé »,
-- et reçoit un e-mail une seule fois quand une commande lui est attribuée.
alter table mn_claims add column if not exists ship_status text check (ship_status in ('prepared', 'shipped'));
alter table mn_claims add column if not exists ship_at timestamptz;
alter table mn_claims add column if not exists seller_notified_at timestamptz;
-- Les commandes déjà payées avant ce changement ne déclenchent pas d'e-mail.
update mn_claims set seller_notified_at = now() where status = 'paid' and seller_notified_at is null
