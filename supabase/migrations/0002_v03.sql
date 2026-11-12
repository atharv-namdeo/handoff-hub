-- Handoff Hub v0.3. Run once in Supabase on top of 0001: SQL Editor -> New query -> paste -> Run.
-- Safe to re-run: every statement is "if not exists" or replaces what it created.
-- New tables get RLS with no policies, like 0001: only the API (service-role key) can touch them.

begin;

alter table projects add column if not exists webhook_url text check (webhook_url is null or char_length(webhook_url) <= 500);
-- Remote control. The hub cannot change anything inside someone's AI tool: these are served to every AI as instructions.
alter table projects add column if not exists rules text not null default '' check (char_length(rules) <= 4000);
alter table projects add column if not exists model_policy text not null default '' check (char_length(model_policy) <= 500);
alter table projects add column if not exists frozen boolean not null default false;
alter table projects add column if not exists freeze_note text check (freeze_note is null or char_length(freeze_note) <= 300);

alter table members add column if not exists last_seen_at timestamptz;
alter table members add column if not exists last_tool text;
alter table members add column if not exists working_on text check (working_on is null or char_length(working_on) <= 200);
alter table members add column if not exists github_login text;
-- Live "I am editing these files" claim, used for collision warnings. Newline-separated paths or path prefixes.
alter table members add column if not exists working_files text check (working_files is null or char_length(working_files) <= 1000);
alter table members add column if not exists working_repo text check (working_repo is null or char_length(working_repo) <= 200);
alter table members add column if not exists working_since timestamptz;
alter table members add column if not exists paused boolean not null default false;
alter table members add column if not exists last_model text check (last_model is null or char_length(last_model) <= 60);

-- Files a handoff touched, and what the change forces in other repos / on other people.
alter table handoffs add column if not exists files text check (files is null or char_length(files) <= 4000);
alter table handoffs add column if not exists affects text check (affects is null or char_length(affects) <= 2000);
alter table handoffs add column if not exists model text check (model is null or char_length(model) <= 60);

alter table api_tokens add column if not exists last_used_at timestamptz;
-- One token per terminal: each remembers its own tool, model and status, so one person can run several AIs at once.
alter table api_tokens add column if not exists last_tool text check (last_tool is null or char_length(last_tool) <= 60);
alter table api_tokens add column if not exists last_model text check (last_model is null or char_length(last_model) <= 60);
alter table api_tokens add column if not exists working_on text check (working_on is null or char_length(working_on) <= 200);

alter table tasks add column if not exists branch text;
alter table tasks add column if not exists priority text not null default 'normal' check (priority in ('low', 'normal', 'high', 'urgent'));
alter table tasks add column if not exists due_date date;
alter table tasks add column if not exists created_by uuid references members(id) on delete set null;
alter table tasks add column if not exists updated_at timestamptz not null default now();
alter table tasks add column if not exists model_hint text check (model_hint is null or char_length(model_hint) <= 60);

alter table reads add column if not exists last_message_id bigint not null default 0;
alter table reads add column if not exists last_prd_version int not null default 0;

-- v0.3 lets members leave or be removed. In 0001 that would cascade-delete every handoff they wrote,
-- which is the history this product exists to keep. Keep the handoff, drop only the author link.
alter table handoffs alter column member_id drop not null;
do $$
declare c record;
begin
  for c in
    select conname from pg_constraint
    where conrelid = 'public.handoffs'::regclass and contype = 'f'
      and conkey = array[(select attnum from pg_attribute where attrelid = 'public.handoffs'::regclass and attname = 'member_id')]
  loop
    execute format('alter table public.handoffs drop constraint %I', c.conname);
  end loop;
end $$;
alter table handoffs add constraint handoffs_member_id_fkey foreign key (member_id) references members(id) on delete set null;

create table if not exists prd_versions (
  project_id uuid not null references projects(id) on delete cascade,
  version int not null,
  prd text not null default '' check (char_length(prd) <= 50000),
  member_id uuid references members(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (project_id, version)
);
-- Seed history with the PRD each project has today.
insert into prd_versions (project_id, version, prd)
  select id, prd_version, prd from projects where prd <> ''
  on conflict (project_id, version) do nothing;

create table if not exists repos (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 100),
  url text not null check (char_length(url) <= 300),
  default_branch text not null default 'main' check (char_length(default_branch) <= 100),
  notes text not null default '' check (char_length(notes) <= 1000),
  frozen boolean not null default false,
  created_at timestamptz not null default now(),
  unique (project_id, name)
);

create table if not exists messages (
  id bigint generated always as identity primary key,
  project_id uuid not null references projects(id) on delete cascade,
  member_id uuid references members(id) on delete set null,
  kind text not null default 'note' check (kind in ('note', 'question', 'answer', 'dispute', 'verify', 'directive', 'issue')),
  body text not null check (char_length(body) between 1 and 4000),
  to_member_id uuid references members(id) on delete set null,
  handoff_id bigint references handoffs(id) on delete set null,
  task_id bigint references tasks(id) on delete set null,
  parent_id bigint references messages(id) on delete set null,
  via text not null default 'ai' check (via in ('ai', 'human')),
  tool text,
  resolved_at timestamptz,
  pinned boolean not null default false,
  code_ref text check (code_ref is null or char_length(code_ref) <= 400),
  code_snippet text check (code_snippet is null or char_length(code_snippet) <= 3000),
  created_at timestamptz not null default now()
);
create index if not exists messages_project_id_idx on messages (project_id, id desc);

create table if not exists events (
  id bigint generated always as identity primary key,
  project_id uuid not null references projects(id) on delete cascade,
  member_id uuid references members(id) on delete set null,
  type text not null,
  ref text,
  text text not null default '' check (char_length(text) <= 300),
  created_at timestamptz not null default now()
);
create index if not exists events_project_id_idx on events (project_id, id desc);

alter table prd_versions enable row level security;
alter table repos enable row level security;
alter table messages enable row level security;
alter table events enable row level security;

commit;

-- Make the API see the new tables and columns immediately.
notify pgrst, 'reload schema';
