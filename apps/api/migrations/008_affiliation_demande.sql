-- Affiliation sur demande : un nouvel affilié attend l'approbation de l'admin. Les affiliés déjà créés restent approuvés.
alter table mn_affiliates add column if not exists status text not null default 'approved' check (status in ('pending', 'approved', 'refused'));
