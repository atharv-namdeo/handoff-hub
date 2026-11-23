// Duplicate protection: retrying a POST with the same idempotency key returns the first result and creates nothing new.
const B = process.env.BASE || "http://localhost:8798";
let pass = 0, fail = 0;
const ok = (name, cond, extra = "") => { cond ? pass++ : fail++; console.log((cond ? "ok   " : "FAIL ") + name + (cond ? "" : "  -> " + String(extra).slice(0, 300))); };
const req = async (method, p, { body, headers } = {}) => {
  const r = await fetch(B + p, { method, headers: { "content-type": "application/json", ...headers }, body: body !== undefined ? JSON.stringify(body) : undefined });
  const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {}
  return { s: r.status, j, t };
};
const call = (user, method, p, body) => req(method, p, { body, headers: { authorization: "Bearer dev-" + user } });
const tok = (token, method, p, body, key) => req(method, "/t/" + token + p, { body, headers: key ? { "idempotency-key": key } : {} });
const mcp = async (token, name, args) => {
  const r = await fetch(B + "/mcp", { method: "POST", headers: { authorization: "Bearer " + token, "content-type": "application/json", accept: "application/json, text/event-stream" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }) });
  const t = await r.text(); const line = t.split("\n").find((l) => l.startsWith("data:")); const j = JSON.parse(line ? line.slice(5) : t);
  return j.result?.content?.[0]?.text ?? JSON.stringify(j);
};

let r = await call("ines", "POST", "/api/projects", { name: "Idem test" }); const P = "/api/projects/" + r.j.id;
const code = (await call("ines", "POST", P + "/invites")).j.code;
await call("jon", "POST", "/api/join", { code });
const I = (await call("ines", "POST", P + "/tokens", { label: "claude" })).j.token;
const J = (await call("jon", "POST", P + "/tokens", { label: "codex" })).j.token;
const count = async (k) => (await call("ines", "GET", P)).j[k].length;

// handoffs, by header
let a = await tok(I, "POST", "/handoff", { summary: "Login done" }, "handoff-0001-abc");
let b = await tok(I, "POST", "/handoff", { summary: "Login done" }, "handoff-0001-abc");
ok("a retried handoff returns the first id", a.s === 200 && b.s === 200 && a.j.id === b.j.id && b.j.replayed === true && !a.j.replayed, a.t + " | " + b.t);
ok("and only one handoff exists", (await count("handoffs")) === 1);
// messages, by body field (never saved into the message)
a = await tok(I, "POST", "/message", { body: "Which port?", kind: "question", idempotency_key: "msg-key-0001" });
b = await tok(I, "POST", "/message", { body: "Which port?", kind: "question", idempotency_key: "msg-key-0001" });
ok("a retried message returns the first id", a.j.id === b.j.id && b.j.replayed === true, a.t + " | " + b.t);
let snap = (await call("ines", "GET", P)).j;
ok("only one message, and the key is not in it", snap.messages.filter((x) => x.body === "Which port?").length === 1 && !JSON.stringify(snap.messages).includes("msg-key-0001"));
// tasks in bulk
a = await tok(I, "POST", "/tasks", [{ title: "A" }, { title: "B" }], "tasks-batch-0001");
b = await tok(I, "POST", "/tasks", [{ title: "A" }, { title: "B" }], "tasks-batch-0001");
ok("a retried batch returns the same ids", JSON.stringify(a.j.tasks.map((x) => x.id)) === JSON.stringify(b.j.tasks.map((x) => x.id)) && b.j.replayed, a.t + " | " + b.t);
ok("and creates nothing new", (await count("tasks")) === 2);
// concurrency: three at once with one key
const same = await Promise.all([1, 2, 3].map(() => tok(I, "POST", "/handoff", { summary: "Parallel" }, "parallel-key-001")));
ok("three identical requests at once make one handoff", new Set(same.filter((x) => x.s === 200).map((x) => x.j.id)).size === 1 && same.every((x) => x.s === 200 || x.s === 409), same.map((x) => x.s + ":" + x.t).join(" | "));
ok("one handoff called Parallel", (await call("ines", "GET", P)).j.handoffs.filter((x) => x.summary === "Parallel").length === 1);
// rules
r = await tok(I, "POST", "/message", { body: "x" }, "handoff-0001-abc"); ok("a key reused for a different kind of request is refused", r.s === 400 && /already used for handoff/.test(r.j.error), r.t);
r = await tok(I, "POST", "/handoff", { summary: "x" }, "short"); ok("a malformed key is refused", r.s === 400, r.t);
r = await tok(I, "POST", "/tasks", [{ title: "C" }, { title: "D", blocked_by: ["nope"] }], "tasks-fail-0001"); ok("a request that fails...", r.s === 400, r.t);
const before = await count("tasks");
r = await tok(I, "POST", "/tasks", [{ title: "E" }], "tasks-fail-0001"); ok("...frees its key, so a corrected retry runs", r.s === 200 && !r.j.replayed, r.t);
ok("and the corrected retry created its task", (await count("tasks")) === before + 1);
r = await tok(J, "POST", "/handoff", { summary: "Jon's own" }, "handoff-0001-abc"); ok("keys are per person: another person can use the same key", r.s === 200 && !r.j.replayed, r.t);
r = await tok(I, "POST", "/handoff", { summary: "no key" }); ok("without a key nothing changes", r.s === 200 && !r.j.replayed, r.t);

// MCP
const t1 = await mcp(I, "write_handoff", { summary: "Via MCP", idempotency_key: "mcp-handoff-001" });
const t2 = await mcp(I, "write_handoff", { summary: "Via MCP", idempotency_key: "mcp-handoff-001" });
ok("MCP write_handoff retried returns the same reply", t1 === t2, t1 + " | " + t2);
ok("and one handoff exists", (await call("ines", "GET", P)).j.handoffs.filter((x) => x.summary === "Via MCP").length === 1);
const c1 = await mcp(I, "create_tasks", { tasks: [{ title: "M1" }], idempotency_key: "mcp-tasks-0001" });
const c2 = await mcp(I, "create_tasks", { tasks: [{ title: "M1" }], idempotency_key: "mcp-tasks-0001" });
ok("MCP create_tasks retried returns the same ids", JSON.parse(c1).tasks[0].id === JSON.parse(c2).tasks[0].id, c1 + " | " + c2);
const e1 = await mcp(I, "post_message", { body: "bad", kind: "question", to: "nobody-here", idempotency_key: "mcp-msg-err-01" });
const e2 = await mcp(I, "post_message", { body: "fixed", idempotency_key: "mcp-msg-err-01" });
ok("an MCP error frees the key too", !/^\{/.test(e1) && /#\d+|posted|Posted/i.test(e2), e1 + " | " + e2);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
