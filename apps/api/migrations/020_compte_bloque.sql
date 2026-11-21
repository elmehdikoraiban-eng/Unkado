-- Admin → Utilisateurs : compte bloqué par l'admin (ne peut plus se connecter, ses sessions sont fermées).
alter table mn_users add column if not exists blocked_at timestamptz
