import { DatabaseSync } from "node:sqlite";
import { randomBytes } from "node:crypto";

export const db = new DatabaseSync(process.env.DB_PATH ?? "handoff.db");
db.exec(`
CREATE TABLE IF NOT EXISTS projects (id INTEGER PRIMARY KEY, name TEXT NOT NULL, prd TEXT NOT NULL DEFAULT '', prd_version INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS members (id INTEGER PRIMARY KEY, project_id INTEGER NOT NULL, name TEXT NOT NULL, token TEXT NOT NULL UNIQUE, role TEXT NOT NULL DEFAULT 'member');
CREATE TABLE IF NOT EXISTS tasks (id INTEGER PRIMARY KEY, project_id INTEGER NOT NULL, title TEXT NOT NULL, details TEXT NOT NULL DEFAULT '', repo TEXT, assignee_id INTEGER, status TEXT NOT NULL DEFAULT 'todo', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS handoffs (id INTEGER PRIMARY KEY, project_id INTEGER NOT NULL, member_id INTEGER NOT NULL, tool TEXT, repo TEXT, summary TEXT NOT NULL, decisions TEXT, rejected TEXT, in_progress TEXT, next_steps TEXT, gotchas TEXT, refs TEXT, redactions INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS reads (member_id INTEGER PRIMARY KEY, last_handoff_id INTEGER NOT NULL DEFAULT 0);
`);

export type Member = { id: number; project_id: number; name: string; token: string; role: string };
export type Handoff = {
  id: number; project_id: number; member_id: number; member_name?: string; tool: string | null; repo: string | null;
  summary: string; decisions: string | null; rejected: string | null; in_progress: string | null;
  next_steps: string | null; gotchas: string | null; refs: string | null; redactions: number; created_at: string;
};

export const newToken = () => randomBytes(18).toString("base64url");

export function memberByToken(token: string | undefined | null): Member | undefined {
  if (!token) return undefined;
  return db.prepare("SELECT * FROM members WHERE token = ?").get(token) as Member | undefined;
}

export function project(id: number) {
  return db.prepare("SELECT * FROM projects WHERE id = ?").get(id) as { id: number; name: string; prd: string; prd_version: number };
}

export function recentHandoffs(projectId: number, opts: { sinceId?: number; limit?: number } = {}): Handoff[] {
  return db.prepare(
    `SELECT h.*, m.name AS member_name FROM handoffs h JOIN members m ON m.id = h.member_id
     WHERE h.project_id = ? AND h.id > ? ORDER BY h.id DESC LIMIT ?`
  ).all(projectId, opts.sinceId ?? 0, opts.limit ?? 10) as Handoff[];
}

export function tasksFor(projectId: number, assigneeId?: number) {
  const sql = assigneeId
    ? "SELECT t.*, m.name AS assignee FROM tasks t LEFT JOIN members m ON m.id=t.assignee_id WHERE t.project_id=? AND t.assignee_id=? ORDER BY t.id"
    : "SELECT t.*, m.name AS assignee FROM tasks t LEFT JOIN members m ON m.id=t.assignee_id WHERE t.project_id=? ORDER BY t.id";
  return (assigneeId ? db.prepare(sql).all(projectId, assigneeId) : db.prepare(sql).all(projectId)) as any[];
}
