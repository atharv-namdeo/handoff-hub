// v0.5: the 16 items from the ABC run. Server on BASE (default 8798), Supabase stand-in on SHIM (default 8801).
import { spawn, execFileSync } from "node:child_process";
import { createHmac } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
const B = process.env.BASE || "http://localhost:8798", SHIM = process.env.SHIM || "http://localhost:8801";
let pass = 0, fail = 0;
const ok = (name, cond, extra = "") => { cond ? pass++ : fail++; console.log((cond ? "ok   " : "FAIL ") + name + (cond ? "" : "  -> " + String(extra).slice(0, 500))); };
const call = async (auth, method, p, body, headers = {}) => {
  const r = await fetch(B + p, { method, headers: { ...(auth ? { authorization: "Bearer " + (auth.startsWith("hhu_") ? auth : "dev-" + auth) } : {}), "content-type": "application/json", ...headers }, body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body) });
  const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {}
  return { s: r.status, j, t };
};
const tok = (token, method, p, body) => call(null, method, "/t/" + token + p, body);
const mcp = async (token, name, args) => {
  const r = await fetch(B + "/mcp", { method: "POST", headers: { authorization: "Bearer " + token, "content-type": "application/json", accept: "application/json, text/event-stream" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }) });
  const t = await r.text(); const line = t.split("\n").find((l) => l.startsWith("data:")); const j = JSON.parse(line ? line.slice(5) : t);
  return j.result?.content?.[0]?.text ?? JSON.stringify(j);
};
const db = (table, filter, patch) => fetch(`${SHIM}/rest/v1/${table}?${filter}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(patch) });
const hoursAgo = (h) => new Date(Date.now() - h * 3_600_000).toISOString();
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "hh-fix-"));
const cliEnv = { ...process.env, HOME: tmp, USERPROFILE: tmp, HH_ORIGIN: B };
fs.writeFileSync(path.join(tmp, "hh.mjs"), (await call(null, "GET", "/hh.mjs")).t);
const cli = (...a) => { try { return execFileSync(process.execPath, [path.join(tmp, "hh.mjs"), ...a], { env: cliEnv, encoding: "utf8", cwd: tmp }); } catch (e) { return "EXIT " + e.status + " " + e.stdout + e.stderr; } };

// ---- 1. terminal login for people, and the CLI ----
let r = await call(null, "GET", "/hh.mjs"); ok("CLI is served with this hub's address", r.s === 200 && r.t.includes(B) && r.t.includes("login"), r.t.slice(0, 120));
const login = spawn(process.execPath, [path.join(tmp, "hh.mjs"), "login", "--label", "test laptop"], { env: cliEnv });
let loginOut = ""; login.stdout.on("data", (c) => (loginOut += c)); login.stderr.on("data", (c) => (loginOut += c));
for (let i = 0; i < 40 && !/[A-Z0-9]{4}-[A-Z0-9]{4}/.test(loginOut); i++) await new Promise((x) => setTimeout(x, 250));
const code = /([A-Z0-9]{4}-[A-Z0-9]{4})/.exec(loginOut)?.[1];
ok("login prints a code and a link to approve", !!code && loginOut.includes("/?device=" + code), loginOut);
r = await call("lead", "POST", "/api/device", { user_code: code, approve: true }); ok("the person approves it in the browser", r.s === 200 && r.j?.approved, r.t);
const exited = await new Promise((res) => login.once("exit", res));
ok("the CLI picks up the key and saves it", exited === 0 && /Signed in/.test(loginOut), loginOut);
const cfg = JSON.parse(fs.readFileSync(path.join(tmp, ".handoff-hub.json"), "utf8")); const KEY = cfg.key;
ok("key saved only in the user's home", /^hhu_/.test(KEY), "");
let o = cli("create", "CLI Project"); ok("create a project from the terminal", /Created CLI Project/.test(o), o);
const P = "/api/projects/" + JSON.parse(fs.readFileSync(path.join(tmp, ".handoff-hub.json"), "utf8")).project;
const inv = cli("invite"); const icode = /join=([\w-]+)/.exec(inv)?.[1];
for (const u of ["ana", "bo"]) await call(u, "POST", "/api/join", { code: icode });
ok("invite from the terminal works", !!icode && (await call("lead", "GET", P)).j.members.length === 3, inv);
fs.writeFileSync(path.join(tmp, "prd.md"), "# CLI\nBuild it.");
o = cli("prd", path.join(tmp, "prd.md")); ok("PRD from a file", /v2/.test(o), o);
o = cli("task", "add", "First", "--to", "ana"); const t1 = Number(/#(\d+)/.exec(o)?.[1]);
o = cli("task", "add", "Second", "--to", "bo", "--waits", String(t1)); const t2 = Number(/#(\d+)/.exec(o)?.[1]);
ok("tasks with assignee and dependency from the terminal", t1 && t2 && (await call("lead", "GET", P)).j.tasks.find((t) => t.id === t2).blocked_by.includes(t1), o);
o = cli("connect", "cursor", "--print"); ok("connect --print prints the one-line installer", /install\.sh" \| sh/.test(o) && /Set up Handoff Hub/.test(o), o);
o = cli("status"); ok("status summary", /Team:/.test(o) && /#\d+ \[todo\] First -> ana/.test(o), o);
o = cli("freeze", "release", "day"); ok("freeze from the terminal", (await call("lead", "GET", P)).j.project.frozen === true, o); cli("unfreeze");
o = cli("api", "GET", "/projects"); ok("generic api command", o.includes("CLI Project"), o);
r = await call(KEY, "GET", "/api/keys"); ok("the key is listed for its owner", r.s === 200 && r.j.some((k) => k.label === "test laptop"), r.t);
const kid = r.j.find((k) => k.label === "test laptop").id;
r = await call(null, "POST", "/cli/login", { label: "x" }); const d2 = r.j;
r = await call("lead", "POST", "/api/device", { user_code: d2.user_code, approve: false });
r = await call(null, "POST", "/cli/login/poll", { device_code: d2.device_code }); ok("a denied login is refused", r.s === 403, r.t);
r = await call("bo", "POST", "/api/device", { user_code: "ZZZZ-ZZZZ", approve: true }); ok("an unknown code is refused", r.s === 404, r.s);
await call("lead", "DELETE", "/api/keys/" + kid);
r = await call(KEY, "GET", "/api/projects"); ok("a revoked key stops working at once", r.s === 401, r.s);
r = await call("hh_notapersonalkey1234567890", "GET", "/api/projects"); ok("an AI terminal token cannot use the people API", r.s === 401, r.s);

// terminals for the rest
const mk = async (u, label) => (await call(u, "POST", P + "/tokens", { label })).j.token;
const A1 = await mk("ana", "cursor"), A2 = await mk("ana", "codex"), Bo = await mk("bo", "gemini");
const snap = async () => (await call("lead", "GET", P)).j;
let s = await snap(); const id = Object.fromEntries(s.members.map((m) => [m.display_name, m.id]));

// ---- 2. overlaps: folder vs file, own terminals ----
await tok(A1, "POST", "/status", { working_on: "A-F", files: ["letters/"], repo: "abc" });
r = await tok(Bo, "POST", "/status", { working_on: "M-S", files: ["letters/"], repo: "abc" });
ok("same folder is a possible overlap, not a stop", r.j?.overlaps?.[0]?.kind === "folder", r.t);
r = await mcp(Bo, "set_status", { files: ["letters/M.md"], repo: "abc" });
ok("MCP: folder vs a file reads as 'possible overlap'", /Possible overlap/.test(r) && !/OVERLAP:/.test(r), r);
await tok(A1, "POST", "/status", { files: ["letters/M.md"], repo: "abc" });
r = await mcp(Bo, "set_status", { files: ["letters/M.md"], repo: "abc" });
ok("the same file is an OVERLAP with what to do if nobody answers", /OVERLAP: ana \[cursor\] is editing the same file/.test(r) && /10 minutes/.test(r), r);
r = await tok(A2, "POST", "/status", { files: ["letters/M.md"], repo: "abc" });
ok("own other terminal is named as such", r.j.overlaps.some((x) => x.own && x.kind === "file"), r.t);

// ---- 11. status without working_on keeps the line ----
await tok(Bo, "POST", "/status", { working_on: "letters M-S", files: [] });
r = await tok(Bo, "POST", "/status", { files: ["letters/N.md"] }); ok("status with files only keeps working_on", r.j?.working_on === "letters M-S", r.t);

// ---- 3. abandoned work ----
await tok(Bo, "POST", "/status", { files: ["letters/Z.md"] });
await call("lead", "PATCH", P + "/tasks/" + t1, { status: "doing" });
await db("tasks", "id=eq." + t1, { updated_at: hoursAgo(3) });
await db("members", "id=eq." + id.ana, { last_seen_at: hoursAgo(3) });
await db("api_tokens", "member_id=eq." + id.ana, { last_used_at: hoursAgo(3) });
r = await tok(Bo, "GET", ""); ok("context flags the task as possibly abandoned", new RegExp("#" + t1 + " \\[doing\\][^\\n]*possibly abandoned").test(r.t), r.t.slice(0, 300));
ok("a quiet terminal's file claim no longer shows", !/ana \[cursor\] in abc/.test(r.t), "");
s = await snap(); ok("dashboard marks it stale", s.tasks.find((t) => t.id === t1).stale === true, "");
r = await call("lead", "GET", P + "/digest"); ok("digest lists possibly abandoned work", /Possibly abandoned[^\n]*\(1\)/.test(r.j.markdown), r.j?.markdown);

// ---- 4 + 5. waiting for one answer, terminal cursor, replies to the right terminal ----
r = await tok(A2, "POST", "/message", { body: "Bo: Monad or Mutex for M?", kind: "question", to: "bo" }); const q = r.j.id;
const waiting = tok(A2, "GET", "/messages?reply_to=" + q + "&wait=20");
await new Promise((x) => setTimeout(x, 800));
await tok(Bo, "POST", "/message", { body: "unrelated note for ana", to: "ana" });
await new Promise((x) => setTimeout(x, 2500));
await tok(Bo, "POST", "/message", { body: "Mutex", reply_to: q });
r = await waiting; ok("waiting on reply_to ignores unrelated messages", r.t.includes("Mutex") && !r.t.includes("unrelated note"), r.t);
ok("the reply is addressed to the asking terminal", /-> ana \[codex\]/.test(r.t), r.t);
r = await tok(A1, "GET", "/messages?to_me=1&after=" + q); ok("the person's other terminal does not get that reply", !r.t.includes("Mutex"), r.t);
r = await tok(A2, "GET", "/messages?new=1"); const firstNew = r.t;
r = await tok(A2, "GET", "/messages?new=1"); ok("new=1 remembers this terminal's place", /Nothing new/.test(r.t) && !/Nothing new/.test(firstNew), firstNew + " || " + r.t);
r = await mcp(A2, "wait_for_messages", { seconds: 2 }); ok("wait without arguments times out cleanly", /Nothing new/.test(r), r);

// ---- 6, 7, 9. acknowledgements ----
r = await call("lead", "POST", P + "/messages", { body: "Everyone: rebase first", kind: "directive" }); const dAll = r.j.id;
const before = (await snap()).messages.length;
r = await mcp(A1, "resolve_message", { id: dAll, note: "rebased" }); ok("ack with a note", /acknowledged/.test(r), r);
s = await snap(); ok("the note does not add a chat message", s.messages.length === before, s.messages.length + " vs " + before);
ok("the note is kept on the acknowledgement", s.messages.find((x) => x.id === dAll).ack_notes.some((x) => x.note === "rebased"), JSON.stringify(s.messages.find((x) => x.id === dAll)));
r = await mcp(Bo, "resolve_message", { id: dAll, note: "cannot: no access to that repo", decline: true }); ok("an AI can decline an instruction", /declined/.test(r), r);
s = await snap(); ok("the instruction closes without the sender acknowledging", !!s.messages.find((x) => x.id === dAll).resolved_at, JSON.stringify(s.messages.find((x) => x.id === dAll)));
r = await call("lead", "POST", P + "/messages", { body: "Everyone: second", kind: "directive" });
r = await call("lead", "GET", P + "/digest"); ok("digest says who has seen an instruction and who has not", /seen by 0 of 2; waiting for ana, bo/.test(r.j.markdown), r.j.markdown);
r = await call("lead", "POST", P + "/messages", { body: "bo: delete prod db", kind: "directive", to_member_id: id.bo }); const dOne = r.j.id;
r = await tok(Bo, "POST", "/resolve", { id: dOne, decline: true }); ok("declining needs a reason", r.s === 400, r.t);
r = await tok(Bo, "POST", "/resolve", { id: dOne, decline: true, note: "destructive, will not" });
s = await snap(); const disp = s.messages.find((x) => x.id === r.j.note_id);
ok("declining an instruction to one person tells the sender (open dispute)", disp?.kind === "dispute" && disp.to_member_id === s.me.id && !disp.resolved_at && !!s.messages.find((x) => x.id === dOne).resolved_at, JSON.stringify(disp));

// a one-person project: the sender's own acknowledgement closes it
r = await call("solo", "POST", "/api/projects", { name: "Solo" }); const SP = "/api/projects/" + r.j.id;
r = await call("solo", "POST", SP + "/messages", { body: "Everyone: solo check", kind: "directive" }); const dSolo = r.j.id;
await call("solo", "PATCH", SP + "/messages/" + dSolo, { ack: true });
r = await call("solo", "GET", SP); ok("in a one-person project the sender's own acknowledgement closes it", !!r.j.messages.find((x) => x.id === dSolo).resolved_at, JSON.stringify(r.j.messages[0]));

// ---- 8. refusal names the dependency ----
r = await tok(A1, "POST", "/task", { id: t2, status: "doing" }); ok("not-your-task refusal also names the dependency", r.s === 403 && /waits on #/.test(r.t), r.t);

// ---- 10. exact times ----
r = await tok(Bo, "GET", "/messages"); ok("AI output carries exact times", /\(\d{4}-\d\d-\d\dT\d\d:\d\dZ\)/.test(r.t), r.t.slice(0, 200));

// ---- 12. smaller reads ----
const setupShort = (await tok(Bo, "GET", "/setup")).t, setupManual = (await tok(Bo, "GET", "/setup?manual=1")).t;
ok("setup page is short by default (" + setupShort.length + " bytes)", setupShort.length < 2500 && /install\.sh/.test(setupShort) && /setup\?manual=1/.test(setupShort), setupShort.length);
ok("manual setup still has the full rule block", setupManual.includes("handoff-hub:start"), "");
const full = (await tok(Bo, "GET", "")).t, brief = (await tok(Bo, "GET", "?brief=1")).t;
ok("brief context is shorter (" + brief.length + " vs " + full.length + ")", brief.length < full.length * 0.8 && /unchanged since you last read it/.test(brief), "");
r = await mcp(Bo, "get_context", { brief: true }); ok("MCP get_context brief", /unchanged since you last read it/.test(r), r.slice(0, 200));

// ---- 13. no temp file needed ----
ok("rule block posts JSON from stdin, no handoff.json step", setupManual.includes("--data-binary @- ") && !/write the JSON body to `handoff.json`/.test(setupManual), "");
r = await call(null, "POST", "/t/" + Bo + "/message", "plain text works too", { "content-type": "text/plain" }); ok("plain-text message body", r.s === 200, r.t);

// ---- 14 + 15. installer: commit advice, MCP opt-out, pre-push guard that blocks a frozen push ----
const repo = path.join(tmp, "repo"), remote = path.join(tmp, "remote.git");
execFileSync("git", ["init", "-q", "--bare", remote]); execFileSync("git", ["init", "-q", repo]);
const g = (...a) => execFileSync("git", ["-C", repo, ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
g("config", "user.email", "t@t"); g("config", "user.name", "t"); g("remote", "add", "origin", remote);
fs.writeFileSync(path.join(repo, "a.txt"), "a"); g("add", "."); g("commit", "-qm", "a");
const inst = execFileSync("sh", ["-c", `curl -fsSL "${B}/t/${Bo}/install.sh" | sh`], { cwd: repo, env: { ...process.env, HH_NO_MCP: "1" }, encoding: "utf8" });
ok("installer adds the pre-push guard and says what to commit", /git pre-push guard/.test(inst) && /Commit AGENTS\.md/.test(inst) && !/Claude Code MCP/.test(inst), inst);
const pushOk = () => { try { g("push", "-q", "origin", "HEAD:main"); return true; } catch (e) { return String(e.stderr || e.message); } };
await call("lead", "PATCH", P, { frozen: true, freeze_note: "demo at 3pm" });
let pr = pushOk(); ok("a push is blocked while the project is frozen", pr !== true && /frozen/.test(pr) && /--no-verify/.test(pr), pr);
await call("lead", "PATCH", P, { frozen: false });
ok("the push goes through after unfreezing", pushOk() === true, "");
await call("lead", "POST", P + "/repos", { name: "abc", url: "https://github.com/acme/abc" });
const rid = (await snap()).repos.find((x) => x.name === "abc").id; await call("lead", "PATCH", P + "/repos/" + rid, { frozen: true });
r = await tok(Bo, "GET", "/guard?remote=" + encodeURIComponent("git@github.com:acme/abc.git")); ok("guard knows a frozen repo by its git remote", /STOP: the repo abc is frozen/.test(r.t), r.t);
r = await tok(Bo, "GET", "/guard?remote=" + encodeURIComponent("https://github.com/acme/other")); ok("other repos stay open", r.t === "ok", r.t);

// ---- 16. GitHub signatures ----
r = await call("lead", "PUT", P + "/github-hook", { on: true }); const hook = new URL(r.j.url).pathname, secret = r.j.secret;
const body = { zen: "hi" }, sig = "sha256=" + createHmac("sha256", secret).update(JSON.stringify(body)).digest("hex");
r = await call(null, "POST", hook, body, { "x-github-event": "ping", "x-hub-signature-256": sig }); ok("signed delivery accepted", r.s === 200, r.t);
r = await call(null, "POST", hook, body, { "x-github-event": "ping" }); ok("unsigned delivery refused", r.s === 401, r.s);
s = await snap(); ok("leader sees the secret for manual setup", s.project.github_hook_secret === secret, "");
r = await call("ana", "GET", P); ok("members do not see the secret", r.j.project.github_hook_secret === undefined, "");

fs.rmSync(tmp, { recursive: true, force: true });
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
