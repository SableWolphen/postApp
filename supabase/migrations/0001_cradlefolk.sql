-- Cradlefolk hosted data. The private schema is not exposed through the Supabase REST API;
-- only the cradlefolk Edge Function reaches it through the database connection.
create extension if not exists pgcrypto with schema extensions;
create schema if not exists cradlefolk;
revoke all on schema cradlefolk from public, anon, authenticated;

create table cradlefolk.households (
  id text primary key,
  version integer not null,
  change_id text not null,
  data text not null
);
create table cradlefolk.members (
  account text not null,
  home text not null references cradlefolk.households(id) on delete cascade,
  slot text not null,
  primary key (account, home)
);
create unique index unique_slot on cradlefolk.members (home, slot);

create table cradlefolk.accounts (
  id text primary key,
  login text unique not null,
  secret text not null,
  recovery text not null
);
create table cradlefolk.sessions (
  id text primary key,
  uid text not null references cradlefolk.accounts(id) on delete cascade,
  expires bigint not null
);
create index sessions_uid on cradlefolk.sessions (uid);
create table cradlefolk.attempts (
  peer text primary key,
  n integer not null,
  until bigint not null
);

alter table cradlefolk.households enable row level security;
alter table cradlefolk.members enable row level security;
alter table cradlefolk.accounts enable row level security;
alter table cradlefolk.sessions enable row level security;
alter table cradlefolk.attempts enable row level security;
