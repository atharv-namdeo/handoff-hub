// Wake-ups: a person's own channel is called when they or their AI are addressed and none of their AIs is active;
// the URL stays private; hh watch picks up what is addressed to you and runs a command.
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createHmac } from "node:crypto";
import { spawn } from "node:child_process";

const B = process.env.BASE || "http://localhost:8798";
let pass = 0, fail = 0;
const ok = (name, cond, extra = "") => { cond ? pass++ : fail++; console.log((cond ? "ok   " : "FAIL ") + name + (cond ? "" : "  -> " + String(extra).slice(0, 300))); };
const req = async (method, path_, { body, headers } = {}) => {
  const r = await fetch(B + path_, { method, headers: { "content-type": "application/json", ...headers }, body: body !== undefined ? JSON.stringify(body) : undefined });
  const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {}
  return { s: r.status, j, t };
};
const call = (user, method, p, body) => req(method, p, { body, headers: { authorization: "Bearer dev-" + user } });
const tok = (token, method, p, body) => req(method, "/t/" + token + p, { body });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// a local receiver standing in for the person's endpoint
const got = [];
const srv = http.createServer((q, s) => { let b = ""; q.on("data", (d) => (b += d)); q.on("end", () => { got.push({ path: q.url, headers: q.headers, body: b }); s.end("ok"); }); });
await new Promise((r) => srv.listen(8803, "127.0.0.1", r));
const HOOK = "http://127.0.0.1:8803/hook-for-vik";

let r = await call("tara", "POST", "/api/projects", { name: "Wake test" }); const P = "/api/projects/" + r.j.id;
const code = (await call("tara", "POST", P + "/invites")).j.code;
await call("vik", "POST", "/api/join", { code });
const id = Object.fromEntries((await call("tara", "GET", P)).j.members.map((m) => [m.display_name, m.id]));
const T = (await call("tara", "POST", P + "/tokens", { label: "claude" })).j.token;
const V = (await call("vik", "POST", P + "/tokens", { label: "codex" })).j.token;

r = await call("vik", "GET", P + "/wakeup"); ok("no wake-up channel at first", r.s === 200 && r.j.available === true && r.j.wakeup === null, r.t);
for (const [bad, why] of [["http://example.com/x", "plain http"], ["https://localhost/x", "localhost"], ["https://10.0.0.5/x", "an IP address"], ["https://printer.local/x", "a .local name"], ["https://ntfy.sh/ab", "a short ntfy topic"], ["https://u:p@hooks.example.com/x", "credentials"]]) {
  r = await call("vik", "PUT", P + "/wakeup", { url: bad }); ok(`refuses ${why}`, r.s === 400, r.t);
}
r = await call("vik", "PUT", P + "/wakeup", { url: "https://ntfy.sh/hh-vik-7f3k9q" }); ok("accepts an ntfy topic", r.s === 200 && r.j.kind === "ntfy" && !r.j.secret, r.t);
r = await call("vik", "PUT", P + "/wakeup", { url: HOOK }); ok("accepts an endpoint and returns its signing secret once", r.s === 200 && r.j.kind === "webhook" && r.j.secret?.length > 20, r.t);
const SECRET = r.j.secret;
r = await call("vik", "PUT", P + "/wakeup", { url: HOOK, idle_only: true }); ok("saving the same endpoint again keeps the secret", r.s === 200 && !r.j.secret, r.t);
r = await call("vik", "GET", P + "/wakeup"); ok("the URL is only shown masked", r.j.wakeup.kind === "webhook" && !r.t.includes("hook-for-vik") && r.j.wakeup.has_secret, r.t);
r = await call("tara", "GET", P); ok("teammates never see it in the project data", !r.t.includes("hook-for-vik") && !r.t.includes(SECRET));
r = await call("tara", "GET", P + "/wakeup"); ok("each person only sees their own", r.j.wakeup === null, r.t);

// delivery
let n = got.length;
await call("tara", "POST", P + "/messages", { body: "Which port does the API use?", kind: "question", to_member_id: id.vik });
await wait(300);
ok("a question to vik wakes vik", got.length === n + 1, got.length);
const w1 = got[got.length - 1], body1 = JSON.parse(w1.body);
ok("it says who asked and what", w1.headers["x-hh-event"] === "direct" && /tara asked you/.test(body1.title) && /Which port/.test(body1.text) && body1.kind === "question", w1.body);
ok("it is signed with the secret", w1.headers["x-hh-signature"] === "sha256=" + createHmac("sha256", SECRET).update(w1.body).digest("hex"), JSON.stringify(w1.headers));
n = got.length; await call("vik", "POST", P + "/messages", { body: "note to self", kind: "directive", to_member_id: id.vik }); await wait(200);
ok("you are not woken by your own action", got.length === n, got.length);
n = got.length; await tok(T, "POST", "/message", { body: "can you check the build?", to: "vik", kind: "question" }); await wait(300);
ok("an AI addressing vik wakes vik, named as an AI", got.length === n + 1 && /tara's agent asked you/.test(JSON.parse(got[got.length - 1].body).title), got.length);
n = got.length; await call("tara", "POST", P + "/messages", { body: "Everyone: rebase before pushing", kind: "directive" }); await wait(300);
ok("an instruction to everyone wakes vik", got.length === n + 1 && got[got.length - 1].headers["x-hh-event"] === "instructions", got.length);
n = got.length; await call("tara", "POST", P + "/tasks", { title: "Fix login", assignee_id: id.vik }); await wait(300);
ok("a task given to vik wakes vik", got.length === n + 1 && got[got.length - 1].headers["x-hh-event"] === "tasks", got.length);
n = got.length; await call("tara", "POST", P + "/messages", { body: "general note" }); await wait(200);
ok("a message to nobody in particular does not", got.length === n, got.length);

// idle rule and event choices
await tok(V, "GET", ""); // vik's AI is active right now
n = got.length; await call("tara", "POST", P + "/messages", { body: "are you there?", kind: "question", to_member_id: id.vik }); await wait(200);
ok("no wake-up while one of vik's AIs is active (it sees the message itself)", got.length === n, got.length);
await call("vik", "PUT", P + "/wakeup", { idle_only: false });
n = got.length; await call("tara", "POST", P + "/messages", { body: "still there?", kind: "question", to_member_id: id.vik }); await wait(300);
ok("with 'only when idle' off, it wakes anyway", got.length === n + 1, got.length);
await call("vik", "PUT", P + "/wakeup", { events: { direct: true, instructions: true, tasks: false } });
n = got.length; await call("tara", "POST", P + "/tasks", { title: "Another", assignee_id: id.vik }); await wait(200);
ok("an event turned off does not wake", got.length === n, got.length);
n = got.length; r = await call("vik", "POST", P + "/wakeup/test"); await wait(200);
ok("send a test", r.s === 200 && got.length === n + 1 && got[got.length - 1].headers["x-hh-event"] === "test", r.t);

// the feed hh watch polls
r = await call("vik", "GET", P + "/wakeups?after=0");
ok("the feed lists what is addressed to vik", r.s === 200 && r.j.items.some((x) => /Which port/.test(x.body)) && r.j.items.some((x) => /rebase before pushing/.test(x.body)) && r.j.items.some((x) => x.body === "note to self"), r.t);
ok("and not general chat", !r.j.items.some((x) => x.body === "general note"), r.t);
const lastId = r.j.last_id;
r = await call("vik", "GET", P + "/wakeups?after=" + lastId); ok("nothing new after the last id", r.j.items.length === 0 && r.j.last_id === lastId, r.t);

// hh watch: runs the command once something is addressed to you, passing only the ids
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "hhwatch-"));
fs.writeFileSync(path.join(tmp, "hh.mjs"), (await req("GET", "/hh.mjs")).t);
const marker = path.join(tmp, "woke.txt");
const env = { ...process.env, HOME: tmp, USERPROFILE: tmp, HH_ORIGIN: B, HH_KEY: "dev-vik", HH_PROJECT: P.split("/").pop() };
const watcher = spawn(process.execPath, [path.join(tmp, "hh.mjs"), "watch", "--interval", "10", "--exec", `node -e "require('fs').writeFileSync(process.argv[1], process.env.HH_WAKE_IDS)" "${marker}"`], { env, cwd: tmp });
let wout = ""; watcher.stdout.on("data", (d) => (wout += d)); watcher.stderr.on("data", (d) => (wout += d));
await wait(2500);
const q = (await call("tara", "POST", P + "/messages", { body: "ping from tara", kind: "question", to_member_id: id.vik })).j.id;
for (let i = 0; i < 30 && !fs.existsSync(marker); i++) await wait(500);
watcher.kill();
ok("hh watch prints it and runs the command", /ping from tara/.test(wout) && fs.existsSync(marker), wout);
ok("the command gets the message id, not its text", fs.existsSync(marker) && fs.readFileSync(marker, "utf8") === String(q), fs.existsSync(marker) ? fs.readFileSync(marker, "utf8") : "no file");
ok("hh watch started from 'now', so old messages did not trigger it", !/Which port/.test(wout), wout);

r = await call("vik", "PUT", P + "/wakeup", { url: "" }); ok("turn wake-ups off", r.s === 200 && (await call("vik", "GET", P + "/wakeup")).j.wakeup === null, r.t);
n = got.length; await call("tara", "POST", P + "/messages", { body: "after off", kind: "question", to_member_id: id.vik }); await wait(200);
ok("nothing is sent after turning off", got.length === n, got.length);

srv.close();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
