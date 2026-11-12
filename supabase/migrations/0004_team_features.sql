-- Handoff Hub v0.4. Run once in Supabase on top of 0003: SQL Editor -> New query -> paste -> Run. Safe to re-run.
-- New tables get RLS with no policies, like 0001: only the API (service-role key) can touch them.

-- Message one terminal ("maya's Cursor"), not all of that person's AIs.
alter table messages add column if not exists to_token_id uuid references api_tokens(id) on delete set null;

-- Who has acknowledged an instruction that was sent to everyone.
create table if not exists message_acks (
  message_id bigint not null references messages(id) on delete cascade,
  member_id uuid not null references members(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (message_id, member_id)
);
alter table message_acks enable row level security;

-- Task dependencies: ids of tasks that must be done first.
alter table tasks add column if not exists blocked_by bigint[] not null default '{}';

-- Pull requests and commits that GitHub reported for a task (matched by "HH-<task id>").
create table if not exists task_links (
  id bigint generated always as identity primary key,
  project_id uuid not null references projects(id) on delete cascade,
  task_id bigint not null references tasks(id) on delete cascade,
  kind text not null check (kind in ('pr', 'commit')),
  url text not null check (char_length(url) <= 500),
  title text not null default '' check (char_length(title) <= 300),
  state text,
  created_at timestamptz not null default now(),
  unique (task_id, url)
);
create index if not exists task_links_project_idx on task_links (project_id);
alter table task_links enable row level security;

-- Read-only share link, GitHub webhook key, and a change counter the dashboard watches for live updates.
alter table projects add column if not exists share_key text unique;
alter table projects add column if not exists github_hook_key text unique;
alter table projects add column if not exists rev bigint not null default 0;

-- Terminal links can expire, and each logged action remembers which terminal did it.
alter table api_tokens add column if not exists expires_at timestamptz;
alter table events add column if not exists token_id uuid references api_tokens(id) on delete set null;

-- Live updates: every change to a project's data bumps projects.rev.
create or replace function hh_bump() returns trigger language plpgsql as $$
declare pid uuid;
begin
  if tg_table_name = 'api_tokens' then
    select project_id into pid from members where id = (case when tg_op = 'DELETE' then old.member_id else new.member_id end);
  elsif tg_table_name = 'message_acks' then
    select project_id into pid from messages where id = (case when tg_op = 'DELETE' then old.message_id else new.message_id end);
  elsif tg_op = 'DELETE' then
    pid := old.project_id;
  else
    pid := new.project_id;
  end if;
  if pid is not null then update projects set rev = rev + 1 where id = pid; end if;
  return null;
end $$;

create or replace function hh_bump_self() returns trigger language plpgsql as $$
begin
  if new.rev = old.rev and (new.name, new.prd, new.rules, new.model_policy, new.frozen, new.freeze_note, new.share_key)
     is distinct from (old.name, old.prd, old.rules, old.model_policy, old.frozen, old.freeze_note, old.share_key) then
    new.rev := old.rev + 1;
  end if;
  return new;
end $$;

drop trigger if exists hh_bump_messages on messages;
create trigger hh_bump_messages after insert or update or delete on messages for each row execute function hh_bump();
drop trigger if exists hh_bump_tasks on tasks;
create trigger hh_bump_tasks after insert or update or delete on tasks for each row execute function hh_bump();
drop trigger if exists hh_bump_handoffs on handoffs;
create trigger hh_bump_handoffs after insert or update or delete on handoffs for each row execute function hh_bump();
drop trigger if exists hh_bump_repos on repos;
create trigger hh_bump_repos after insert or update or delete on repos for each row execute function hh_bump();
drop trigger if exists hh_bump_task_links on task_links;
create trigger hh_bump_task_links after insert or update or delete on task_links for each row execute function hh_bump();
drop trigger if exists hh_bump_acks on message_acks;
create trigger hh_bump_acks after insert or delete on message_acks for each row execute function hh_bump();
-- Presence (last_seen_at, last_used_at) is written every minute and is left out on purpose.
drop trigger if exists hh_bump_members on members;
create trigger hh_bump_members after insert or delete or update of display_name, role, paused, working_on, working_files, working_repo on members
  for each row execute function hh_bump();
drop trigger if exists hh_bump_tokens on api_tokens;
create trigger hh_bump_tokens after insert or delete or update of revoked_at, working_on, working_files, working_repo on api_tokens
  for each row execute function hh_bump();
drop trigger if exists hh_bump_projects on projects;
create trigger hh_bump_projects before update on projects for each row execute function hh_bump_self();

notify pgrst, 'reload schema';
