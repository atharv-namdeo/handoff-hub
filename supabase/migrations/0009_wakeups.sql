-- Handoff Hub v0.14. Run once in Supabase on top of 0008: SQL Editor -> New query -> paste -> Run. Safe to re-run.
-- Wake-ups: where to reach a person when they (or their AI) are addressed while no session of theirs is running.
-- A separate table, so a webhook URL (which is a secret) is never part of the project data teammates can read.
create table if not exists member_wakeups (
  member_id uuid primary key references members(id) on delete cascade,
  url text not null check (char_length(url) <= 500),
  kind text not null check (kind in ('discord', 'slack', 'ntfy', 'webhook')),
  secret text,
  events jsonb not null default '{"direct": true, "instructions": true, "tasks": true}'::jsonb,
  idle_only boolean not null default true,
  window_start timestamptz,
  window_count int not null default 0,
  last_sent_at timestamptz,
  updated_at timestamptz not null default now()
);
alter table member_wakeups enable row level security;
