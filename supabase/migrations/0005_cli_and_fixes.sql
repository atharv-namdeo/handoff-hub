-- Handoff Hub v0.5. Run once in Supabase on top of 0004: SQL Editor -> New query -> paste -> Run. Safe to re-run.
-- New tables get RLS with no policies, like 0001: only the API (service-role key) can touch them.

-- Terminal sign-in for people: a personal key per terminal, made through a device login approved in the browser.
create table if not exists user_keys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  key_hash text not null unique,
  prefix text not null,
  label text not null default 'terminal' check (char_length(label) <= 60),
  created_at timestamptz not null default now(),
  last_used_at timestamptz,
  revoked_at timestamptz
);
create index if not exists user_keys_user_idx on user_keys (user_id);
alter table user_keys enable row level security;

create table if not exists device_logins (
  code_hash text primary key,
  user_code text not null unique,
  label text not null default 'terminal' check (char_length(label) <= 60),
  user_id uuid references auth.users(id) on delete cascade,
  key_raw text,
  denied boolean not null default false,
  expires_at timestamptz not null default now() + interval '10 minutes',
  created_at timestamptz not null default now()
);
alter table device_logins enable row level security;

-- A reply to a message from one terminal goes back to that terminal.
alter table messages add column if not exists from_token_id uuid references api_tokens(id) on delete set null;
-- Each terminal remembers the newest chat message it has been shown.
alter table api_tokens add column if not exists seen_message_id bigint not null default 0;
-- Acknowledging an instruction for everyone keeps its note here instead of adding a chat message; an AI can decline.
alter table message_acks add column if not exists note text check (note is null or char_length(note) <= 1000);
alter table message_acks add column if not exists declined boolean not null default false;
-- GitHub webhook secret (GitHub signs every delivery with it).
alter table projects add column if not exists github_hook_secret text;

notify pgrst, 'reload schema';
