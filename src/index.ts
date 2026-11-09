import { Hono } from "hono";
import { serve } from "@hono/node-server";
import { RESPONSE_ALREADY_SENT } from "@hono/node-server/utils/response";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { memberByToken, recentHandoffs, tasksFor, project } from "./db.js";
import { buildMcpServer } from "./mcp.js";
import { buildContext, writeHandoff } from "./service.js";
import { dashboardHtml } from "./dashboard.js";

const app = new Hono<{ Bindings: { incoming: any; outgoing: any } }>();
const tokenOf = (c: any) => c.req.query("token") ?? c.req.header("authorization")?.replace(/^Bearer\s+/i, "");

// MCP (stateless streamable HTTP). Auth: ?token=... or Authorization: Bearer ...
app.all("/mcp", async (c) => {
  const m = memberByToken(tokenOf(c));
  if (!m) return c.json({ error: "unauthorized" }, 401);
  const server = buildMcpServer(m);
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
  c.env.outgoing.on("close", () => { transport.close(); server.close(); });
  await server.connect(transport);
  const body = c.req.method === "POST" ? await c.req.json().catch(() => undefined) : undefined;
  await transport.handleRequest(c.env.incoming, c.env.outgoing, body);
  return RESPONSE_ALREADY_SENT;
});

// Plain-text brief for AIs with no MCP (ChatGPT/Gemini web): "read this link and do my task".
app.get("/t/:token", (c) => {
  const m = memberByToken(c.req.param("token"));
  if (!m) return c.text("invalid link", 404);
  const base = new URL(c.req.url).origin;
  return c.text(buildContext(m, { markRead: true }) +
    `\n\n(Paste-back: POST JSON {"summary": "...", "decisions": "...", ...} to ${base}/t/${m.token}/handoff, or give your human a handoff to paste.)`);
});

app.post("/t/:token/handoff", async (c) => {
  const m = memberByToken(c.req.param("token"));
  if (!m) return c.json({ error: "invalid link" }, 404);
  const b = await c.req.json().catch(() => null);
  if (!b?.summary) return c.json({ error: "summary required" }, 400);
  return c.json(writeHandoff(m, b));
});

// Dashboard: read-only timeline for now.
app.get("/api/timeline", (c) => {
  const m = memberByToken(tokenOf(c));
  if (!m) return c.json({ error: "unauthorized" }, 401);
  return c.json({
    project: project(m.project_id),
    tasks: tasksFor(m.project_id),
    handoffs: recentHandoffs(m.project_id, { limit: 50 }),
  });
});
app.get("/", (c) => c.html(dashboardHtml));

const port = Number(process.env.PORT ?? 8787);
serve({ fetch: app.fetch, port }, () => console.log(`handoff-hub on http://localhost:${port}`));
