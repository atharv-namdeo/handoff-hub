// AIs manage repos, create tasks in bulk and write the plan; the connect-and-sync page and the /api index.
const B = process.env.BASE || "http://localhost:8798";
let pass = 0, fail = 0;
const ok = (name, cond, extra = "") => { cond ? pass++ : fail++; console.log((cond ? "ok   " : "FAIL ") + name + (cond ? "" : "  -> " + String(extra).slice(0, 300))); };
const call = async (user, method, path, body, raw) => {
  const r = await fetch(B + path, { method, headers: { ...(user ? { authorization: "Bearer dev-" + user } : {}), "content-type": "application/json" }, body: raw ?? (body ? JSON.stringify(body) : undefined) });
  const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {}
  return { s: r.status, j, t };
};
const tok = (token, method, path, body, raw) => call(null, method, "/t/" + token + path, body, raw);
const mcp = async (token, name, args) => {
  const r = await fetch(B + "/mcp", { method: "POST", headers: { authorization: "Bearer " + token, "content-type": "application/json", accept: "application/json, text/event-stream" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }) });
  const t = await r.text(); const line = t.split("\n").find((l) => l.startsWith("data:")); const j = JSON.parse(line ? line.slice(5) : t);
  return j.result?.content?.[0]?.text ?? JSON.stringify(j);
};

let r = await call("lena", "POST", "/api/projects", { name: "Sync test" }); const P = "/api/projects/" + r.j.id;
const code = (await call("lena", "POST", P + "/invites")).j.code;
await call("omar", "POST", "/api/join", { code });
const L = (await call("lena", "POST", P + "/tokens", { label: "claude" })).j.token;
const O = (await call("omar", "POST", P + "/tokens", { label: "codex" })).j.token;

// discovery
r = await tok(L, "GET", "/api"); ok("api index lists routes and enums", r.s === 200 && r.j.routes.some((x) => x.path.endsWith("/repos") && x.method === "POST") && r.j.enums.priority.includes("urgent"), r.t);
r = await tok(L, "GET", "/sync"); ok("sync page covers connect, preview and an optional plan sketch", r.s === 200 && /Connect and sync/.test(r.t) && /Post this to the team hub\?/.test(r.t) && /\$H\/plan/.test(r.t) && /plan \(optional\)/.test(r.t) && /install\.sh/.test(r.t) && /install\.ps1/.test(r.t), r.t.slice(0, 200));
r = await tok(L, "GET", "/sync"); ok("sync page fills the overview", /\$H\/overview/.test(r.t) && /update_overview/.test(r.t), r.t.slice(0, 200));
r = await tok(L, "GET", "/api"); ok("api index lists the overview routes and stack kinds", r.j.routes.some((x) => x.path.endsWith("/overview") && x.method === "POST") && r.j.enums.stack_kind.includes("frontend"), r.t);
r = await tok(O, "GET", "/sync"); ok("sync page lets a member's AI sketch the plan too", r.s === 200 && /-X PUT/.test(r.t) && /set_plan/.test(r.t));
r = await tok("hh_bogus_token_value_000000000000000000", "GET", "/sync"); ok("sync page needs a valid token", r.s === 404 || r.s === 429, r.s);

// repos
r = await tok(L, "POST", "/repos", { url: "git@github.com:acme/api.git", default_branch: "main" });
ok("an AI adds a repo from an ssh remote", r.s === 200 && r.j.repos[0].result === "added" && r.j.repos[0].url === "https://github.com/acme/api" && r.j.repos[0].name === "api", r.t);
r = await tok(O, "POST", "/repos", [{ url: "https://github.com/acme/api.git" }]); ok("the same repo again is matched, not duplicated", r.s === 200 && r.j.repos[0].result === "unchanged", r.t);
r = await tok(O, "POST", "/repos", { url: "https://github.com/acme/api", notes: "Express API. npm run dev." }); ok("a member's AI fills empty notes", r.j?.repos?.[0]?.result === "updated", r.t);
r = await tok(O, "POST", "/repos", { url: "https://github.com/acme/api", notes: "something else" }); ok("a member's AI cannot replace existing notes", r.j?.repos?.[0]?.result === "unchanged" && /only the lead/.test(r.j.repos[0].note), r.t);
r = await tok(L, "POST", "/repos", { url: "https://github.com/acme/api", notes: "Express + Postgres API. PR into main." }); ok("the lead's AI replaces notes", r.j?.repos?.[0]?.result === "updated", r.t);
r = await tok(O, "POST", "/repos", { url: "https://ghp_secret123:x-oauth@github.com/acme/mobile.git", name: "mobile" });
ok("credentials in a remote URL are never stored", r.s === 200 && r.j.repos[0].url === "https://github.com/acme/mobile" && !/secret/.test(r.t), r.t);
r = await tok(L, "POST", "/repos", { url: "not a url" }); ok("a bad URL is a clear 400", r.s === 400 && /git remote or https link/.test(r.j.error), r.t);
r = await tok(L, "POST", "/repos", "nope", "nope"); ok("a non-JSON body is a clear 400", r.s === 400, r.t);
r = await tok(O, "GET", "/repos"); ok("an AI lists the repos", r.s === 200 && r.j.repos.length === 2 && r.j.repos.find((x) => x.name === "api").notes.startsWith("Express + Postgres"), r.t);
const ctx = (await tok(O, "GET", "")).t; ok("repos added by AIs show in the team context", /mobile/.test(ctx) && /acme\/api/.test(ctx), ctx.slice(0, 300));
const snapR = (await call("lena", "GET", P)).j; ok("the dashboard sees them too", snapR.repos.length === 2);

// tasks in bulk
r = await tok(L, "POST", "/tasks", [{ ref: "api", title: "Login API", repo: "api", priority: "high", assignee: "omar" }, { ref: "ui", title: "Login screen", repo: "mobile", blocked_by: ["api"] }, { title: "Deploy", blocked_by: "api, ui" }]);
ok("bulk create returns every id", r.s === 200 && r.j.tasks.length === 3 && r.j.tasks.every((x) => Number.isInteger(x.id)), r.t);
const [t1, t2, t3] = r.j.tasks.map((x) => x.id);
let snap = (await call("lena", "GET", P)).j;
ok("refs in the same list become dependencies", JSON.stringify(snap.tasks.find((x) => x.id === t2).blocked_by) === JSON.stringify([t1]) && snap.tasks.find((x) => x.id === t3).blocked_by.length === 2, JSON.stringify(snap.tasks));
r = await tok(L, "POST", "/tasks", { title: "Single task" }); ok("one task as an object works too", r.s === 200 && r.j.tasks.length === 1, r.t);
r = await tok(O, "POST", "/tasks", { title: "For lena", assignee: "lena" }); ok("a member's AI cannot assign someone else", r.s === 403, r.t);
r = await tok(L, "POST", "/tasks", [{ title: "Ok one" }, { title: "Bad", blocked_by: ["nope"] }]); ok("a bad ref says which item failed and what was created", r.s === 400 && /task 2 of 2/.test(r.j.error) && /already created: #\d+/.test(r.j.error), r.t);
r = await tok(L, "POST", "/tasks", Array.from({ length: 31 }, (_, i) => ({ title: "t" + i }))); ok("more than 30 tasks is refused", r.s === 400, r.t);

// the living plan: any member's AI, a note once a plan exists, and teammates see what changed
r = await tok(O, "PUT", "/plan", { prd: "# Idea\nCampus food ordering." }); ok("a member's AI sketches the first plan without a note", r.s === 200 && r.j.prd_version >= 1, r.t);
await tok(L, "GET", ""); // the lead's AI reads the plan now, so the next change shows as a change
r = await tok(O, "PUT", "/plan", { prd: "# Idea\nCampus food ordering, pickup only." }); ok("changing an existing plan without a note is refused", r.s === 400 && /what changed/.test(r.j.error), r.t);
r = await tok(O, "PUT", "/plan", { prd: "# Idea\nCampus food ordering, pickup only.", note: "dropped delivery: no drivers before the demo" }); ok("with a note it saves a new version", r.s === 200, r.t);
r = await tok(L, "POST", "/plan?note=" + encodeURIComponent("named it Campus Eats"), null, "# Campus Eats\nPickup only. Plain text works."); ok("plain markdown with the note in the query works", r.s === 200, r.t);
let lctx = (await tok(L, "GET", "")).t;
ok("a teammate's AI is told the plan changed, with the notes", /The plan changed since you last read it/.test(lctx) && /dropped delivery: no drivers before the demo/.test(lctx) && /named it Campus Eats/.test(lctx), lctx.slice(0, 2000));
ok("the plan is presented as living, not a fixed spec", /## Current plan/.test(lctx) && /A living plan/.test(lctx) && /Plain text works/.test(lctx) && !/## PRD/.test(lctx));
r = await call("omar", "GET", P + "/prd/versions"); ok("version history carries the notes", r.s === 200 && r.j.some((v) => v.note === "dropped delivery: no drivers before the demo"), r.t);
r = await call("omar", "PUT", P + "/prd", { prd: "# Campus Eats\nPickup only, cash later.", note: "added cash for later" }); ok("a member edits the plan in the dashboard", r.s === 200, r.t);

// MCP
let t = await mcp(L, "create_task", { title: "From MCP" }); let j = JSON.parse(t); ok("create_task returns JSON with the id", Number.isInteger(j.id) && j.ok === true, t);
t = await mcp(L, "create_tasks", { tasks: [{ ref: "a", title: "MCP a" }, { title: "MCP b", blocked_by: ["a"] }] }); j = JSON.parse(t); ok("create_tasks links refs", j.tasks.length === 2, t);
t = await mcp(O, "sync_repos", { repos: [{ url: "git@gitlab.com:acme/web.git", notes: "Next.js admin" }] }); j = JSON.parse(t); ok("sync_repos adds a repo from any git host", j.repos[0].result === "added" && j.repos[0].url === "https://gitlab.com/acme/web", t);
t = await mcp(O, "list_repos", {}); ok("list_repos returns JSON", JSON.parse(t).repos.length === 3, t);
t = await mcp(O, "set_plan", { prd: "# changed by MCP" }); ok("set_plan asks for a note when a plan exists", /what changed/.test(t), t);
t = await mcp(O, "set_plan", { prd: "# changed by MCP", note: "MCP test" }); ok("set_plan with a note saves", JSON.parse(t).ok === true, t);

// installer preview: --dry-run writes nothing; --personal leaves shared files alone
{
  const { execFileSync } = await import("node:child_process");
  const fs = await import("node:fs"), os = await import("node:os"), path = await import("node:path");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "hhdry-"));
  const git = (...a) => execFileSync("git", a, { cwd: dir, stdio: "pipe" });
  git("init", "-q"); git("remote", "add", "origin", "git@github.com:acme/preview-repo.git");
  fs.writeFileSync(path.join(dir, "AGENTS.md"), "# Mine\nKeep.\n");
  const script = await (await fetch(B + "/t/" + L + "/install.sh")).text();
  fs.writeFileSync(path.join(dir, ".install.sh"), script);
  const run = (...a) => execFileSync("sh", [".install.sh", ...a], { cwd: dir, env: { ...process.env, HH_NO_MCP: "1" }, encoding: "utf8" });
  const out = run("--dry-run");
  const files = fs.readdirSync(dir).sort().join(",");
  ok("--dry-run shows what would change", /DRY RUN/.test(out) && /would AGENTS\.md/.test(out) && /would add \S*acme[/:]preview-repo/.test(out), out.split("\n").filter((l) => /^ +would +repo/.test(l)).join(" || ") || "(no repo line)");
  ok("--dry-run writes nothing", files === ".git,.install.sh,AGENTS.md" && fs.readFileSync(path.join(dir, "AGENTS.md"), "utf8") === "# Mine\nKeep.\n" && !fs.existsSync(path.join(dir, ".git/hooks/pre-push")), files);
  ok("--dry-run registers no repo", !(await tok(L, "GET", "/repos")).t.includes("preview-repo"));
  const out2 = run("--personal");
  ok("--personal saves the token and leaves shared files alone", fs.existsSync(path.join(dir, ".handoff.local")) && !fs.existsSync(path.join(dir, ".gitignore")) && fs.readFileSync(path.join(dir, "AGENTS.md"), "utf8") === "# Mine\nKeep.\n" && /personal setup/.test(out2), out2.slice(0, 400));
  ok("--personal keeps the token out of git via .git/info/exclude", fs.readFileSync(path.join(dir, ".git/info/exclude"), "utf8").includes(".handoff.local"));
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
