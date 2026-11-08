-- Virement groupé : plusieurs articles réservés par la même personne, payés en un seul virement.
-- Les articles du groupe partagent cette référence (motif du virement) et la même capture de reçu.
alter table mn_claims add column if not exists batch_ref text;
create index if not exists mn_claims_batch_idx on mn_claims (batch_ref) where batch_ref is not null;
