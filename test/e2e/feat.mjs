import { createHmac } from "node:crypto";
// v0.4 features against the real server (BASE, default port 8798) backed by the local Supabase stand-in.
const B = process.env.BASE || "http://localhost:8798";
let pass = 0, fail = 0;
const ok = (name, cond, extra = "") => { cond ? pass++ : fail++; console.log((cond ? "ok   " : "FAIL ") + name + (cond ? "" : "  -> " + String(extra).slice(0, 500))); };
const call = async (user, method, path, body, headers = {}) => {
  const r = await fetch(B + path, { method, headers: { ...(user ? { authorization: "Bearer dev-" + user } : {}), "content-type": "application/json", ...headers }, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {}
  return { s: r.status, j, t };
};
const tok = (token, method, path, body) => call(null, method, "/t/" + token + path, body);
const mcp = async (token, name, args) => {
  const r = await fetch(B + "/mcp", { method: "POST", headers: { authorization: "Bearer " + token, "content-type": "application/json", accept: "application/json, text/event-stream" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }) });
  const t = await r.text(); const line = t.split("\n").find((l) => l.startsWith("data:")); const j = JSON.parse(line ? line.slice(5) : t);
  return j.result?.content?.[0]?.text ?? JSON.stringify(j);
};
const snapOf = async (u, P) => (await call(u, "GET", P)).j;

let r = await call("lead", "POST", "/api/projects", { name: "Feature test" }); const P = "/api/projects/" + r.j.id;
const code = (await call("lead", "POST", P + "/invites")).j.code;
for (const u of ["mia", "raj"]) await call(u, "POST", "/api/join", { code });
const L = (await call("lead", "POST", P + "/tokens", { label: "claude" })).j.token;
const M1 = (await call("mia", "POST", P + "/tokens", { label: "cursor" })).j.token;
const M2 = (await call("mia", "POST", P + "/tokens", { label: "codex" })).j.token;
const R = (await call("raj", "POST", P + "/tokens", { label: "gemini" })).j.token;
let snap = await snapOf("lead", P);
const id = Object.fromEntries(snap.members.map((m) => [m.display_name, m.id]));
const rev0 = (await call("lead", "GET", P + "/rev")).j.rev;

// 1. message one terminal
r = await tok(L, "POST", "/message", { body: "Cursor only: which test runner?", kind: "question", to: "mia [cursor]" });
ok("AI addresses one terminal with to: \"name [label]\"", r.s === 200, r.t); const q1 = r.j.id;
r = await tok(M1, "GET", "/messages?after=0&to_me=1"); ok("the addressed terminal receives it", r.t.includes("Cursor only") && r.t.includes("-> mia [cursor]"), r.t);
r = await tok(M2, "GET", "/messages?after=0&to_me=1"); ok("the person's other terminal does not", /Nothing new/.test(r.t), r.t);
r = await tok(M2, "GET", "/messages?after=0"); ok("but it is still visible in the open chat", r.t.includes("Cursor only"), r.t);
r = await tok(M2, "GET", ""); ok("other terminal's context does not list it as an open question for it", !/Open questions[^\n]*\n[^\n]*Cursor only/.test(r.t), "");
r = await tok(M1, "GET", ""); ok("addressed terminal's context lists it", r.t.includes("Cursor only"), "");
r = await mcp(L, "post_message", { body: "codex: run lint", to: "mia", to_terminal: "codex" }); ok("MCP to_terminal works", /posted/.test(r), r);
r = await tok(L, "POST", "/message", { body: "x", to: "mia [nope]" }); ok("unknown terminal label is refused with the list", r.s === 400 && /cursor/.test(r.t), r.t);
snap = await snapOf("lead", P); const mt = snap.members.find((m) => m.display_name === "mia").terminals;
r = await call("lead", "POST", P + "/messages", { body: "from dashboard to codex", to_token_id: mt.find((t) => t.label === "codex").id });
ok("dashboard addresses a terminal by id", r.s === 200, r.t);
snap = await snapOf("lead", P); ok("snapshot message carries to_terminal", snap.messages.some((x) => x.body === "from dashboard to codex" && x.to_terminal === "codex" && x.to_name === "mia"), JSON.stringify(snap.messages[0]));

// 5. per-person acknowledgement
r = await call("lead", "POST", P + "/messages", { body: "Everyone: rebase on main before pushing", kind: "directive" }); const d1 = r.j.id;
r = await mcp(M1, "resolve_message", { id: d1, note: "rebased" }); ok("AI acknowledging an everyone-instruction does not close it", /acknowledged/.test(r), r);
snap = await snapOf("lead", P); let dm = snap.messages.find((x) => x.id === d1);
ok("leader sees who acknowledged (1 of 3)", !dm.resolved_at && dm.acks?.length === 1 && dm.acks[0] === id.mia, JSON.stringify(dm));
r = await tok(M2, "GET", ""); ok("mia's other AI is not asked again", !r.t.includes("rebase on main before pushing") || !/Instructions from people on your team[\s\S]*rebase on main/.test(r.t), "");
r = await tok(R, "GET", ""); ok("raj's AI still sees the instruction", /Instructions from people on your team[\s\S]*rebase on main/.test(r.t), r.t.slice(0, 600));
r = await call("raj", "PATCH", P + "/messages/" + d1, { ack: true }); ok("a human can acknowledge from the dashboard", r.s === 200, r.t);
r = await call("lead", "PATCH", P + "/messages/" + d1, { ack: true });
snap = await snapOf("lead", P); dm = snap.messages.find((x) => x.id === d1);
ok("it closes once everyone except the sender has acknowledged", !!dm.resolved_at && dm.acks.length >= 2, JSON.stringify(dm));

// 7. task dependencies
const t1 = (await call("lead", "POST", P + "/tasks", { title: "API schema", assignee_id: id.raj })).j.id;
r = await call("lead", "POST", P + "/tasks", { title: "Build UI on the schema", assignee_id: id.mia, blocked_by: [t1] }); const t2 = r.j.id;
ok("task created with a dependency", r.s === 200, r.t);
r = await tok(M1, "POST", "/task", { id: t2, status: "doing" }); ok("AI cannot start a task that waits on an unfinished one", r.s === 403 && r.t.includes("#" + t1), r.t);
r = await tok(M1, "GET", ""); ok("context says WAITING ON", r.t.includes("WAITING ON: #" + t1), "");
r = await call("lead", "PATCH", P + "/tasks/" + t1, { blocked_by: String(t2) }); ok("a loop is refused", r.s === 400 && /loop/.test(r.t), r.t);
r = await call("lead", "PATCH", P + "/tasks/" + t1, { blocked_by: [t1] }); ok("a task cannot wait on itself", r.s === 400, r.t);
r = await call("lead", "PATCH", P + "/tasks/" + t2, { blocked_by: [999999] }); ok("unknown dependency is refused", r.s === 400, r.t);

// 2. GitHub
r = await call("mia", "PUT", P + "/github-hook", { on: true }); ok("only a leader can turn the GitHub webhook on", r.s === 403, r.s);
r = await call("lead", "PUT", P + "/github-hook", { on: true }); ok("leader gets a webhook URL", r.s === 200 && /\/hooks\/github\//.test(r.j?.url || ""), r.t);
const hook = new URL(r.j.url).pathname, secret = r.j.secret;
ok("webhook comes with a secret", typeof secret === "string" && secret.length > 20, r.t);
const sign = (body) => "sha256=" + createHmac("sha256", secret).update(JSON.stringify(body)).digest("hex");
const gh = (event, body) => call(null, "POST", hook, body, { "x-github-event": event, "x-hub-signature-256": sign(body) });
r = await call(null, "POST", hook, { zen: "x" }, { "x-github-event": "ping" }); ok("unsigned delivery is refused", r.s === 401, r.s);
r = await call(null, "POST", hook, { zen: "x" }, { "x-github-event": "ping", "x-hub-signature-256": "sha256=" + "0".repeat(64) }); ok("badly signed delivery is refused", r.s === 401, r.s);
r = await gh("ping", { zen: "x" }); ok("ping accepted", r.s === 200, r.t);
await tok(R, "POST", "/task", { id: t1, status: "doing" });
r = await gh("push", { commits: [{ url: "https://github.com/acme/api/commit/abc123", message: `HH-${t1} add schema\n\nbody` }, { url: "https://evil.example/x", message: `HH-${t1} bad` }] });
ok("push links a commit by HH-id (and skips a non-GitHub URL)", r.j?.linked === 1, r.t);
r = await gh("pull_request", { action: "opened", pull_request: { number: 7, title: "Schema", head: { ref: `feature/HH-${t1}-schema` }, body: "", html_url: "https://github.com/acme/api/pull/7", state: "open", draft: false, merged: false } });
ok("opened PR is linked through the branch name", r.j?.linked === 1, r.t);
snap = await snapOf("lead", P); let tk = snap.tasks.find((t) => t.id === t1);
ok("task moved to review and shows the PR and the commit", tk.status === "review" && tk.links.some((l) => l.kind === "pr" && l.state === "open") && tk.links.some((l) => l.kind === "commit"), JSON.stringify(tk));
r = await gh("pull_request", { action: "closed", pull_request: { number: 7, title: "Schema", head: { ref: `feature/HH-${t1}-schema` }, html_url: "https://github.com/acme/api/pull/7", state: "closed", merged: true } });
snap = await snapOf("lead", P); tk = snap.tasks.find((t) => t.id === t1);
ok("merged PR marks the task done", tk.status === "done" && tk.links.find((l) => l.kind === "pr").state === "merged" && tk.links.filter((l) => l.kind === "pr").length === 1, JSON.stringify(tk));
r = await tok(M1, "POST", "/task", { id: t2, status: "doing" }); ok("the dependent task can start now", r.s === 200, r.t);
r = await call(null, "POST", "/hooks/github/aaaaaaaaaaaaaaaaaaaaaaaa", { x: 1 }, { "x-github-event": "push" }); ok("unknown hook key is 404", r.s === 404, r.s);
r = await call("lead", "PUT", P + "/github-hook", { on: false }); r = await gh("ping", {}); ok("turned-off hook stops working", r.s === 404, r.s);

// 3. live counter
const rev1 = (await call("lead", "GET", P + "/rev")).j.rev;
ok("rev counter moved with the changes", rev1 > rev0, rev0 + " -> " + rev1);
await tok(M1, "POST", "/status", { working_on: "ui", files: ["web/app.tsx"] });
const rev2 = (await call("lead", "GET", P + "/rev")).j.rev; ok("a status change bumps rev", rev2 > rev1, rev1 + " -> " + rev2);
await tok(M1, "GET", "/messages");
const rev3 = (await call("lead", "GET", P + "/rev")).j.rev; ok("a read does not bump rev", rev3 === rev2, rev2 + " -> " + rev3);
snap = await snapOf("lead", P); ok("snapshot carries rev", snap.rev === rev3, snap.rev);

// 6. digest
await tok(M1, "POST", "/handoff", { summary: "Built the UI shell on the new schema", decisions: "Used tabs because...", tool: "cursor", model: "gpt-5" });
r = await call("mia", "GET", P + "/digest"); const md = r.j?.markdown || "";
ok("digest lists handoffs, moved tasks and review/stuck sections", /mia: 1 handoff/.test(md) && /Tasks moved \(\d+\)/.test(md) && md.includes("Built the UI shell") && /GitHub: pull request #7/.test(md), md);
r = await tok(R, "GET", "/digest?hours=48"); ok("AI can fetch the digest over HTTP", r.s === 200 && r.t.includes("last 48 hours"), r.t.slice(0, 200));
r = await mcp(R, "get_digest", {}); ok("AI can fetch the digest over MCP", r.includes("digest, last 24 hours"), r.slice(0, 200));
r = await call("lead", "POST", P + "/digest/send", {}); ok("sending without a webhook explains why", r.s === 400 && /webhook/.test(r.t), r.t);
r = await call(null, "GET", "/cron/digest"); ok("cron endpoint is closed without the secret", r.s === 404, r.s);

// 8. share link
r = await call(null, "GET", "/s/aaaaaaaaaaaaaaaaaaaaaaaa"); ok("unknown share key is 404", r.s === 404, r.s);
r = await call("mia", "PUT", P + "/share", { on: true }); ok("only a leader can share", r.s === 403, r.s);
r = await call("lead", "PUT", P + "/share", { on: true }); const sk = r.j?.key; ok("leader turns the share link on", r.s === 200 && sk, r.t);
r = await call(null, "GET", "/s/" + sk);
ok("share page shows tasks and handoffs without sign-in", r.s === 200 && r.t.includes("Build UI on the schema") && r.t.includes("Built the UI shell"), r.t.slice(0, 300));
ok("share page has no chat, instructions or tokens", !r.t.includes("rebase on main") && !r.t.includes("Cursor only") && !/hh_[A-Za-z0-9_-]{10}/.test(r.t), "");
await call("lead", "PATCH", P, { name: "<script>alert(1)</script>" });
r = await call(null, "GET", "/s/" + sk); ok("share page escapes user text", !r.t.includes("<script>alert(1)") && r.t.includes("&lt;script&gt;"), r.t.slice(0, 200));
await call("lead", "PUT", P + "/share", { on: false });
r = await call(null, "GET", "/s/" + sk); ok("turned-off share link stops working", r.s === 404, r.s);
r = await call(null, "GET", "/quickstart"); ok("quickstart page is public", r.s === 200 && r.t.includes("two minutes"), r.s);

// 9. expiry + audit
r = await call("raj", "POST", P + "/tokens", { label: "temp", expires_days: 7 }); ok("terminal link with an expiry", r.s === 200, r.t);
r = await call("raj", "GET", P + "/tokens"); ok("expiry is listed", r.j.some((t) => t.label === "temp" && t.expires_at), r.t);
r = await call("raj", "POST", P + "/tokens", { label: "bad", expires_days: 0 }); ok("invalid expiry is refused", r.s === 400, r.t);
snap = await snapOf("lead", P); const curs = snap.members.find((m) => m.display_name === "mia").terminals.find((t) => t.label === "cursor");
r = await call("lead", "GET", P + "/audit?token_id=" + curs.id);
ok("audit lists what one terminal did", r.s === 200 && r.j.length >= 2 && r.j.every((e) => e.token_id === curs.id) && r.j.some((e) => e.type === "handoff"), r.t.slice(0, 300));
r = await call("mia", "GET", P + "/audit?member_id=" + id.raj); ok("a member cannot audit someone else", r.s === 403, r.s);
r = await call("mia", "GET", P + "/audit"); ok("a member sees their own activity", r.s === 200 && r.j.every((e) => e.member_id === id.mia), r.t.slice(0, 200));
ok("timeline events name the terminal", snap.events.some((e) => e.terminal === "cursor"), JSON.stringify(snap.events.slice(0, 3)));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
