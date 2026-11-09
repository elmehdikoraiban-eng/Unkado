-- Plateforme générale : chaque liste a une occasion (naissance, mariage, crémaillère…).
-- Les listes existantes sont des listes de naissance.
alter table mn_dossiers add column if not exists occasion text not null default 'naissance'
  check (occasion in ('naissance', 'mariage', 'fiancailles', 'anniversaire', 'maison', 'aid', 'diplome', 'autre'));
