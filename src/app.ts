import { Hono, type Context } from "hono";
import { randomBytes } from "node:crypto";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { sb, check, memberByToken, memberFor, getProject, recentHandoffs, tasksFor, hashToken, newRawToken, type Member } from "./db.js";
import { buildMcpServer } from "./mcp.js";
import { buildContext, writeHandoff } from "./service.js";
import { dashboardHtml } from "./dashboard.js";
import { setupDoc } from "./setup.js";

export const app = new Hono();

const LIMITS = { projectsPerUser: 5, membersPerProject: 20, tokensPerMember: 5, tasksPerProject: 500 };

// Best-effort limiter (per serverless instance). Real protection comes from DB size caps; swap for Upstash later.
const hits = new Map<string, number[]>();
function limited(key: string, max = 60, windowMs = 60_000) {
  const now = Date.now();
  const arr = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  arr.push(now);
  hits.set(key, arr);
  if (hits.size > 5000) hits.clear();
  return arr.length > max;
}

const bearer = (c: Context) => c.req.header("authorization")?.replace(/^Bearer\s+/i, "");
const tokenOf = (c: Context) => c.req.query("token") ?? bearer(c);

async function userOf(c: Context) {
  const jwt = bearer(c);
  if (!jwt) return null;
  const { data } = await sb.auth.getUser(jwt);
  return data.user ?? null;
}

// Public config for the browser. The anon key is public by design; RLS blocks it from every table.
app.get("/config.js", (c) =>
  c.body(`window.CFG=${JSON.stringify({ url: process.env.SUPABASE_URL, anon: process.env.SUPABASE_ANON_KEY })};`, 200, { "content-type": "text/javascript" }));
app.get("/", (c) => c.html(dashboardHtml));

// ---- MCP (stateless streamable HTTP) ----
app.all("/mcp", async (c) => {
  const raw = tokenOf(c);
  if (limited("mcp:" + (raw ?? c.req.header("x-forwarded-for") ?? "anon"), 120)) return c.json({ error: "rate limited" }, 429);
  const m = await memberByToken(raw);
  if (!m) return c.json({ error: "unauthorized" }, 401);
  const server = buildMcpServer(m);
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await server.connect(transport);
  return transport.handleRequest(c.req.raw);
});

// ---- Plain-text brief for AIs with no MCP (ChatGPT/Gemini web) ----
app.get("/t/:token", async (c) => {
  if (limited("t:" + c.req.param("token"))) return c.text("rate limited", 429);
  const m = await memberByToken(c.req.param("token"));
  if (!m) return c.text("invalid link", 404);
  const base = new URL(c.req.url).origin;
  return c.text((await buildContext(m, { markRead: true })) +
    `\n\n(To write a handoff: POST JSON {"summary": "...", "decisions": "...", ...} to ${base}/t/<your-token>/handoff. Setup help: ${base}/t/<your-token>/setup)`);
});

// One-prompt onboarding: any AI agent reads this and configures itself.
app.get("/t/:token/setup", async (c) => {
  if (limited("ts:" + c.req.param("token"), 20)) return c.text("rate limited", 429);
  const m = await memberByToken(c.req.param("token"));
  if (!m) return c.text("invalid link", 404);
  const p = await getProject(m.project_id);
  return c.text(setupDoc(new URL(c.req.url).origin, c.req.param("token"), m, p.name));
});

app.post("/t/:token/handoff", async (c) => {
  if (limited("th:" + c.req.param("token"), 30)) return c.json({ error: "rate limited" }, 429);
  const m = await memberByToken(c.req.param("token"));
  if (!m) return c.json({ error: "invalid link" }, 404);
  const raw = await c.req.text();
  let b: any = null;
  try { b = JSON.parse(raw); } catch { /* fall through: treat plain text as the summary */ }
  if (!b || typeof b !== "object") b = raw.trim() ? { summary: raw.trim() } : null;
  if (!b?.summary || typeof b.summary !== "string") return c.json({ error: "summary required (send JSON {summary,...} or plain text)" }, 400);
  return c.json(await writeHandoff(m, b));
});

// ---- Dashboard API (Supabase JWT) ----
app.use("/api/*", async (c, next) => {
  const user = await userOf(c);
  if (!user) return c.json({ error: "unauthorized" }, 401);
  if (limited("u:" + user.id, 120)) return c.json({ error: "rate limited" }, 429);
  c.set("user" as never, user as never);
  await next();
});
const U = (c: Context) => c.get("user" as never) as { id: string; user_metadata?: any };

async function requireMember(c: Context, projectId: string, leader = false): Promise<Member | Response> {
  const m = await memberFor(U(c).id, projectId);
  if (!m) return c.json({ error: "not a member" }, 403);
  if (leader && m.role !== "leader") return c.json({ error: "leader only" }, 403);
  return m;
}
const isResp = (x: unknown): x is Response => x instanceof Response;

app.get("/api/projects", async (c) => {
  const rows = check(await sb.from("members").select("role, project:projects(id, name)").eq("user_id", U(c).id)) as any[];
  return c.json(rows.map((r) => ({ ...r.project, role: r.role })));
});

app.post("/api/projects", async (c) => {
  const b = await c.req.json().catch(() => ({}));
  const name = String(b.name ?? "").trim().slice(0, 80);
  if (!name) return c.json({ error: "name required" }, 400);
  const { count } = await sb.from("projects").select("id", { count: "exact", head: true }).eq("owner_id", U(c).id);
  if ((count ?? 0) >= LIMITS.projectsPerUser) return c.json({ error: `limit: ${LIMITS.projectsPerUser} projects per user on the free plan` }, 403);
  const p = check(await sb.from("projects").insert({ name, owner_id: U(c).id }).select("id").single()) as { id: string };
  const display = String(b.display_name ?? U(c).user_metadata?.user_name ?? "me").slice(0, 60);
  check(await sb.from("members").insert({ project_id: p.id, user_id: U(c).id, display_name: display, role: "leader" }));
  return c.json({ id: p.id });
});

app.get("/api/projects/:id", async (c) => {
  const id = c.req.param("id");
  const m = await requireMember(c, id);
  if (isResp(m)) return m;
  const [project, tasks, handoffs, members] = await Promise.all([
    getProject(id), tasksFor(id), recentHandoffs(id, { limit: 50 }),
    sb.from("members").select("id, display_name, role").eq("project_id", id).then((r) => check(r)),
  ]);
  return c.json({ me: m, project, tasks, handoffs, members });
});

app.put("/api/projects/:id/prd", async (c) => {
  const id = c.req.param("id");
  const m = await requireMember(c, id, true);
  if (isResp(m)) return m;
  const b = await c.req.json().catch(() => ({}));
  const prd = String(b.prd ?? "").slice(0, 50000);
  const p = await getProject(id);
  check(await sb.from("projects").update({ prd, prd_version: p.prd_version + 1 }).eq("id", id));
  return c.json({ ok: true, prd_version: p.prd_version + 1 });
});

app.post("/api/projects/:id/tasks", async (c) => {
  const id = c.req.param("id");
  const m = await requireMember(c, id, true);
  if (isResp(m)) return m;
  const b = await c.req.json().catch(() => ({}));
  const title = String(b.title ?? "").trim().slice(0, 200);
  if (!title) return c.json({ error: "title required" }, 400);
  const { count } = await sb.from("tasks").select("id", { count: "exact", head: true }).eq("project_id", id);
  if ((count ?? 0) >= LIMITS.tasksPerProject) return c.json({ error: "task limit reached" }, 403);
  let assignee: string | null = null;
  if (b.assignee_id) {
    const { data } = await sb.from("members").select("id").eq("id", b.assignee_id).eq("project_id", id).maybeSingle();
    assignee = data?.id ?? null;
  }
  const t = check(await sb.from("tasks").insert({
    project_id: id, title, details: String(b.details ?? "").slice(0, 5000), repo: b.repo ? String(b.repo).slice(0, 200) : null, assignee_id: assignee,
  }).select("id").single()) as { id: number };
  return c.json(t);
});

app.patch("/api/projects/:id/tasks/:taskId", async (c) => {
  const id = c.req.param("id");
  const m = await requireMember(c, id);
  if (isResp(m)) return m;
  const b = await c.req.json().catch(() => ({}));
  const { data: task } = await sb.from("tasks").select("*").eq("id", Number(c.req.param("taskId"))).eq("project_id", id).maybeSingle();
  if (!task) return c.json({ error: "not found" }, 404);
  const patch: Record<string, unknown> = {};
  const isLeader = m.role === "leader";
  if (b.status !== undefined) {
    if (!["todo", "doing", "review", "blocked", "done"].includes(b.status)) return c.json({ error: "bad status" }, 400);
    if (!isLeader && task.assignee_id !== m.id) return c.json({ error: "only the assignee or leader" }, 403);
    patch.status = b.status;
  }
  if (isLeader) {
    if (b.title !== undefined) patch.title = String(b.title).slice(0, 200);
    if (b.details !== undefined) patch.details = String(b.details).slice(0, 5000);
    if (b.assignee_id !== undefined) {
      if (b.assignee_id === null) patch.assignee_id = null;
      else {
        const { data } = await sb.from("members").select("id").eq("id", b.assignee_id).eq("project_id", id).maybeSingle();
        if (!data) return c.json({ error: "assignee not in project" }, 400);
        patch.assignee_id = data.id;
      }
    }
  }
  if (!Object.keys(patch).length) return c.json({ error: "nothing to update" }, 400);
  check(await sb.from("tasks").update(patch).eq("id", task.id));
  return c.json({ ok: true });
});

// Manual handoff from the dashboard, for chat-only AIs that can't call the API themselves.
app.post("/api/projects/:id/handoffs", async (c) => {
  const m = await requireMember(c, c.req.param("id"));
  if (isResp(m)) return m;
  const b = await c.req.json().catch(() => ({}));
  const summary = String(b.summary ?? "").trim();
  if (!summary) return c.json({ error: "paste the handoff text first" }, 400);
  return c.json(await writeHandoff(m, { summary, tool: String(b.tool ?? "pasted").slice(0, 60) }));
});

app.post("/api/projects/:id/invites", async (c) => {
  const id = c.req.param("id");
  const m = await requireMember(c, id, true);
  if (isResp(m)) return m;
  const code = randomBytes(9).toString("base64url");
  check(await sb.from("invites").insert({ code, project_id: id, created_by: U(c).id }));
  return c.json({ code });
});

app.post("/api/join", async (c) => {
  const b = await c.req.json().catch(() => ({}));
  const { data: inv } = await sb.from("invites").select("*").eq("code", String(b.code ?? "")).maybeSingle();
  if (!inv || new Date(inv.expires_at) < new Date()) return c.json({ error: "invite invalid or expired" }, 400);
  const existing = await memberFor(U(c).id, inv.project_id);
  if (existing) return c.json({ id: inv.project_id });
  const { count } = await sb.from("members").select("id", { count: "exact", head: true }).eq("project_id", inv.project_id);
  if ((count ?? 0) >= LIMITS.membersPerProject) return c.json({ error: "project is full" }, 403);
  const display = String(b.display_name ?? U(c).user_metadata?.user_name ?? "member").slice(0, 60);
  check(await sb.from("members").insert({ project_id: inv.project_id, user_id: U(c).id, display_name: display, role: "member" }));
  return c.json({ id: inv.project_id });
});

app.get("/api/projects/:id/tokens", async (c) => {
  const m = await requireMember(c, c.req.param("id"));
  if (isResp(m)) return m;
  return c.json(check(await sb.from("api_tokens").select("id, prefix, label, created_at").eq("member_id", m.id).is("revoked_at", null)));
});

app.post("/api/projects/:id/tokens", async (c) => {
  const m = await requireMember(c, c.req.param("id"));
  if (isResp(m)) return m;
  const { count } = await sb.from("api_tokens").select("id", { count: "exact", head: true }).eq("member_id", m.id).is("revoked_at", null);
  if ((count ?? 0) >= LIMITS.tokensPerMember) return c.json({ error: "too many active tokens; revoke one" }, 403);
  const b = await c.req.json().catch(() => ({}));
  const raw = newRawToken();
  check(await sb.from("api_tokens").insert({ member_id: m.id, token_hash: hashToken(raw), prefix: raw.slice(0, 7), label: String(b.label ?? "default").slice(0, 40) }));
  const base = new URL(c.req.url).origin;
  return c.json({ token: raw, mcp_url: `${base}/mcp`, web_link: `${base}/t/${raw}` }); // shown once
});

app.delete("/api/projects/:id/tokens/:tokenId", async (c) => {
  const m = await requireMember(c, c.req.param("id"));
  if (isResp(m)) return m;
  check(await sb.from("api_tokens").update({ revoked_at: new Date().toISOString() }).eq("id", c.req.param("tokenId")).eq("member_id", m.id));
  return c.json({ ok: true });
});

app.onError((e, c) => {
  console.error(e);
  return c.json({ error: "server error" }, 500);
});

export default app; // Vercel auto-detects Hono at src/app.ts and needs a default export
