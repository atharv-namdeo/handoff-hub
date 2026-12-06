-- Privacy-friendly site traffic for /admin: daily counters and daily unique-visitor fingerprints.
-- No IP addresses, user agents or cookies are stored: a visitor is a one-way hash that changes every day.
create table if not exists site_stats (
  day date not null,
  key text not null check (char_length(key) <= 120),
  n bigint not null default 0,
  primary key (day, key)
);
create table if not exists site_visitors (
  day date not null,
  vid text not null check (char_length(vid) <= 64),
  primary key (day, vid)
);
alter table site_stats enable row level security;
alter table site_visitors enable row level security;

-- Atomic +1 for a counter; only the server (service role) may call it.
create or replace function bump_stat(d date, k text) returns void
language sql security definer set search_path = public as $$
  insert into site_stats (day, key, n) values (d, k, 1)
  on conflict (day, key) do update set n = site_stats.n + 1;
$$;
revoke all on function bump_stat(date, text) from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then execute 'revoke all on function bump_stat(date, text) from anon'; end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then execute 'revoke all on function bump_stat(date, text) from authenticated'; end if;
  if exists (select 1 from pg_roles where rolname = 'service_role') then execute 'grant execute on function bump_stat(date, text) to service_role'; end if;
end $$;
