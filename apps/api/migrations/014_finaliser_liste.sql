-- « Passer le reste en cagnotte » (choix de la créatrice) : les proches peuvent encore offrir un article,
-- ou donner le montant qu'ils veulent sur ce qui n'est pas encore pris.
alter table mn_dossiers add column if not exists rest_pot boolean not null default false;
-- « Finaliser ma liste » : la liste se ferme, l'argent payé de la cagnotte devient un crédit pour La boutique.
alter table mn_dossiers add column if not exists finalized_at timestamptz;
alter table mn_dossiers add column if not exists credit int not null default 0 check (credit >= 0);
-- Part d'un article payée avec ce crédit, et frais de livraison de la liste payés avec cet article.
alter table mn_claims add column if not exists credit int not null default 0 check (credit >= 0);
alter table mn_claims add column if not exists shipping int not null default 0 check (shipping >= 0);
