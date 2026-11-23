-- Handoff Hub v0.17. Run once in Supabase on top of 0010: SQL Editor -> New query -> paste -> Run. Safe to re-run.
-- Requests with a deadline and a clear outcome, links on messages, and file attachments.
-- The server keeps working before this runs (deadlines, links and files are then refused with a clear message).
alter table messages add column if not exists due_at timestamptz;
alter table messages add column if not exists outcome text;
do $$ begin
  alter table messages add constraint messages_outcome_check check (outcome in ('answered', 'declined', 'expired'));
exception when duplicate_object then null; end $$;
alter table messages add column if not exists links jsonb not null default '[]'::jsonb;

-- Files on messages: small (2 MB), stored as base64 text, served only as downloads or images, never as web pages.
create table if not exists attachments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  member_id uuid references members(id) on delete set null,
  message_id bigint references messages(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  mime text not null,
  size int not null check (size between 0 and 2097152),
  data text not null,
  redactions int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists attachments_project_idx on attachments (project_id, created_at desc);
create index if not exists attachments_message_idx on attachments (message_id);
alter table attachments enable row level security;
