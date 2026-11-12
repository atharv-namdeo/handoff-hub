-- Handoff Hub v0.3.1. Run once in Supabase on top of 0002: SQL Editor -> New query -> paste -> Run. Safe to re-run.
-- One person can run several AIs at once (one API token per terminal). Each terminal now keeps its own
-- "editing these files" claim, so a second terminal no longer overwrites the first one's claim.
alter table api_tokens add column if not exists working_files text check (working_files is null or char_length(working_files) <= 4000);
alter table api_tokens add column if not exists working_repo text check (working_repo is null or char_length(working_repo) <= 200);
alter table api_tokens add column if not exists working_since timestamptz;

notify pgrst, 'reload schema';
