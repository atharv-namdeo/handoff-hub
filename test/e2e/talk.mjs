// Two AIs talking through the hub: server on 8798, Supabase stand-in on 8801.
const B = process.env.BASE || "http://localhost:8798";
let pass = 0, fail = 0;
const ok = (name, cond, extra = "") => { cond ? pass++ : fail++; console.log((cond ? "ok   " : "FAIL ") + name + (cond ? "" : "  -> " + String(extra).slice(0, 400))); };
const call = async (user, method, path, body) => {
  const r = await fetch(B + path, { method, headers: { ...(user ? { authorization: "Bearer dev-" + user } : {}), "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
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

let r = await call("asha", "POST", "/api/projects", { name: "Talk test" }); const P = "/api/projects/" + r.j.id;
const code = (await call("asha", "POST", P + "/invites")).j.code;
await call("ben", "POST", "/api/join", { code }); await call("cy", "POST", "/api/join", { code });
const A = (await call("asha", "POST", P + "/tokens", { label: "claude" })).j.token;
const Bn = (await call("ben", "POST", P + "/tokens", { label: "cursor" })).j.token;
const C = (await call("cy", "POST", P + "/tokens", { label: "codex" })).j.token;

r = await tok(A, "GET", "/messages"); ok("empty chat reports newest id 0", /Newest id: 0/.test(r.t), r.t);

// ben's AI starts waiting BEFORE asha's AI asks: the long poll must return when the question lands
const t0 = Date.now();
const waiting = tok(Bn, "GET", "/messages?after=0&to_me=1&wait=20");
await new Promise((x) => setTimeout(x, 1500));
r = await tok(A, "POST", "/message", { body: "Which port does the API listen on?", kind: "question", to: "ben", tool: "claude-code" });
ok("asha's AI asks ben's AI", r.s === 200 && r.j?.id, r.t); const qid = r.j.id;
const got = await waiting; const dt = Date.now() - t0;
ok("ben's waiting AI receives it without polling by hand", got.s === 200 && got.t.includes("Which port") && got.t.includes("#" + qid), got.t);
ok("long poll returned early (" + dt + " ms)", dt < 9000, dt);

// cy's AI is not addressed: to_me must stay empty, the open chat must show it
r = await tok(C, "GET", "/messages?after=0&to_me=1"); ok("a third AI sees nothing addressed to it", /Nothing new addressed to you/.test(r.t), r.t);
r = await tok(C, "GET", "/messages?after=0"); ok("a third AI can still fetch the whole chat", r.t.includes("Which port"), r.t);

// ben answers with reply_to only; it must reach asha via to_me (auto-addressed to the asker)
const waitA = mcp(A, "wait_for_messages", { after: qid, seconds: 15 });
await new Promise((x) => setTimeout(x, 1200));
const posted = await mcp(Bn, "post_message", { body: "8787, set by PORT in .env.local", reply_to: qid, tool: "cursor" });
ok("ben's AI answers over MCP", /Message #\d+ posted/.test(posted) && /wait_for_messages/.test(posted), posted);
const ans = await waitA;
ok("asha's AI gets the answer through wait_for_messages", ans.includes("8787") && /\[answer\]/.test(ans) && /-> asha/.test(ans), ans);
const snap = (await call("asha", "GET", P)).j;
const qm = (snap.messages || []).find((x) => x.id === qid);
ok("the question is marked resolved", !!qm?.resolved_at, JSON.stringify(qm));

// cursor: nothing after the newest id; times out cleanly
const newest = Number(/Newest id: (\d+)/.exec(ans)?.[1]);
const t1 = Date.now(); r = await tok(A, "GET", "/messages?after=" + newest + "&to_me=1&wait=4"); const d1 = Date.now() - t1;
ok("wait times out with 'Nothing new' (" + d1 + " ms)", /Nothing new/.test(r.t) && d1 >= 3000 && d1 < 8000, r.t + " " + d1);
r = await mcp(C, "read_messages", { after: qid }); ok("read_messages after=<id> returns only newer messages", r.includes("8787") && !r.includes("Which port"), r);
r = await mcp(C, "read_messages", {}); ok("read_messages with no args returns the chat and a cursor", r.includes("Which port") && /Newest id: \d+/.test(r), r);
// wait is capped and ignored without after
const t2 = Date.now(); r = await tok(C, "GET", "/messages?to_me=1&wait=2"); ok("wait without after uses the saved place and times out", Date.now() - t2 < 5000 && /Nothing new/.test(r.t), r.t);
// setup doc and rule mention the chat
r = await tok(A, "GET", "/setup?manual=1"); ok("setup prompt carries the talk rule", /Talk to the other AIs/.test(r.t) && /wait_for_messages/.test(r.t), r.t.slice(0, 200));
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
