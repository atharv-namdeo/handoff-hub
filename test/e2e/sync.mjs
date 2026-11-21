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
r = await tok(L, "GET", "/sync"); ok("sync page for the lead covers connect, preview and plan", r.s === 200 && /Connect and sync/.test(r.t) && /Post this to the team hub\?/.test(r.t) && /\$H\/plan/.test(r.t) && /install\.sh/.test(r.t) && /install\.ps1/.test(r.t), r.t.slice(0, 200));
r = await tok(L, "GET", "/sync"); ok("sync page fills the overview", /\$H\/overview/.test(r.t) && /update_overview/.test(r.t), r.t.slice(0, 200));
r = await tok(L, "GET", "/api"); ok("api index lists the overview routes and stack kinds", r.j.routes.some((x) => x.path.endsWith("/overview") && x.method === "POST") && r.j.enums.stack_kind.includes("frontend"), r.t);
r = await tok(O, "GET", "/sync"); ok("sync page for a member routes the plan draft to the lead", r.s === 200 && !/-X PUT/.test(r.t) && /Plan draft for the lead/.test(r.t));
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

// plan
r = await tok(O, "PUT", "/plan", { prd: "# Hijack" }); ok("a member's AI cannot write the plan", r.s === 403 && /lead/.test(r.j.error), r.t);
r = await tok(L, "PUT", "/plan", { prd: "# Campus Eats\nOrder lunch in 60 seconds." }); ok("the lead's AI writes the plan as a new version", r.s === 200 && r.j.prd_version >= 1, r.t);
r = await tok(L, "POST", "/plan", null, "# Campus Eats v2\nPlain text works."); ok("the plan also accepts plain markdown", r.s === 200, r.t);
ok("the plan is in the team context", /Campus Eats v2/.test((await tok(O, "GET", "")).t));

// MCP
let t = await mcp(L, "create_task", { title: "From MCP" }); let j = JSON.parse(t); ok("create_task returns JSON with the id", Number.isInteger(j.id) && j.ok === true, t);
t = await mcp(L, "create_tasks", { tasks: [{ ref: "a", title: "MCP a" }, { title: "MCP b", blocked_by: ["a"] }] }); j = JSON.parse(t); ok("create_tasks links refs", j.tasks.length === 2, t);
t = await mcp(O, "sync_repos", { repos: [{ url: "git@gitlab.com:acme/web.git", notes: "Next.js admin" }] }); j = JSON.parse(t); ok("sync_repos adds a repo from any git host", j.repos[0].result === "added" && j.repos[0].url === "https://gitlab.com/acme/web", t);
t = await mcp(O, "list_repos", {}); ok("list_repos returns JSON", JSON.parse(t).repos.length === 3, t);
t = await mcp(O, "set_plan", { prd: "# nope" }); ok("set_plan refuses a member's AI", /only the project lead/.test(t), t);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
