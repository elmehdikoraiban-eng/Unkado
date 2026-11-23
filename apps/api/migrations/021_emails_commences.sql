-- Création de compte en deux temps : l'e-mail tapé à la première étape est gardé sur le visiteur,
-- même si la personne ne finit pas (Admin → Utilisateurs → « Inscriptions commencées »).
alter table mn_visitors add column if not exists lead_email text;
alter table mn_visitors add column if not exists lead_at timestamptz;
create index if not exists mn_visitors_lead_idx on mn_visitors (lead_at desc) where lead_email is not null
