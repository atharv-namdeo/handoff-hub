import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { sb, tasksFor, type Member } from "./db.js";
import { buildContext, writeHandoff } from "./service.js";

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] });

export function buildMcpServer(m: Member) {
  const s = new McpServer({ name: "handoff-hub", version: "0.2.0" });

  s.registerTool("get_context", {
    description: "Call at the START of a session. Returns the PRD, your tasks, and handoffs from teammates since you last checked.",
    inputSchema: {},
  }, async () => text(await buildContext(m, { markRead: true })));

  s.registerTool("write_handoff", {
    description: "Call at the END of a session. Record what you did and WHY so the next person's AI can continue. Never include secrets.",
    inputSchema: {
      summary: z.string().describe("What was done, with commit/PR links"),
      decisions: z.string().optional().describe("Decisions made and the reason for each"),
      rejected: z.string().optional().describe("Approaches tried and rejected, and why"),
      in_progress: z.string().optional().describe("Unfinished or half-done work"),
      next_steps: z.string().optional(),
      gotchas: z.string().optional(),
      refs: z.string().optional().describe("Commits, PRs, files"),
      repo: z.string().optional(),
      tool: z.string().optional().describe("Which AI tool you are, e.g. claude-code, cursor"),
    },
  }, async (args) => {
    const r = await writeHandoff(m, args);
    return text(`Handoff #${r.id} saved.${r.redactions ? ` ${r.redactions} possible secret(s) were redacted.` : ""}`);
  });

  s.registerTool("get_my_tasks", { description: "List tasks assigned to you.", inputSchema: {} }, async () => {
    const t = await tasksFor(m.project_id, m.id);
    return text(t.length ? t.map((x) => `#${x.id} [${x.status}] ${x.title}${x.repo ? ` (${x.repo})` : ""}\n${x.details}`).join("\n\n") : "No tasks assigned.");
  });

  s.registerTool("update_task_status", {
    description: "Set a task you own to todo, doing, review, or blocked. (Done is set by a human or a merged PR, not by you.)",
    inputSchema: { task_id: z.number(), status: z.enum(["todo", "doing", "review", "blocked"]) },
  }, async ({ task_id, status }) => {
    const { data } = await sb.from("tasks").update({ status }).eq("id", task_id).eq("project_id", m.project_id).eq("assignee_id", m.id).select("id");
    return text(data?.length ? `Task #${task_id} -> ${status}` : "Not found or not assigned to you.");
  });

  return s;
}
