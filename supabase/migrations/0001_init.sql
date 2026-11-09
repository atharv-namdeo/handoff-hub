-- Handoff Hub schema. Run once in Supabase: SQL Editor -> New query -> paste -> Run.
-- All access goes through the API using the service-role key. RLS is enabled with no
-- policies, so the public anon key can never read or write these tables directly.

create extension if not exists pgcrypto;

create table projects (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  prd text not null default '' check (char_length(prd) <= 50000),
  prd_version int not null default 1,
  owner_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table members (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null,
  role text not null default 'member' check (role in ('leader', 'member')),
  created_at timestamptz not null default now(),
  unique (project_id, user_id)
);
create index on members (user_id);

-- MCP / web-link tokens. Only the sha256 hash is stored; the raw token is shown once.
create table api_tokens (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references members(id) on delete cascade,
  token_hash text not null unique,
  prefix text not null,
  label text not null default 'default',
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);

create table invites (
  code text primary key,
  project_id uuid not null references projects(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  expires_at timestamptz not null default now() + interval '7 days',
  created_at timestamptz not null default now()
);

create table tasks (
  id bigint generated always as identity primary key,
  project_id uuid not null references projects(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  details text not null default '' check (char_length(details) <= 5000),
  repo text,
  assignee_id uuid references members(id) on delete set null,
  status text not null default 'todo' check (status in ('todo', 'doing', 'review', 'blocked', 'done')),
  created_at timestamptz not null default now()
);
create index on tasks (project_id);

create table handoffs (
  id bigint generated always as identity primary key,
  project_id uuid not null references projects(id) on delete cascade,
  member_id uuid not null references members(id) on delete cascade,
  tool text,
  repo text,
  summary text not null check (char_length(summary) <= 8000),
  decisions text check (char_length(decisions) <= 8000),
  rejected text check (char_length(rejected) <= 8000),
  in_progress text check (char_length(in_progress) <= 8000),
  next_steps text check (char_length(next_steps) <= 8000),
  gotchas text check (char_length(gotchas) <= 8000),
  refs text check (char_length(refs) <= 8000),
  redactions int not null default 0,
  created_at timestamptz not null default now()
);
create index on handoffs (project_id, id desc);

create table reads (
  member_id uuid primary key references members(id) on delete cascade,
  last_handoff_id bigint not null default 0
);

alter table projects enable row level security;
alter table members enable row level security;
alter table api_tokens enable row level security;
alter table invites enable row level security;
alter table tasks enable row level security;
alter table handoffs enable row level security;
alter table reads enable row level security;
