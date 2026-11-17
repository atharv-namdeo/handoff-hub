// v0.10: project overview (what it is, tech stack, architecture, setup) and status updates.
const B = process.env.BASE || "http://localhost:8798";
let pass = 0, fail = 0;
const ok = (name, cond, extra = "") => { cond ? pass++ : fail++; console.log((cond ? "ok   " : "FAIL ") + name + (cond ? "" : "  -> " + String(extra).slice(0, 500))); };
const call = async (auth, method, p, body) => {
  const r = await fetch(B + p, { method, headers: { ...(auth ? { authorization: "Bearer dev-" + auth } : {}), "content-type": "application/json" }, body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body) });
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

let r = await call("olead", "POST", "/api/projects", { name: "Overview Project" });
const P = "/api/projects/" + r.j.id;
const code = (await call("olead", "POST", P + "/invites")).j.code;
r = await call("omem", "POST", "/api/join", { code }); ok("a member joins", r.s === 200, r.t);
const T = (await call("omem", "POST", P + "/tokens", { label: "cursor" })).j.token;
const snap = async (u = "olead") => (await call(u, "GET", P)).j;

let s = await snap();
ok("a new project has an empty overview and no updates", s.project.overview && s.project.overview.summary === "" && Array.isArray(s.project.overview.stack) && s.project.overview.stack.length === 0 && Array.isArray(s.updates) && s.updates.length === 0, JSON.stringify(s.project.overview));
r = await tok(T, "GET", "");
ok("an AI's context has the overview section and asks it to fill it in", r.t.includes("## Project overview") && r.t.includes("update_overview"), r.t.slice(0, 400));

// the dashboard: any member may edit, only the fields sent change
r = await call("omem", "PATCH", P + "/overview", { summary: "A todo app for students.", stack: [{ name: "React", kind: "frontend", note: "the web app" }, "Postgres", { name: "react", kind: "frontend" }] });
ok("a member saves the summary and the stack", r.s === 200 && r.j.changed.includes("what it is") && r.j.changed.includes("tech stack"), r.t);
s = await snap();
ok("stack is deduped and plain names are accepted", s.project.overview.stack.length === 2 && s.project.overview.stack[1].name === "Postgres" && s.project.overview.stack[1].kind === "other", JSON.stringify(s.project.overview.stack));
ok("the editor and time are recorded", s.project.overview.updated_by && s.project.overview.updated_at, JSON.stringify(s.project.overview));
r = await call("olead", "PATCH", P + "/overview", { setup: "npm install\nnpm run dev" });
s = await snap();
ok("a partial edit keeps the other fields", s.project.overview.summary === "A todo app for students." && s.project.overview.setup.includes("npm run dev") && s.project.overview.stack.length === 2, JSON.stringify(s.project.overview));
r = await call("olead", "PATCH", P + "/overview", { setup: "npm install\nnpm run dev" });
ok("saving the same text changes nothing", r.s === 200 && r.j.changed.length === 0, r.t);
r = await call("olead", "PATCH", P + "/overview", { architecture: "x".repeat(6001) });
ok("too long is refused", r.s === 400, r.t);
r = await call("olead", "PATCH", P + "/overview", { summary: 5 });
ok("non-text is refused", r.s === 400, r.t);
r = await call("stranger", "PATCH", P + "/overview", { summary: "hijack" });
ok("a non-member cannot edit", r.s === 403 || r.s === 404, r.s);
ok("the edit is in the activity log", s.events.some((e) => e.type === "overview_updated"), JSON.stringify(s.events.slice(0, 3)));

// AIs: MCP and plain HTTP
let t = await mcp(T, "get_overview", {});
ok("get_overview returns the whole overview", t.includes("A todo app for students.") && t.includes("React (frontend): the web app") && t.includes("npm run dev"), t);
t = await mcp(T, "update_overview", { architecture: "web/ talks to api/. Key: sk-ant-api03-" + "a".repeat(40), stack: [{ name: "React", kind: "frontend" }, { name: "Hono", kind: "backend", note: "the API" }] });
ok("update_overview saves and reports what changed", /Overview updated: architecture, tech stack/.test(t), t);
s = await snap();
ok("secrets an AI writes are redacted", !s.project.overview.architecture.includes("sk-ant-api03") && s.project.overview.stack.some((x) => x.name === "Hono"), s.project.overview.architecture);
r = await tok(T, "POST", "/overview", { glossary: "- **Card**: a task" });
ok("POST /t/<token>/overview works", r.s === 200 && r.j.changed.includes("glossary"), r.t);
r = await tok(T, "POST", "/overview", "plain text");
ok("POST /t/<token>/overview needs JSON", r.s === 400, r.t);
r = await tok(T, "GET", "/overview");
ok("GET /t/<token>/overview returns text", r.s === 200 && r.t.includes("# Project overview: Overview Project") && r.t.includes("Card"), r.t.slice(0, 200));

// status updates
r = await call("omem", "POST", P + "/updates", { status: "at_risk", title: "Login slips a week", body: "OAuth review pending." });
ok("a member posts a status update", r.s === 200 && r.j.id > 0, r.t); const u1 = r.j.id;
r = await call("omem", "POST", P + "/updates", { status: "great", title: "x" }); ok("an unknown status is refused", r.s === 400, r.t);
r = await call("omem", "POST", P + "/updates", { status: "on_track", title: "  " }); ok("a title is required", r.s === 400, r.t);
t = await mcp(T, "post_update", { status: "on_track", title: "Back on track", body: "Login merged." });
ok("an AI posts an update with post_update", /Status update #\d+ posted/.test(t), t);
r = await tok(T, "POST", "/update", { status: "done", title: "Shipped v1" }); ok("POST /t/<token>/update works", r.s === 200 && r.j.id > 0, r.t);
s = await snap();
ok("updates come newest first with names", s.updates.length === 3 && s.updates[0].title === "Shipped v1" && s.updates[2].member_name && s.updates[2].status === "at_risk", JSON.stringify(s.updates.map((u) => u.title)));
r = await tok(T, "GET", "");
ok("the context shows the latest update and the stack", r.t.includes("Latest status update") && r.t.includes("Shipped v1") && r.t.includes("Hono (backend)"), r.t.slice(0, 600));
r = await call("olead2", "POST", "/api/projects", { name: "Other" });
r = await call("olead2", "DELETE", P + "/updates/" + u1); ok("an outsider cannot delete an update", r.s === 403 || r.s === 404, r.s);
const leadPost = (await call("olead", "POST", P + "/updates", { status: "on_track", title: "Lead note" })).j.id;
r = await call("omem", "DELETE", P + "/updates/" + leadPost); ok("a member cannot delete someone else's update", r.s === 403, r.t);
r = await call("olead", "DELETE", P + "/updates/" + u1); ok("a lead can delete any update", r.s === 200, r.t);
r = await call("olead", "DELETE", P + "/updates/" + u1); ok("deleting twice is a 404", r.s === 404, r.s);

// export and the public share page
r = await call("olead", "GET", P + "/export.md");
ok("the export includes the overview", r.t.includes("## Project overview") && r.t.includes("A todo app for students."), r.t.slice(0, 300));
r = await call("olead", "PUT", P + "/share", { on: true }); const sk = r.j?.key;
r = await call(null, "GET", "/s/" + sk);
ok("the share page shows the overview and updates", r.t.includes("A todo app for students.") && r.t.includes("Hono") && r.t.includes("Shipped v1"), r.t.slice(0, 200));
ok("the share page escapes what people typed", !r.t.includes("<script>"), "");

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
