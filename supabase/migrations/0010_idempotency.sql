-- Handoff Hub v0.15. Run once in Supabase on top of 0009: SQL Editor -> New query -> paste -> Run. Safe to re-run.
-- Duplicate protection: an AI that retries a POST with the same Idempotency-Key gets the first result back instead of
-- creating a second handoff, message or task. Keys are kept for 24 hours. Before this runs, keys are simply ignored.
create table if not exists idempotency_keys (
  member_id uuid not null references members(id) on delete cascade,
  key text not null check (char_length(key) between 8 and 100),
  scope text not null,
  response jsonb,
  created_at timestamptz not null default now(),
  primary key (member_id, key)
);
create index if not exists idempotency_keys_created_idx on idempotency_keys (created_at);
alter table idempotency_keys enable row level security;
