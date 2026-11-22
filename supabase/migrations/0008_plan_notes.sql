-- Handoff Hub v0.13. Run once in Supabase on top of 0007: SQL Editor -> New query -> paste -> Run. Safe to re-run.
-- The plan is a living document: every version carries a one-line note on what changed and why.
-- The server keeps working before this runs (versions are then saved without notes).
alter table prd_versions add column if not exists note text not null default '';
