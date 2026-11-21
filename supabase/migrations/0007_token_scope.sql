-- Handoff Hub v0.12. Run once in Supabase on top of 0006: SQL Editor -> New query -> paste -> Run. Safe to re-run.
-- A token can be read-only: it reads the team context but cannot write handoffs, messages, tasks or anything else.
-- Existing tokens keep full access. The server keeps working before this runs (every token then counts as full access).
alter table api_tokens add column if not exists scope text not null default 'full';
do $$ begin
  alter table api_tokens add constraint api_tokens_scope_check check (scope in ('full', 'read'));
exception when duplicate_object then null; end $$;
