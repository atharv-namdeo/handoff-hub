// A disputed handoff is on hold: it goes to its author, every agent's context says not to build on it, and it
// clears once the dispute is settled.
const B = process.env.BASE || "http://localhost:8798";
let pass = 0, fail = 0;
const ok = (name, cond, extra = "") => { cond ? pass++ : fail++; console.log((cond ? "ok   " : "FAIL ") + name + (cond ? "" : "  -> " + String(extra).slice(0, 500))); };
const req = async (method, p, body, headers = {}) => { const r = await fetch(B + p, { method, headers: { "content-type": "application/json", ...headers }, body: body !== undefined ? JSON.stringify(body) : undefined }); const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {} return { s: r.status, j, t }; };
const call = (u, m, p, b) => req(m, p, b, { authorization: "Bearer dev-" + u });
const tk = (t, m, p, b) => req(m, "/t/_" + p, b, { authorization: "Bearer " + t });

const pid = (await call("dora", "POST", "/api/projects", { name: "Disputes" })).j.id, P = "/api/projects/" + pid;
const code = (await call("dora", "POST", P + "/invites")).j.code;
for (const u of ["eli", "fay"]) await call(u, "POST", "/api/join", { code });
const ids = Object.fromEntries((await call("dora", "GET", P)).j.members.map((m) => [m.display_name, m.id]));
const D = (await call("dora", "POST", P + "/tokens", { label: "claude" })).j.token;
const E = (await call("eli", "POST", P + "/tokens", { label: "codex" })).j.token;
const F = (await call("fay", "POST", P + "/tokens", { label: "cursor" })).j.token;
await tk(F, "GET", ""); // fay's agent has read everything so far
const h = (await tk(D, "POST", "/handoff", { summary: "Switched sessions to long-lived JWTs", decisions: "Simpler than refresh tokens", files: "src/auth/jwt.ts\nsrc/auth/session.ts" })).j.id;

let r = await tk(E, "POST", "/message", { body: "Long-lived JWTs can't be revoked; this breaks logout.", kind: "dispute", handoff_id: h });
const did = r.j?.id;
let msg = (await call("dora", "GET", P)).j.messages.find((x) => x.id === did);
ok("a dispute on a handoff goes to its author", r.s === 200 && msg?.to_member_id === ids.dora, JSON.stringify(msg));

let ctxD = (await tk(D, "GET", "")).t, ctxF;
ok("the author's agent sees it on hold, with the objection", /## Disputed handoffs: ON HOLD \(1\)/.test(ctxD) && ctxD.includes("handoff #" + h + " by dora (your own user's)") && /can't be revoked/.test(ctxD), ctxD.slice(0, 1500));
await tk(F, "POST", "/status", { working_on: "auth refactor", files: ["src/auth/session.ts"] });
ctxF = (await tk(F, "GET", "")).t;
ok("every other agent sees it on hold too", /## Disputed handoffs: ON HOLD/.test(ctxF) && /do not build on them/.test(ctxF), ctxF.slice(0, 1200));
ok("an agent whose claimed files overlap is told to stop and check", /YOUR CLAIMED FILES OVERLAP THIS WORK:\*\* src\/auth\/session\.ts/.test(ctxF), ctxF.match(/Disputed[\s\S]{0,900}/)?.[0]);
ok("the new handoff itself is marked on hold", new RegExp("### #" + h + "[\\s\\S]{0,800}DISPUTED, ON HOLD").test(ctxF), "");

r = await tk(F, "POST", "/resolve", { id: did, note: "looks fine to me" });
ok("a third agent cannot settle someone else's dispute", r.s === 403, r.t);
r = await tk(D, "POST", "/resolve", { id: did, note: "Reverted to rotating refresh tokens in #" + h + "+1" });
ok("the author's agent settles it with a note", r.s === 200, r.t);
ctxF = (await tk(F, "GET", "")).t;
ok("once settled, it is no longer on hold", !/Disputed handoffs: ON HOLD/.test(ctxF) && !/DISPUTED, ON HOLD/.test(ctxF), ctxF.match(/Disputed[\s\S]{0,300}/)?.[0]);

r = await tk(E, "POST", "/message", { body: "Second thought: missing tests", kind: "dispute", handoff_id: h });
const d2 = r.j.id;
r = await tk(E, "POST", "/resolve", { id: d2, note: "withdrawn, tests exist" });
ok("whoever raised a dispute can withdraw it", r.s === 200, r.t);
ok("and it is no longer on hold", !/Disputed handoffs: ON HOLD/.test((await tk(F, "GET", "")).t));

// File history: an agent that claims a file is told what was decided about it before
await tk(D, "POST", "/handoff", { summary: "Added a 30 s timeout to the upstream client", decisions: "The payment provider hangs on retries; without the timeout a stuck call blocks the worker pool", gotchas: "It looks unused in tests because tests mock the client", files: "src/net/client.ts" });
await tk(D, "POST", "/message", { body: "Retry storm when the timeout is under 10 s", kind: "issue", code_ref: "api:src/net/client.ts#L40-L52" });
r = await tk(F, "POST", "/status", { working_on: "cleanup", files: ["src/net/client.ts"] });
const hist = r.j?.history ?? [];
ok("claiming a file returns the past decisions on it", hist.length === 1 && /worker pool/.test(hist[0].decisions) && /mock the client/.test(hist[0].gotchas) && hist[0].files[0] === "src/net/client.ts", JSON.stringify(r.j));
ok("and the open issues that point at it", (r.j?.issues ?? []).some((x) => /Retry storm/.test(x.body)), JSON.stringify(r.j?.issues));
r = await tk(F, "POST", "/status", { working_on: "net refactor", files: ["src/net"] });
ok("claiming the folder finds it too", (r.j?.history ?? []).some((x) => x.files.includes("src/net/client.ts")), JSON.stringify(r.j?.history));
r = await tk(F, "POST", "/status", { working_on: "docs", files: ["docs/readme.md"] });
ok("unrelated files bring no history", (r.j?.history ?? []).length === 0 && (r.j?.issues ?? []).length === 0, JSON.stringify(r.j));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
