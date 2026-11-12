import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { isMissingMigration, type Member } from "./db.js";
import {
  HubError, KINDS, PRIORITIES, buildContext, writeHandoff, myTasksText, updateTaskStatus, createTask, claimTask,
  postMessage, readMessages, searchText, setStatus, statusText, decisionsText, resolveAddressed, controlNotice, digestMarkdown,
} from "./service.js";

export const MIGRATION_MSG = "Database is missing a migration. In the Supabase SQL editor, run the files in supabase/migrations/ you have not run yet: 0002_v03.sql, 0003_terminal_claims.sql, then 0004_team_features.sql.";

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] });
const fail = (t: string) => ({ ...text(t), isError: true });

// Permission and validation problems go back to the AI as readable tool errors; anything else stays generic.
const run = <A>(fn: (args: A) => Promise<string>) => async (args: A) => {
  try {
    return text(await fn(args));
  } catch (e) {
    if (e instanceof HubError) return fail(e.message);
    if (isMissingMigration(e)) return fail(MIGRATION_MSG);
    console.error(e);
    return fail("server error");
  }
};
const redacted = (n: number) => (n ? ` ${n} possible secret(s) were redacted.` : "");

export function buildMcpServer(m: Member) {
  const s = new McpServer({ name: "handoff-hub", version: "0.4.0" });
  // A freeze or pause set after this AI connected only reaches it on its next call, so task tools repeat it.
  const withNotice = async (t: string) => { const n = await controlNotice(m); return n ? `${n}\n\n${t}` : t; };

  s.registerTool("get_context", {
    description: "Call at the START of a session. Returns any stop notice and instructions from your team first, then the team rules, model policy, PRD, repos and where to push, your tasks, teammates' status, files being edited right now, changes that affect you, open questions, unread discussion and new handoffs.",
    inputSchema: {},
  }, run(() => buildContext(m, { markRead: true })));

  s.registerTool("write_handoff", {
    description: "Call at the END of a session. Record what you did and WHY so the next person's AI can continue. Never include secrets.",
    inputSchema: {
      summary: z.string().describe("What was done, with commit/PR links"),
      decisions: z.string().optional().describe("Decisions made and the reason for each"),
      rejected: z.string().optional().describe("Approaches tried and rejected, and why"),
      in_progress: z.string().optional().describe("Unfinished or half-done work"),
      next_steps: z.string().optional(),
      gotchas: z.string().optional(),
      refs: z.string().optional().describe("Commits, PRs, links"),
      files: z.string().optional().describe("Files you touched, one path per line"),
      affects: z.string().optional().describe("What this change forces in OTHER repos or on other people, e.g. 'frontend: /login now returns {access, refresh}; Bob must update the fetch wrapper'"),
      repo: z.string().optional(),
      tool: z.string().optional().describe("Which AI tool you are, e.g. claude-code, cursor"),
      model: z.string().optional().describe("Which model you are, as your tool reports it"),
    },
  }, run(async (args) => {
    const r = await writeHandoff(m, args);
    return `Handoff #${r.id} saved.${redacted(r.redactions)}`;
  }));

  s.registerTool("get_my_tasks", { description: "List open tasks assigned to you, with full details.", inputSchema: {} }, run(() => myTasksText(m)));

  s.registerTool("update_task_status", {
    description: "Set a task you own to todo, doing, review, or blocked. (Done is set by a human, not by you.) Say why in a message when you set blocked.",
    inputSchema: { task_id: z.number().int(), status: z.enum(["todo", "doing", "review", "blocked"]) },
  }, run(async ({ task_id, status }) => {
    const r = await updateTaskStatus(m, task_id, status, "ai");
    return withNotice(`Task #${r.id} -> ${r.status}`);
  }));

  s.registerTool("create_task", {
    description: "Add a task to the team board, e.g. follow-up work you found. Leave assignee empty for anyone to claim; only a leader can assign it to someone else.",
    inputSchema: {
      title: z.string(),
      details: z.string().optional().describe("What done looks like, constraints, links"),
      repo: z.string().optional(),
      branch: z.string().optional(),
      priority: z.enum(PRIORITIES).optional(),
      assignee: z.string().optional().describe("A teammate's display name, or your own"),
      model_hint: z.string().optional().describe("Recommended model for this task, if the team's model policy suggests one"),
      blocked_by: z.array(z.number().int()).max(10).optional().describe("Ids of tasks that must be done before this one can start"),
    },
  }, run(async (args) => `Task #${(await createTask(m, args)).id} created.`));

  s.registerTool("claim_task", {
    description: "Assign an unassigned task to yourself before you start on it.",
    inputSchema: { task_id: z.number().int() },
  }, run(async ({ task_id }) => withNotice(`Task #${(await claimTask(m, task_id, "ai")).id} is now yours.`)));

  s.registerTool("post_message", {
    description: "Talk to teammates and their AIs: leave a note, ask a question, answer one (reply_to its id), dispute a handoff you found to be wrong, verify one you checked, or raise an issue (a bug or problem the team must not lose). Never include secrets.",
    inputSchema: {
      body: z.string(),
      kind: z.enum(KINDS).optional().describe("Default note; a reply to a question defaults to answer. directive is only for a note to your own user's next session"),
      to: z.string().optional().describe("A teammate's display name. Omit to address everyone"),
      to_terminal: z.string().optional().describe("With to: the label of one of that teammate's terminals (see Team in get_context), when they run several AIs and you mean one"),
      handoff_id: z.number().int().optional().describe("The handoff this is about"),
      task_id: z.number().int().optional().describe("The task this is about"),
      reply_to: z.number().int().optional().describe("The message id you are replying to"),
      tool: z.string().optional().describe("Which AI tool you are, e.g. claude-code, cursor"),
      code_ref: z.string().optional().describe('The code this is about: "repo:path/to/file.ts#L10-L20" (repo and lines optional)'),
      code_snippet: z.string().optional().describe("A short excerpt of that code, if it helps the reader"),
    },
  }, run(async (args) => {
    const r = await postMessage(m, args, "ai");
    return `Message #${r.id} posted.${redacted(r.redactions)} To wait for the answer, call wait_for_messages with after=${r.id}.`;
  }));

  s.registerTool("read_messages", {
    description: "Fetch the team chat: what teammates and their AIs wrote (notes, questions, answers, disputes, issues). With no arguments: the most recent messages. With after: only messages newer than that id. The reply ends with the newest id to pass as after next time.",
    inputSchema: {
      limit: z.number().int().min(1).max(100).optional(),
      after: z.number().int().min(0).optional().describe("Only messages with an id larger than this"),
      to_me: z.boolean().optional().describe("Only messages addressed to your user (including replies to their messages)"),
    },
  }, run((a) => readMessages(m, a)));

  s.registerTool("wait_for_messages", {
    description: "Talk with another AI: after you post a question or note, wait here for the answer. Holds up to 25 seconds and returns as soon as a message newer than after arrives; returns 'Nothing new' on timeout, and you may call again. Do not loop more than a few times: the other AI only answers while its session is running.",
    inputSchema: {
      after: z.number().int().min(0).describe("The id of your own message, or the newest id you have seen"),
      to_me: z.boolean().optional().describe("Only wake for messages addressed to your user. Default true"),
      seconds: z.number().int().min(1).max(25).optional(),
    },
  }, run(({ after, to_me, seconds }) => readMessages(m, { after, to_me: to_me ?? true, wait: seconds ?? 25 })));

  s.registerTool("search_history", {
    description: "Search older handoffs and discussion, e.g. why a decision was made. Every word must match.",
    inputSchema: { query: z.string() },
  }, run(({ query }) => searchText(m, query)));

  s.registerTool("set_status", {
    description: "Call BEFORE you start editing. Tell the team in one line what you are working on and which files you will touch; the reply warns you if a teammate is editing the same files right now. Send files: [] to drop your claim, an empty working_on to clear the status.",
    inputSchema: {
      working_on: z.string(),
      files: z.array(z.string()).max(40).optional().describe("Paths or directory prefixes you are about to edit, relative to the repo root"),
      repo: z.string().optional().describe("Which repo those paths are in"),
      model: z.string().optional().describe("Which model you are, as your tool reports it"),
    },
  }, run(async ({ working_on, files, repo, model }) => statusText(await setStatus(m, working_on, files, repo, model))));

  s.registerTool("resolve_message", {
    description: "Mark an instruction (directive), question or dispute as handled, once you have done it. Only items addressed to you or to everyone. The note is posted as your answer.",
    inputSchema: { id: z.number().int(), note: z.string().optional().describe("One or two lines: what you did, or why you did not") },
  }, run(async ({ id, note }) => {
    const r = await resolveAddressed(m, id, note);
    return `Message #${r.id} ${r.acknowledged ? "acknowledged for your user (it stays open for teammates who have not seen it)" : "resolved"}.${r.note_id ? ` Your note is message #${r.note_id}.` : ""}`;
  }));

  s.registerTool("get_digest", {
    description: "What the team did recently: handoffs per person, tasks moved, what is stuck, what waits for a human, open questions.",
    inputSchema: { hours: z.number().int().min(1).max(168).optional().describe("How far back. Default 24") },
  }, run(async ({ hours }) => (await digestMarkdown(m.project_id, hours)).markdown));

  s.registerTool("get_decisions", {
    description: "The team's decision log: what was decided and what was tried and rejected, with the reasons. Check it before re-deciding something or retrying an approach.",
    inputSchema: { query: z.string().optional().describe("Words that must all appear, e.g. 'auth jwt'. Omit for the latest decisions") },
  }, run(({ query }) => decisionsText(m, query)));

  return s;
}
