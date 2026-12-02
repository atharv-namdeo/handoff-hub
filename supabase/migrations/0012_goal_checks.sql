-- Goals ("done when") on tasks, and per-goal checks with evidence on handoffs.
-- tasks.criteria: ["goal text", ...] (at most 12)
-- handoffs.checks: [{"task_id": 12, "goal": 1, "status": "met"|"partial"|"not_met", "files": ["src/a.ts"], "evidence": "commit 3f9a2c1, test auth.spec"}]
alter table tasks add column if not exists criteria jsonb;
alter table handoffs add column if not exists checks jsonb;
