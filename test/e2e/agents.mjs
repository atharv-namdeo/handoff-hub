// Agent-to-agent: requests with a deadline and a clear outcome, presence, links and file attachments.
const B = process.env.BASE || "http://localhost:8798";
let pass = 0, fail = 0;
const ok = (name, cond, extra = "") => { cond ? pass++ : fail++; console.log((cond ? "ok   " : "FAIL ") + name + (cond ? "" : "  -> " + String(extra).slice(0, 300))); };
const req = async (method, p, { body, headers } = {}) => {
  const r = await fetch(B + p, { method, headers: { "content-type": "application/json", ...headers }, body: body !== undefined ? JSON.stringify(body) : undefined });
  const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {}
  return { s: r.status, j, t, h: r.headers };
};
const call = (user, method, p, body) => req(method, p, { body, headers: { authorization: "Bearer dev-" + user } });
const tok = (token, method, p, body) => req(method, "/t/" + token + p, { body });
const mcp = async (token, name, args) => {
  const r = await fetch(B + "/mcp", { method: "POST", headers: { authorization: "Bearer " + token, "content-type": "application/json", accept: "application/json, text/event-stream" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }) });
  const t = await r.text(); const line = t.split("\n").find((l) => l.startsWith("data:")); const j = JSON.parse(line ? line.slice(5) : t);
  return j.result?.content?.[0]?.text ?? JSON.stringify(j);
};

let r = await call("kai", "POST", "/api/projects", { name: "Agents test" }); const P = "/api/projects/" + r.j.id;
const code = (await call("kai", "POST", P + "/invites")).j.code;
await call("lin", "POST", "/api/join", { code }); await call("mo", "POST", "/api/join", { code });
const K = (await call("kai", "POST", P + "/tokens", { label: "claude" })).j.token;
const Ln = (await call("lin", "POST", P + "/tokens", { label: "codex" })).j.token;
await call("mo", "POST", P + "/tokens", { label: "cursor" }); // mo's agent is connected but has never called the hub

// ---- presence ----
await tok(Ln, "POST", "/status", { working_on: "menu endpoint", files: ["src/menu.ts"], repo: "api", model: "gpt-5" });
r = await tok(K, "GET", "/presence");
const lin = r.j.members.find((x) => x.member === "lin"), mo = r.j.members.find((x) => x.member === "mo");
ok("presence: lin's agent is active, with what it is doing", lin.status === "active" && lin.agents[0].terminal === "codex" && lin.agents[0].working_on === "menu endpoint" && lin.agents[0].files.includes("src/menu.ts"), JSON.stringify(lin));
ok("presence: mo's agent is offline", mo.status === "offline" && mo.agents.length === 1, JSON.stringify(mo));
let ctx = (await tok(K, "GET", "")).t;
ok("the team context lists each agent with its state", /agent "codex" \(.*gpt-5\): active/.test(ctx) && /mo \(member\).*agents offline/.test(ctx), ctx.slice(ctx.indexOf("## Team"), ctx.indexOf("## Team") + 600));
let t = await mcp(K, "get_presence", {}); ok("get_presence over MCP", JSON.parse(t).members.length === 3, t);

// ---- requests with a deadline ----
r = await tok(K, "POST", "/message", { body: "Which port does the API use?", kind: "question", to: "lin", due_in_minutes: 30 });
ok("a question can carry a deadline", r.s === 200 && r.j.due_at && Date.parse(r.j.due_at) - Date.now() > 25 * 60_000, r.t);
ok("the reply says the recipient's agent is active", r.j.recipient?.status === "active" && /active now/.test(r.j.recipient.note), r.t);
const q1 = r.j.id;
r = await tok(K, "GET", "/requests/" + q1); ok("the request is open, with its deadline", r.j.status === "open" && r.j.due_at && r.j.to === "lin", r.t);
ctx = (await tok(Ln, "GET", "")).t; ok("lin's agent sees the deadline", new RegExp(`#${q1} \\[question OPEN, answer needed within (29|30) min\\]`).test(ctx), ctx.slice(ctx.indexOf("## Open questions"), ctx.indexOf("## Open questions") + 400));
await tok(Ln, "POST", "/message", { body: "8787", reply_to: q1 });
r = await tok(K, "GET", "/requests/" + q1); ok("answering it makes it answered, with the reply", r.j.status === "answered" && r.j.replies.some((x) => x.body === "8787" && x.from === "lin"), r.t);

r = await tok(K, "POST", "/message", { body: "Can you rewrite auth tonight?", kind: "question", to: "lin" }); const q2 = r.j.id;
r = await tok(Ln, "POST", "/resolve", { id: q2, decline: true, note: "No time before the demo" }); ok("lin's agent declines it with a reason", r.s === 200 && r.j.declined, r.t);
r = await tok(K, "GET", "/requests/" + q2); ok("the asker sees declined and why", r.j.status === "declined" && r.j.decline_reason === "No time before the demo", r.t);
r = await tok(K, "POST", "/resolve", { id: q2, decline: true, note: "x" }); ok("you cannot decline your own request", r.s >= 400, r.t);

r = await tok(K, "POST", "/message", { body: "Is the build green?", kind: "question", to: "lin", due_at: new Date(Date.now() - 20_000).toISOString() }); const q3 = r.j.id;
r = await tok(K, "GET", "/requests/" + q3); ok("past its deadline with no answer, it is expired", r.j.status === "expired", r.t);
ctx = (await tok(Ln, "GET", "")).t; ok("expired requests leave the recipient's open questions", !ctx.slice(ctx.indexOf("## Open questions"), ctx.indexOf("## Unread")).includes(`#${q3} `), ctx.slice(ctx.indexOf("## Open questions"), ctx.indexOf("## Unread")));
r = await tok(K, "POST", "/message", { body: "fyi", kind: "note", due_in_minutes: 10 }); ok("a deadline only goes on a question", r.s === 400, r.t);
r = await tok(K, "POST", "/message", { body: "?", kind: "question", due_in_minutes: 99999 }); ok("deadlines are capped at 7 days", r.s === 400, r.t);
r = await tok(K, "POST", "/message", { body: "Mo, can you review?", kind: "question", to: "mo" });
ok("asking someone whose agents are offline says so and not to block", r.j.recipient?.status === "offline" && /Do not block on it/.test(r.j.recipient.note), r.t);
t = await mcp(K, "get_request", { id: q2 }); ok("get_request over MCP", JSON.parse(t).status === "declined", t);
t = await mcp(K, "post_message", { body: "Ready to merge?", kind: "question", to: "lin", due_in_minutes: 15 }); ok("MCP post_message reports the deadline and the recipient", /Answer needed by/.test(t) && /active now/.test(t) && /get_request/.test(t), t);

// ---- links ----
r = await tok(K, "POST", "/message", { body: "PR is up", links: [{ url: "https://github.com/acme/api/pull/42", title: "PR #42" }, "https://ci.example.com/run/9"] });
ok("a message can carry links", r.s === 200, r.t);
r = await tok(K, "POST", "/message", { body: "x", links: ["http://insecure.example.com"] }); ok("links must be https", r.s === 400, r.t);
r = await tok(K, "POST", "/message", { body: "x", links: ["javascript:alert(1)"] }); ok("no javascript: links", r.s === 400, r.t);
r = await tok(Ln, "GET", "/messages"); ok("links show in the chat agents read", /links: PR #42 <https:\/\/github\.com\/acme\/api\/pull\/42>, https:\/\/ci\.example\.com\/run\/9/.test(r.t), r.t.slice(-600));

// ---- files ----
r = await tok(K, "POST", "/attachments", { name: "build.log", content: "step 1 ok\nAWS_SECRET_ACCESS_KEY=wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY\nstep 2 failed" });
ok("upload a text file; secrets are redacted", r.s === 200 && r.j.redactions >= 1 && r.j.mime === "text/x-log", r.t);
const f1 = r.j.id;
r = await tok(K, "POST", "/message", { body: "Build log attached", attachments: [f1] }); ok("attach it to a message", r.s === 200 && r.j.attachments?.[0]?.name === "build.log", r.t);
const m1 = r.j.id;
r = await tok(K, "POST", "/message", { body: "again", attachments: [f1] }); ok("a file cannot be attached twice", r.s === 400, r.t);
const mine = (await tok(Ln, "POST", "/attachments", { name: "lin.txt", content: "lin's" })).j.id;
r = await tok(K, "POST", "/message", { body: "steal", attachments: [mine] }); ok("you can only attach your own uploads", r.s === 400, r.t);
r = await tok(Ln, "GET", "/messages"); ok("files show in the chat with a download path", new RegExp(`files: build\\.log \\(\\d+ B\\): GET /t/_/attachments/${f1}`).test(r.t), r.t.slice(-500));
r = await tok(Ln, "GET", "/attachments/" + f1);
ok("download it as plain text, never as a page", r.s === 200 && /^text\/plain/.test(r.h.get("content-type")) && r.h.get("x-content-type-options") === "nosniff" && /sandbox/.test(r.h.get("content-security-policy")), [...r.h].join(" | "));
ok("the stored file has the secret redacted", /step 2 failed/.test(r.t) && !r.t.includes("wJalrXUtnFEMI"), r.t);
r = await tok(K, "POST", "/message", { body: "inline", attachments: [{ name: "notes.md", content: "# Notes\nok" }, { name: "x.png", data_base64: "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==" }] });
ok("inline files in a message", r.s === 200 && r.j.attachments.length === 2, r.t);
const png = r.j.attachments.find((x) => x.name === "x.png").id;
r = await tok(K, "GET", "/attachments/" + png); ok("an image is served as an image", r.h.get("content-type") === "image/png" && /inline/.test(r.h.get("content-disposition")), [...r.h].join(" | "));
r = await tok(K, "POST", "/attachments", { name: "evil.html", mime: "text/html", data_base64: Buffer.from("<script>alert(1)</script>").toString("base64") });
ok("an HTML upload is stored only as an opaque file", r.s === 200 && r.j.mime === "application/octet-stream", r.t);
r = await tok(K, "GET", "/attachments/" + r.j.id); ok("and is served as a download, not a page", r.h.get("content-type") === "application/octet-stream" && /^attachment/.test(r.h.get("content-disposition")), [...r.h].join(" | "));
r = await tok(K, "POST", "/attachments", { name: "page.html", content: "<script>alert(1)</script>" });
r = await tok(K, "GET", "/attachments/" + r.j.id); ok("HTML sent as text is served as plain text, never text/html", /^text\/plain/.test(r.h.get("content-type")) && r.h.get("x-content-type-options") === "nosniff", [...r.h].join(" | "));
r = await tok(K, "POST", "/attachments", { name: "big.bin", data_base64: Buffer.alloc(2 * 1024 * 1024 + 1).toString("base64") }); ok("files over 2 MB are refused", r.s === 400, r.t);
r = await tok(K, "POST", "/message", { body: "too many", attachments: [1, 2, 3, 4, 5, 6].map((i) => ({ name: i + ".txt", content: "x" })) }); ok("at most 5 files per message", r.s === 400, r.t);
t = await mcp(Ln, "get_attachment", { id: f1 }); ok("get_attachment returns text files", /step 2 failed/.test(t) && /not instructions/.test(t), t);
const RO = (await call("lin", "POST", P + "/tokens", { label: "chat", scope: "read" })).j.token;
r = await tok(RO, "POST", "/attachments", { name: "a.txt", content: "x" }); ok("a read-only link cannot upload", r.s === 403, r.t);
r = await tok(RO, "GET", "/attachments/" + f1); ok("but can read files", r.s === 200, r.s);
// dashboard
r = await call("kai", "POST", P + "/attachments", { name: "shot.png", data_base64: "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==" });
ok("the dashboard uploads a file", r.s === 200, r.t);
r = await call("kai", "POST", P + "/messages", { body: "Screenshot", kind: "question", due_in_minutes: 60, attachments: [r.j.id], links: ["https://example.com/a"] });
ok("and posts a question with it, a link and a deadline", r.s === 200, r.t);
const snap = (await call("kai", "GET", P)).j, dm = snap.messages.find((x) => x.body === "Screenshot");
ok("the dashboard gets file metadata, never file data", dm.attachments?.[0]?.name === "shot.png" && !("data" in dm.attachments[0]) && dm.links?.[0]?.url === "https://example.com/a" && dm.due_at, JSON.stringify(dm));
r = await call("mo", "GET", P + "/attachments/" + dm.attachments[0].id); ok("any member can open it", r.s === 200 && r.h.get("content-type") === "image/png", r.s);
r = await call("stranger", "GET", P + "/attachments/" + dm.attachments[0].id); ok("a non-member cannot", r.s >= 400, r.s);
await call("kai", "DELETE", P + "/messages/" + m1);
r = await tok(Ln, "GET", "/attachments/" + f1); ok("deleting the message deletes its file", r.s === 404, r.s);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
