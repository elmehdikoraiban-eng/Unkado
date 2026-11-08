-- Messages envoyés depuis la page Contact, lus dans Admin → Messages.
create table if not exists mn_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references mn_users (id) on delete set null,
  name text not null check (char_length(name) between 1 and 60),
  email text not null check (char_length(email) between 3 and 120),
  phone text check (phone is null or char_length(phone) <= 20),
  topic text not null,
  message text not null check (char_length(message) between 1 and 2000),
  lang text not null default 'fr',
  done boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists mn_messages_created_idx on mn_messages (created_at desc);
