// Multi-user end-to-end run against the real server (port 8798) backed by the local Supabase stand-in (shim.mjs).
const B = process.env.BASE || "http://localhost:8798";
let pass = 0, fail = 0;
const ok = (name, cond, extra = "") => { cond ? pass++ : fail++; console.log((cond ? "ok   " : "FAIL ") + name + (cond ? "" : "  -> " + String(extra).slice(0, 300))); };
const call = async (user, method, path, body) => {
  const r = await fetch(B + path, { method, headers: { ...(user ? { authorization: "Bearer dev-" + user } : {}), "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {}
  return { s: r.status, j, t };
};
const tok = async (token, method, path, body) => call(null, method, "/t/" + token + path, body);

// 5 friends
const users = ["atharv", "maya", "rohan", "zoya", "kabir"];
let r = await call("atharv", "POST", "/api/projects", { name: "Five friends app" });
ok("leader creates project", r.s === 200 && r.j?.id, r.t); const P = "/api/projects/" + r.j.id;
r = await call("atharv", "POST", P + "/invites"); ok("leader creates invite", r.s === 200 && r.j?.code, r.t); const code = r.j.code;
for (const u of users.slice(1)) { const j = await call(u, "POST", "/api/join", { code }); ok(u + " joins by invite", j.s === 200, j.t); }
r = await call("maya", "POST", P + "/invites"); ok("member cannot create invites", r.s === 403, r.s);
r = await call("stranger", "GET", P); ok("non-member cannot read project", r.s === 403 || r.s === 404, r.s);
let snap = (await call("atharv", "GET", P)).j;
ok("snapshot lists 5 members", snap.members.length === 5, snap.members.length);
const id = Object.fromEntries(snap.members.map((m) => [m.display_name, m.id]));

// repos, PRD, tasks
r = await call("atharv", "POST", P + "/repos", { name: "api", url: "https://github.com/acme/api" }); ok("add repo api", r.s === 200, r.t);
r = await call("atharv", "POST", P + "/repos", { name: "web", url: "https://github.com/acme/web" }); ok("add repo web", r.s === 200, r.t);
r = await call("atharv", "PUT", P + "/prd", { prd: "# App\nAuth, feed, settings." }); ok("leader writes PRD", r.s === 200, r.t);
r = await call("atharv", "POST", P + "/tasks", { title: "Login API", repo: "api", assignee_id: id.maya, model_hint: "opus", priority: "high" }); ok("leader assigns task to maya", r.s === 200, r.t); const taskId = r.j.id;

// terminals: maya runs 3 AIs, others 1 each
const T = {};
for (const [u, labels] of [["maya", ["cursor", "codex", "gemini"]], ["atharv", ["claude"]], ["rohan", ["copilot"]], ["zoya", ["claude"]], ["kabir", ["chatgpt"]]])
  for (const l of labels) { const j = await call(u, "POST", P + "/tokens", { label: l }); ok(`${u} creates terminal link "${l}"`, j.s === 200 && j.j?.token, j.t); T[u + ":" + l] = j.j.token; }
r = await tok(T["maya:cursor"], "POST", "/status", { working_on: "login endpoint", files: ["src/auth/login.ts"], repo: "api", tool: "cursor", model: "gpt-5" }); ok("maya terminal 1 claims a file", r.s === 200, r.t);
r = await tok(T["maya:codex"], "POST", "/status", { working_on: "tests for login", files: ["test/login.test.ts"], repo: "api", tool: "codex", model: "o4" }); ok("maya terminal 2 sets status", r.s === 200, r.t);
r = await tok(T["rohan:copilot"], "POST", "/status", { working_on: "refactor auth", files: ["src/auth/login.ts"], repo: "api", tool: "copilot", model: "claude-sonnet" });
ok("rohan claiming the same file is warned about maya", r.s === 200 && /maya/i.test(r.t), r.t);
snap = (await call("atharv", "GET", P)).j;
const mt = snap.members.find((m) => m.display_name === "maya").terminals;
ok("maya shows 3 terminals", mt.length === 3, JSON.stringify(mt));
r = await call("zoya", "GET", P + "/files");
ok("both of maya's terminals keep their own claim", r.j.claims.filter((c) => /^maya/.test(c.display_name)).length === 2 && r.j.claims.some((c) => c.display_name === "maya [cursor]" && c.paths.includes("src/auth/login.ts")), JSON.stringify(r.j.claims));
r = await tok(T["maya:gemini"], "POST", "/status", { working_on: "also login", files: ["src/auth/"], repo: "api", tool: "gemini-cli", model: "gemini-2.5" });
ok("maya's third terminal is warned about her own first terminal", r.s === 200 && r.t.includes("maya [cursor]"), r.t);
ok("terminals keep their own tool and model", mt.some((t) => t.label === "cursor" && t.last_model === "gpt-5") && mt.some((t) => t.label === "codex" && t.last_model === "o4"), JSON.stringify(mt));
ok("snapshot never exposes token secrets", !/hh_[A-Za-z0-9_-]{20,}/.test(JSON.stringify(snap)));

// handoffs from different AIs
r = await tok(T["maya:cursor"], "POST", "/handoff", { summary: "Login endpoint done in src/auth/login.ts", decisions: "JWT over sessions because mobile cannot share cookies.", files: "src/auth/login.ts", repo: "api", tool: "cursor", model: "gpt-5" });
ok("maya's AI writes a handoff", r.s === 200 && r.j?.id, r.t); const hid = r.j.id;
r = await tok(T["zoya:claude"], "POST", "/handoff", { summary: "Feed page skeleton with key sk-abcdefghijklmnopqrstuvwxyz123456", files: "src/pages/Feed.tsx", repo: "web", tool: "claude-code", model: "claude-opus" });
ok("secret in a handoff is redacted", r.s === 200 && r.j?.redactions >= 1, r.t);
r = await tok(T["rohan:copilot"], "GET", ""); ok("rohan's AI context shows maya's handoff and the PRD", r.s === 200 && /Login endpoint done/.test(r.t) && /Auth, feed, settings/.test(r.t), r.t.slice(0, 200));

// chat: plain, @mention, issue with code, pin, directive to one person's AI
r = await call("kabir", "POST", P + "/messages", { body: "Standup at 9pm today." }); ok("plain message to everyone", r.s === 200, r.t);
r = await call("atharv", "POST", P + "/messages", { body: "@maya can your AI add rate limiting to login?", kind: "question" }); ok("@mention question posts", r.s === 200, r.t); const qid = r.j.id;
r = await call("zoya", "POST", P + "/messages", { kind: "issue", body: "Login returns 500 on empty body", code_ref: "api:src/auth/login.ts#L10-L20", code_snippet: "const { email } = req.body" }); ok("issue with code reference posts", r.s === 200, r.t); const iid = r.j.id;
r = await call("kabir", "PATCH", P + "/messages/" + iid, { pinned: true }); ok("any member can pin the issue", r.s === 200, r.t);
r = await call("atharv", "POST", P + "/messages", { kind: "directive", body: "Stop features, fix the 500 first.", to_member_id: id.maya }); ok("leader instructs maya's AI", r.s === 200, r.t); const did = r.j.id;
r = await call("rohan", "POST", P + "/messages", { kind: "directive", body: "do my work", to_member_id: id.maya }); ok("member cannot instruct someone else's AI", r.s === 403, r.s + r.t);
r = await call("rohan", "POST", P + "/messages", { kind: "directive", body: "remember to run tests", to_member_id: id.rohan }); ok("member can instruct their own AI", r.s === 200, r.t);
snap = (await call("atharv", "GET", P)).j;
ok("@maya addressed the question to maya", snap.messages.find((m) => m.id === qid)?.to_member_id === id.maya, JSON.stringify(snap.messages.find((m) => m.id === qid)));
ok("pinned list has the issue with its code ref", snap.pinned.length === 1 && snap.pinned[0].code_ref === "api:src/auth/login.ts#L10-L20", JSON.stringify(snap.pinned));
const mayaCtx = (await tok(T["maya:codex"], "GET", "")).t, zoyaCtx = (await tok(T["zoya:claude"], "GET", "")).t;
ok("maya's AI sees the instruction, the question and the pinned issue", /Stop features/.test(mayaCtx) && /rate limiting/.test(mayaCtx) && /Login returns 500/.test(mayaCtx), mayaCtx.slice(0, 400));
ok("zoya's AI does not get maya's instruction", !/Stop features/.test(zoyaCtx));
ok("zoya's AI still sees the pinned issue", /Pinned by your team/.test(zoyaCtx));
r = await tok(T["zoya:claude"], "POST", "/resolve", { id: did, note: "done" }); ok("another member's AI cannot acknowledge maya's instruction", r.s >= 400, r.s + r.t);
r = await tok(T["maya:cursor"], "POST", "/resolve", { id: did, note: "Fixed in login.ts, tests pass." }); ok("maya's AI acknowledges the instruction", r.s === 200, r.t);
r = await tok(T["maya:cursor"], "POST", "/message", { body: "Rate limiting added.", reply_to: qid }); ok("maya's AI answers the question", r.s === 200, r.t);
snap = (await call("atharv", "GET", P)).j;
ok("instruction shows acknowledged, question resolved", !!snap.messages.find((m) => m.id === did)?.resolved_at && !!snap.messages.find((m) => m.id === qid)?.resolved_at);

// tasks from an AI, files, stats, decisions, search
r = await tok(T["maya:cursor"], "POST", "/task", { id: taskId, status: "done" }); ok("an AI cannot mark a task done (humans do)", r.s >= 400, r.s);
r = await tok(T["maya:cursor"], "POST", "/task", { id: taskId, status: "review" }); ok("maya's AI moves her task to review", r.s === 200, r.t);
r = await tok(T["rohan:copilot"], "POST", "/task", { id: taskId, status: "todo" }); ok("rohan's AI cannot move maya's task", r.s >= 400, r.s);
r = await call("kabir", "GET", P + "/files"); ok("file map lists touched files and live claims", r.s === 200 && r.j.files.some((f) => f.path === "src/auth/login.ts" && f.last_member_name === "maya") && r.j.claims.some((c) => c.display_name === "maya [codex]") && !r.j.claims.some((c) => c.display_name === "maya [cursor]"), r.t.slice(0, 300));
r = await call("kabir", "GET", P + "/stats"); ok("stats count handoffs by member and model", r.s === 200 && r.j.by_member.length === 5 && r.j.by_model.some((x) => x.model === "gpt-5"), r.t.slice(0, 300));
r = await call("kabir", "GET", P + "/decisions"); ok("decisions log has the JWT decision", r.s === 200 && /JWT over sessions/.test(r.t), r.t.slice(0, 200));
r = await tok(T["kabir:chatgpt"], "GET", "/search?q=JWT"); ok("an AI can search history", r.s === 200 && /JWT/.test(r.t), r.t.slice(0, 200));

// control: freeze, pause, rules; then removal
r = await call("maya", "PATCH", P, { frozen: true }); ok("member cannot freeze", r.s === 403, r.s);
r = await call("atharv", "PATCH", P, { frozen: true, freeze_note: "Demo at 3pm", rules: "- Never push to main", model_policy: "sonnet for routine work" }); ok("leader freezes and sets rules", r.s === 200, r.t);
r = await call("atharv", "PATCH", P + "/members/" + id.kabir, { paused: true }); ok("leader pauses kabir", r.s === 200, r.t);
const kCtx = (await tok(T["kabir:chatgpt"], "GET", "")).t;
ok("kabir's AI is told about the freeze, the pause and the rules", /Demo at 3pm/.test(kCtx) && /paused/i.test(kCtx) && /Never push to main/.test(kCtx), kCtx.slice(0, 500));
r = await call("atharv", "DELETE", P + "/members/" + id.rohan); ok("leader removes rohan", r.s === 200, r.t);
r = await tok(T["rohan:copilot"], "GET", ""); ok("rohan's link stops working", r.s === 401 || r.s === 404, r.s);
const zAfter = (await tok(T["zoya:claude"], "GET", "")).t;
ok("rohan's note-to-self does not become an instruction for everyone", !/remember to run tests/.test(zAfter), zAfter.slice(0, 300));
snap = (await call("atharv", "GET", P)).j;
ok("rohan's history is kept after removal", snap.members.length === 4 && snap.messages.length >= 5);
r = await call("maya", "GET", P + "/export.md"); ok("export works", r.s === 200 && /Five friends app/.test(r.t), r.t.slice(0, 100));
console.log(`\n${pass} passed, ${fail} failed`);
