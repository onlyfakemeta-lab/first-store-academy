create table if not exists students (email text primary key, joined_at timestamptz not null default now());
alter table students add column if not exists name text, add column if not exists order_no bigserial;

create table if not exists chat_log (
  id bigserial primary key,
  email text not null,
  chat uuid not null,
  ip text not null,
  question text not null,
  answer text,
  at timestamptz not null default now()
);
create index if not exists chat_log_at on chat_log (at);
create index if not exists chat_log_chat on chat_log (chat);
