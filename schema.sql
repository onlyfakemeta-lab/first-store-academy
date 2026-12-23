create table if not exists students (email text primary key, joined_at timestamptz not null default now());
