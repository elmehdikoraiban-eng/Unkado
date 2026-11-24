-- E-mails envoyés par le site (mot de passe oublié…), lus dans Admin → E-mails.
-- status : sent (parti), failed (refusé par le SMTP), limit (pas envoyé : trop de demandes dans l'heure).
create table if not exists mn_mail_log (
  id uuid primary key default gen_random_uuid(),
  kind text not null,
  to_email text not null,
  user_id uuid references mn_users (id) on delete set null,
  status text not null check (status in ('sent', 'failed', 'limit')),
  error text,
  created_at timestamptz not null default now()
);
create index if not exists mn_mail_log_created_idx on mn_mail_log (created_at desc);
