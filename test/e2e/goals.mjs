// Goals ("done when") on tasks, and per-goal checks with evidence in handoffs.
const B = process.env.BASE || "http://localhost:8798";
let pass = 0, fail = 0;
const ok = (name, cond, extra = "") => { cond ? pass++ : fail++; console.log((cond ? "ok   " : "FAIL ") + name + (cond ? "" : "  -> " + String(extra).slice(0, 400))); };
const req = async (method, p, body, headers = {}) => { const r = await fetch(B + p, { method, headers: { "content-type": "application/json", ...headers }, body: body !== undefined ? JSON.stringify(body) : undefined }); const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {} return { s: r.status, j, t }; };
const call = (u, m, p, b) => req(m, p, b, { authorization: "Bearer dev-" + u });
const tk = (t, m, p, b) => req(m, "/t/_" + p, b, { authorization: "Bearer " + t });

const pid = (await call("gina", "POST", "/api/projects", { name: "Goals" })).j.id, P = "/api/projects/" + pid;
const me = (await call("gina", "GET", P)).j.me.id;
let r = await call("gina", "POST", P + "/tasks", { title: "Auth", assignee_id: me, criteria: "- Login returns a JWT\n2. Refresh token rotates\n[ ] Tests cover both\n\n" });
const tid = r.j.id;
let task = (await call("gina", "GET", P)).j.tasks.find((t) => t.id === tid);
ok("goals are saved, list markers dropped", JSON.stringify(task.criteria) === JSON.stringify(["Login returns a JWT", "Refresh token rotates", "Tests cover both"]), JSON.stringify(task.criteria));
ok("each goal starts unchecked", task.goals.length === 3 && task.goals.every((g) => g.status === "unchecked"), JSON.stringify(task.goals));
r = await call("gina", "POST", P + "/tasks", { title: "Too many", criteria: Array.from({ length: 13 }, (_, i) => "g" + i) });
ok("at most 12 goals", r.s === 400, r.t);

const T = (await call("gina", "POST", P + "/tokens", { label: "claude" })).j.token;
let ctx = (await tk(T, "GET", "")).t;
ok("the agent's context lists the goals and how to report them", /DONE WHEN \(0\/3 met with evidence\)/.test(ctx) && /1\. Login returns a JWT \[not checked yet\]/.test(ctx) && /add a check for every goal/.test(ctx), ctx.slice(0, 1500));

r = await tk(T, "POST", "/handoff", { summary: "Auth part one", files: "src/auth/login.ts", checks: [
  { task_id: tid, goal: 1, status: "met", files: ["src/auth/jwt.ts"], evidence: "commit 3f9a2c1, test login.spec passes" },
  { task_id: tid, goal: 2, status: "met" },
  { task_id: tid, goal: 3, status: "not_met", evidence: "no tests yet" }] });
ok("a handoff with checks is saved", r.s === 200 && r.j.id, r.t);
const h1 = r.j.id;
let snap = (await call("gina", "GET", P)).j;
task = snap.tasks.find((t) => t.id === tid);
ok("goal 1 is met with evidence", task.goals[0].status === "met" && task.goals[0].backed && task.goals[0].handoff_id === h1 && task.goals[0].files[0] === "src/auth/jwt.ts", JSON.stringify(task.goals[0]));
ok("goal 2 is met but unverified (no files or evidence)", task.goals[1].status === "met" && !task.goals[1].backed, JSON.stringify(task.goals[1]));
ok("goal 3 is not met", task.goals[2].status === "not_met" && task.goals[2].evidence === "no tests yet", JSON.stringify(task.goals[2]));
const hs = snap.handoffs.find((h) => h.id === h1);
ok("the handoff keeps its checks and lists their files", hs.checks?.length === 3 && /src\/auth\/jwt\.ts/.test(hs.files) && /src\/auth\/login\.ts/.test(hs.files), JSON.stringify(hs));
ctx = (await tk(T, "GET", "")).t;
ok("context shows progress and flags the unverified goal", /DONE WHEN \(1\/3 met with evidence\)/.test(ctx) && /Refresh token rotates \[met, NO EVIDENCE in handoff #/.test(ctx) && /Tests cover both \[not met in handoff #/.test(ctx), ctx.slice(0, 2000));

r = await tk(T, "POST", "/handoff", { summary: "Auth part two", checks: [{ task: tid, goal: 2, status: "met", files: ["src/auth/refresh.ts"], evidence: "refresh.spec passes" }, { task_id: tid, goal: 3, status: "partial", files: ["test/auth.spec.ts"] }] });
task = (await call("gina", "GET", P)).j.tasks.find((t) => t.id === tid);
ok("a newer check replaces the older one for that goal", task.goals[1].backed && task.goals[1].handoff_id === r.j.id && task.goals[2].status === "partial" && task.goals[0].handoff_id === h1, JSON.stringify(task.goals));

for (const [bad, why] of [[{ task_id: tid, goal: 4, status: "met" }, "a goal number that does not exist"], [{ task_id: 99999, goal: 1, status: "met" }, "an unknown task"], [{ task_id: tid, goal: 1, status: "done" }, "an unknown status"]]) {
  r = await tk(T, "POST", "/handoff", { summary: "x", checks: [bad] }); ok("refuses " + why, r.s === 400, r.t);
}
const other = (await call("gina", "POST", P + "/tasks", { title: "No goals" })).j.id;
r = await tk(T, "POST", "/handoff", { summary: "x", checks: [{ task_id: other, goal: 1, status: "met" }] });
ok("checks on a task without goals explain how to add them", r.s === 400 && /has no goals/.test(r.t), r.t);

r = await tk(T, "PATCH", "/tasks/" + other, { criteria: ["Page loads under 1 s", "No console errors"] });
task = (await call("gina", "GET", P)).j.tasks.find((t) => t.id === other);
ok("an agent can add goals to a task", r.s === 200 && task.criteria.length === 2, r.t);
r = await call("gina", "PATCH", P + "/tasks/" + other, { criteria: "" });
task = (await call("gina", "GET", P)).j.tasks.find((t) => t.id === other);
ok("clearing goals", r.s === 200 && task.criteria.length === 0 && task.goals.length === 0, JSON.stringify(task));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
