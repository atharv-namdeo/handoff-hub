import { createClient } from "@supabase/supabase-js";
import { createHash, randomBytes } from "node:crypto";
import { AsyncLocalStorage } from "node:async_hooks";

/** Which terminal (API token) the current request came in with, so the activity log can record it. */
export const reqCtx = new AsyncLocalStorage<{ tokenId?: string }>();

const url = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) throw new Error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (see .env.example)");

// Server-side only. The service-role key bypasses RLS, so every query here must scope by project/member itself.
export const sb = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

export type Member = {
  id: string; project_id: string; user_id: string; display_name: string; role: "leader" | "member";
  github_login?: string | null; last_seen_at?: string | null; last_tool?: string | null; working_on?: string | null;
  working_files?: string | null; working_repo?: string | null; working_since?: string | null;
  paused?: boolean; last_model?: string | null;
  /** Set only when the caller authenticated with an API token: which terminal this is. */
  token_id?: string; token_label?: string | null;
  /** "read": a read-only token (migration 0007). Absent or "full": may write. */
  token_scope?: "full" | "read";
};
export type Handoff = {
  id: number; project_id: string; member_id: string | null; member_name?: string; tool: string | null; repo: string | null;
  summary: string; decisions: string | null; rejected: string | null; in_progress: string | null;
  next_steps: string | null; gotchas: string | null; refs: string | null; files?: string | null; affects?: string | null; model?: string | null;
  redactions: number; created_at: string;
  checks?: { task_id: number; goal: number; status: string; files: string[]; evidence: string }[] | null;
};
export type Task = {
  id: number; project_id: string; title: string; details: string; repo: string | null; branch: string | null;
  priority: string; due_date: string | null; status: string; assignee_id: string | null; assignee?: string | null;
  created_by: string | null; model_hint?: string | null; updated_at: string; created_at: string;
  blocked_by?: number[];
  /** "Done when" goals, and each goal's latest check from a handoff. */
  criteria?: string[];
  goals?: { text: string; status: string; files: string[]; evidence: string; handoff_id: number | null; at: string | null; backed: boolean }[];
  /** Unfinished tasks this one depends on. */
  waiting_on?: { id: number; status: string; title: string }[];
  links?: { kind: string; url: string; title: string; state: string | null }[];
};
export type Project = { id: string; name: string; prd: string; prd_version: number; owner_id: string; webhook_url: string | null;
  rules: string; model_policy: string; frozen: boolean; freeze_note: string | null;
  share_key?: string | null; github_hook_key?: string | null; github_hook_secret?: string | null; rev?: number;
};
export type Reads = { last_handoff_id: number; last_message_id: number; last_prd_version: number };

export const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");
export const newRawToken = () => "hh_" + randomBytes(24).toString("base64url");

// Keeps the Postgres / PostgREST error code so app.onError can tell "migration not run" from a real failure.
export class DbError extends Error {
  code?: string;
  constructor(e: { message: string; code?: string }) { super(e.message); this.code = e.code; }
}
// undefined_table, undefined_column, and PostgREST's schema-cache misses for a column / a table.
const MIGRATION_CODES = new Set(["42P01", "42703", "PGRST204", "PGRST205"]);
export const isMissingMigration = (e: unknown) => MIGRATION_CODES.has((e as { code?: string } | null)?.code ?? "");

function check<T>(r: { data: T | null; error: { message: string; code?: string } | null }): T {
  if (r.error) throw new DbError(r.error);
  return r.data as T;
}

// For `select(..., { count: "exact", head: true })`. A failed count must not read as 0 and wave a size cap through.
export async function countOf(q: PromiseLike<{ count: number | null; error: { message: string; code?: string } | null }>): Promise<number> {
  const r = await q;
  if (r.error) throw new DbError(r.error);
  return r.count ?? 0;
}

const PRESENCE_MS = 60_000;

// Token auth. Also records presence, at most once a minute per token / member.
export async function memberByToken(raw: string | undefined | null): Promise<Member | null> {
  if (!raw || raw.length > 200) return null;
  const lookup = (cols: string) => sb.from("api_tokens").select(cols).eq("token_hash", hashToken(raw)).is("revoked_at", null).maybeSingle();
  let { data, error } = await lookup("id, label, scope, last_used_at, expires_at, member:members(*)");
  // Before migration 0007 there is no scope column: keep every token working, with full access.
  if (error && (error as { code?: string }).code === "42703") ({ data, error } = await lookup("id, label, last_used_at, expires_at, member:members(*)"));
  if (error) {
    if (isMissingMigration(error)) throw new DbError(error);
    return null;
  }
  const row = data as any;
  const m = (row?.member as Member) ?? null;
  if (!m) return null;
  const now = Date.now();
  if (row.expires_at && Date.parse(row.expires_at) <= now) return null;
  const st = reqCtx.getStore(); // opened per request in app.ts
  if (st) st.tokenId = row.id;
  const stale = (t?: string | null) => !t || now - Date.parse(t) > PRESENCE_MS;
  const iso = new Date(now).toISOString();
  try { // awaited (serverless kills un-awaited work) but never fatal
    await Promise.all([
      stale(row.last_used_at) ? sb.from("api_tokens").update({ last_used_at: iso }).eq("id", row.id) : null,
      stale(m.last_seen_at) ? sb.from("members").update({ last_seen_at: iso }).eq("id", m.id) : null,
    ]);
  } catch { /* presence is best-effort */ }
  return { ...m, token_id: row.id, token_label: row.label ?? null, token_scope: row.scope === "read" ? "read" : "full" };
}

export async function memberFor(userId: string, projectId: string): Promise<Member | null> {
  const { data, error } = await sb.from("members").select("*").eq("user_id", userId).eq("project_id", projectId).maybeSingle();
  if (error && isMissingMigration(error)) throw new DbError(error);
  return (data as Member) ?? null;
}

export async function getProject(id: string): Promise<Project> {
  return check(await sb.from("projects").select("*").eq("id", id).single()) as Project;
}

export async function listMembers(projectId: string): Promise<Member[]> {
  return check(await sb.from("members")
    .select("id, project_id, user_id, display_name, role, github_login, last_seen_at, last_tool, working_on, working_files, working_repo, working_since, paused, last_model")
    .eq("project_id", projectId).order("created_at")) as Member[];
}

export async function getReads(memberId: string): Promise<Reads> {
  const d = check(await sb.from("reads").select("last_handoff_id, last_message_id, last_prd_version").eq("member_id", memberId).maybeSingle()) as Reads | null;
  return { last_handoff_id: d?.last_handoff_id ?? 0, last_message_id: d?.last_message_id ?? 0, last_prd_version: d?.last_prd_version ?? 0 };
}

// Markers only ever move forward. Columns not named in `next` are left as they are.
export async function advanceReads(memberId: string, cur: Reads, next: Partial<Reads>) {
  const patch: Partial<Reads> = {};
  for (const k of Object.keys(next) as (keyof Reads)[]) if ((next[k] ?? 0) > cur[k]) patch[k] = next[k];
  if (Object.keys(patch).length) check(await sb.from("reads").upsert({ member_id: memberId, ...patch }));
}

export { check };
