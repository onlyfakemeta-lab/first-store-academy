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

-- signed acknowledgement that the course guarantees no earnings
alter table students add column if not exists signed_at timestamptz, add column if not exists signed_name text, add column if not exists signature text, add column if not exists signed_terms text;

-- promo codes (rows are added in the database, not here)
create table if not exists promo_codes (code text primary key, percent int not null check (percent between 1 and 100), price int, active boolean not null default true, created_at timestamptz not null default now());
alter table students add column if not exists promo_code text, add column if not exists price int;

-- set from the admin page once a payment is confirmed; lessons stay closed while null
alter table students add column if not exists paid_at timestamptz;

-- one row per browsing session, kept fresh by api/beat.js for the live view on the admin page
create table if not exists visits (sid uuid primary key, vid uuid, first_at timestamptz not null default now(), last_at timestamptz not null default now(), left_at timestamptz, page text not null, pages int not null default 1, src text, country text, city text, device text, email text, stage int not null default 0);
create index if not exists visits_last on visits (last_at);

-- voice questions and spoken answers: used for limits, and so each answer is spoken once
create table if not exists voice_log (id bigserial primary key, kind text not null, ip text not null, ref bigint unique, at timestamptz not null default now());

-- spot: where the visitor is on the page. told: 1 after a beat, 2 once Slack was told the visit ended
alter table visits add column if not exists spot text, add column if not exists told int not null default 0;
