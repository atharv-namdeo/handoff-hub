-- Handoff Hub v0.10. Run once in Supabase on top of 0005: SQL Editor -> New query -> paste -> Run. Safe to re-run.
-- New tables get RLS with no policies, like 0001: only the API (service-role key) can touch them.

-- The project overview: what it is, the tech stack, how it fits together, how to run it, conventions, glossary.
-- One JSON document, edited from the dashboard and by the team's AIs, and read by every AI at the start of a session.
alter table projects add column if not exists overview jsonb not null default '{}'::jsonb;

-- Status updates: a short "where we are" post with a health flag (on track / at risk / off track).
create table if not exists project_updates (
  id bigint generated always as identity primary key,
  project_id uuid not null references projects(id) on delete cascade,
  member_id uuid references members(id) on delete set null,
  status text not null default 'on_track' check (status in ('on_track', 'at_risk', 'off_track', 'done')),
  title text not null check (char_length(title) between 1 and 160),
  body text not null default '' check (char_length(body) <= 6000),
  created_at timestamptz not null default now()
);
create index if not exists project_updates_project_idx on project_updates (project_id, id desc);
alter table project_updates enable row level security;

-- Live updates: a new status update, or an overview edit, bumps projects.rev like every other change.
drop trigger if exists hh_bump_updates on project_updates;
create trigger hh_bump_updates after insert or update or delete on project_updates for each row execute function hh_bump();

create or replace function hh_bump_self() returns trigger language plpgsql as $$
begin
  if new.rev = old.rev and (new.name, new.prd, new.rules, new.model_policy, new.frozen, new.freeze_note, new.share_key, new.overview)
     is distinct from (old.name, old.prd, old.rules, old.model_policy, old.frozen, old.freeze_note, old.share_key, old.overview) then
    new.rev := old.rev + 1;
  end if;
  return new;
end $$;
