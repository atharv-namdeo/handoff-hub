import { createClient } from "@supabase/supabase-js";
import { createHash, randomBytes } from "node:crypto";

const url = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) throw new Error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (see .env.example)");

// Server-side only. The service-role key bypasses RLS, so every query here must scope by project/member itself.
export const sb = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

export type Member = { id: string; project_id: string; user_id: string; display_name: string; role: "leader" | "member" };
export type Handoff = {
  id: number; project_id: string; member_id: string; member_name?: string; tool: string | null; repo: string | null;
  summary: string; decisions: string | null; rejected: string | null; in_progress: string | null;
  next_steps: string | null; gotchas: string | null; refs: string | null; redactions: number; created_at: string;
};
export type Task = {
  id: number; project_id: string; title: string; details: string; repo: string | null;
  assignee_id: string | null; assignee?: string | null; status: string;
};

export const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");
export const newRawToken = () => "hh_" + randomBytes(24).toString("base64url");

function check<T>(r: { data: T | null; error: { message: string } | null }): T {
  if (r.error) throw new Error(r.error.message);
  return r.data as T;
}

export async function memberByToken(raw: string | undefined | null): Promise<Member | null> {
  if (!raw) return null;
  const { data } = await sb
    .from("api_tokens")
    .select("member:members(id, project_id, user_id, display_name, role)")
    .eq("token_hash", hashToken(raw))
    .is("revoked_at", null)
    .maybeSingle();
  return ((data as any)?.member as Member) ?? null;
}

export async function memberFor(userId: string, projectId: string): Promise<Member | null> {
  const { data } = await sb.from("members").select("*").eq("user_id", userId).eq("project_id", projectId).maybeSingle();
  return (data as Member) ?? null;
}

export async function getProject(id: string) {
  return check(await sb.from("projects").select("*").eq("id", id).single()) as { id: string; name: string; prd: string; prd_version: number; owner_id: string };
}

export async function recentHandoffs(projectId: string, opts: { limit?: number } = {}): Promise<Handoff[]> {
  const rows = check(
    await sb.from("handoffs").select("*, member:members(display_name)").eq("project_id", projectId)
      .order("id", { ascending: false }).limit(opts.limit ?? 10)
  ) as any[];
  return rows.map(({ member, ...h }) => ({ ...h, member_name: member?.display_name }));
}

export async function tasksFor(projectId: string, assigneeId?: string): Promise<Task[]> {
  let q = sb.from("tasks").select("*, assignee:members(display_name)").eq("project_id", projectId).order("id");
  if (assigneeId) q = q.eq("assignee_id", assigneeId);
  const rows = check(await q) as any[];
  return rows.map(({ assignee, ...t }) => ({ ...t, assignee: assignee?.display_name ?? null }));
}

export async function lastRead(memberId: string): Promise<number> {
  const { data } = await sb.from("reads").select("last_handoff_id").eq("member_id", memberId).maybeSingle();
  return (data as any)?.last_handoff_id ?? 0;
}

export async function setLastRead(memberId: string, id: number) {
  check(await sb.from("reads").upsert({ member_id: memberId, last_handoff_id: id }));
}

export { check };
