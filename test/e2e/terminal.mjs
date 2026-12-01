// Terminal-only setup (/start, hh start, hh connect) and several agents live at once (hh crew, "Live now").
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";

const B = process.env.BASE || "http://localhost:8798";
let pass = 0, fail = 0;
const ok = (name, cond, extra = "") => { cond ? pass++ : fail++; console.log((cond ? "ok   " : "FAIL ") + name + (cond ? "" : "  -> " + String(extra).slice(0, 400))); };
const req = async (method, p, { body, headers } = {}) => {
  const r = await fetch(B + p, { method, headers: { "content-type": "application/json", ...headers }, body: body !== undefined ? JSON.stringify(body) : undefined });
  const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {}
  return { s: r.status, j, t };
};
const call = (user, method, p, body) => req(method, p, { body, headers: { authorization: "Bearer dev-" + user } });
const bearer = (token, p) => req("GET", "/t/_" + p, { headers: { authorization: "Bearer " + token } });

let r = await req("GET", "/start");
ok("/start is served without a token", r.s === 200 && /hh\.mjs start/.test(r.t) && /approve the code/.test(r.t) && /crew/.test(r.t) && /Never print/.test(r.t), r.t);

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "hhterm-"));
fs.writeFileSync(path.join(tmp, "hh.mjs"), (await req("GET", "/hh.mjs")).t);
const repo = path.join(tmp, "app"); fs.mkdirSync(repo);
const git = (dir, ...a) => execFileSync("git", a, { cwd: dir, encoding: "utf8", stdio: "pipe" }).trim();
git(repo, "init", "-q", "-b", "main"); git(repo, "config", "user.email", "t@example.com"); git(repo, "config", "user.name", "t");
fs.writeFileSync(path.join(repo, "README.md"), "# app\n"); git(repo, "add", "."); git(repo, "commit", "-qm", "init");
const env = { ...process.env, HOME: tmp, USERPROFILE: tmp, HH_ORIGIN: B, HH_KEY: "dev-mira", HH_NO_MCP: "1" };
const hh = (cwd, ...a) => spawnSync(process.execPath, [path.join(tmp, "hh.mjs"), ...a], { cwd, env, encoding: "utf8" });
const tokensOf = async (pid) => (await call("mira", "GET", "/api/projects/" + pid + "/tokens")).j;

// hh start: project + connect, previewed first
let x = hh(repo, "start", "Terminal Proj", "--tool", "claude-code", "--dry-run");
const cfg = () => JSON.parse(fs.readFileSync(path.join(tmp, ".handoff-hub.json"), "utf8"));
const pid = cfg().project;
ok("start --dry-run creates the project and previews the install", x.status === 0 && pid && /Step 3 of 3/.test(x.stdout) && /Preview only/.test(x.stdout) && !fs.existsSync(path.join(repo, ".handoff.local")), x.stdout + x.stderr);
const t1 = await tokensOf(pid);
ok("the preview made exactly one link", Array.isArray(t1) && t1.length === 1, JSON.stringify(t1));
x = hh(repo, "start", "Terminal Proj", "--tool", "claude-code");
ok("the real run with the same name reuses the project", /Using your existing project Terminal Proj/.test(x.stdout) && (await call("mira", "GET", "/api/projects")).j.filter((p) => p.name === "Terminal Proj").length === 1, x.stdout);
ok("start (for real) connects the folder", x.status === 0 && fs.existsSync(path.join(repo, ".handoff.local")) && /Done\./.test(x.stdout), x.stdout + x.stderr);
const t2 = await tokensOf(pid);
ok("the real run reused the previewed link", t2.length === 1, JSON.stringify(t2));
const all = x.stdout + x.stderr, TOKEN = fs.readFileSync(path.join(repo, ".handoff.local"), "utf8").trim();
ok("the token is never printed", TOKEN && !all.includes(TOKEN), all);
ok("AGENTS.md has the team rule", /Handoff/.test(fs.readFileSync(path.join(repo, "AGENTS.md"), "utf8")));
r = await bearer(TOKEN, ""); ok("the new token works", r.s === 200 && /Terminal Proj/.test(r.t), r.t);

// hh connect in another folder, personal
const repo2 = path.join(tmp, "web"); fs.mkdirSync(repo2); git(repo2, "init", "-q");
x = hh(repo2, "connect", "codex laptop", "--personal");
ok("connect --personal connects without touching shared files", x.status === 0 && fs.existsSync(path.join(repo2, ".handoff.local")) && !fs.existsSync(path.join(repo2, "AGENTS.md")), x.stdout + x.stderr);
x = hh(repo2, "connect", "--print", "spare");
ok("connect --print still shows the one-line installer", x.status === 0 && /install\.sh/.test(x.stdout), x.stdout);

// hh crew
const P = "/api/projects/" + pid;
const mk = async (title, extra = {}) => (await call("mira", "POST", P + "/tasks", { title, ...extra })).j.id;
const a = await mk("Add login form"), b = await mk("Write API docs; rm -rf / $(whoami)", { priority: "high" }), c = await mk("Deploy", { blocked_by: [a] });
x = hh(repo, "crew", "--max", "3", "--dry-run");
ok("crew --dry-run plans ready tasks only, high priority first", x.status === 0 && x.stdout.indexOf("#" + b) < x.stdout.indexOf("#" + a) && !x.stdout.includes("#" + c + " ") && /HH-\d+-write-api-docs-rm-rf-whoami/.test(x.stdout) && /Preview only/.test(x.stdout), x.stdout + x.stderr);
ok("and creates nothing", !fs.existsSync(path.join(tmp, "app-crew-" + a)) && (await tokensOf(pid)).length === 3, x.stdout);
const marks = path.join(tmp, "marks"); fs.mkdirSync(marks);
x = hh(repo, "crew", "--max", "2", "--exec", `node -e "require('fs').writeFileSync(require('path').join(process.argv[1], process.env.HH_CREW_LABEL), process.argv[2] + '|' + process.cwd())" "${marks}" "{prompt}"`);
ok("crew runs one agent per task", x.status === 0 && fs.readdirSync(marks).sort().join(",") === ["crew-" + a, "crew-" + b].sort().join(","), x.stdout + x.stderr);
const pa = fs.existsSync(path.join(marks, "crew-" + b)) ? fs.readFileSync(path.join(marks, "crew-" + b), "utf8") : "";
ok("each in its own worktree", pa.endsWith(path.join(tmp, "app-crew-" + b)) && git(path.join(tmp, "app-crew-" + b), "rev-parse", "--abbrev-ref", "HEAD").startsWith("HH-" + b + "-"), pa);
ok("the prompt names the task and the other agents, never the task title", /task is #\d+/.test(pa) && pa.includes("crew-" + a) && !pa.includes("rm -rf") && !pa.includes("whoami"), pa);
ok("output is prefixed per agent and summarized", /Crew finished/.test(x.stdout) && new RegExp("crew-" + a + " \\(task #" + a + "\\): done").test(x.stdout), x.stdout);
const toks = await tokensOf(pid);
ok("each crew agent got its own link", toks.filter((t) => /^crew-/.test(t.label)).length === 2, JSON.stringify(toks.map((t) => t.label)));
ok("each worktree is connected (personal)", fs.existsSync(path.join(tmp, "app-crew-" + a, ".handoff.local")) && !fs.readFileSync(path.join(tmp, "app-crew-" + a, ".git"), "utf8").includes("HANDOFF"));
r = await call("mira", "GET", P); const tk = r.j.tasks.find((t) => t.id === a);
ok("the tasks were claimed", tk.assignee_id === r.j.me.id, JSON.stringify(tk));

// Live now: crew-a sees crew-b working at the same time
const tokA = fs.readFileSync(path.join(tmp, "app-crew-" + a, ".handoff.local"), "utf8").trim();
const tokB = fs.readFileSync(path.join(tmp, "app-crew-" + b, ".handoff.local"), "utf8").trim();
await req("POST", "/t/_/status", { body: { working_on: "#" + b + " API docs", files: ["docs/api.md"] }, headers: { authorization: "Bearer " + tokB } });
r = await bearer(tokA, "");
ok("context shows the other live agents", /## Live now: \d+ other agents? working at the same time/.test(r.t) && r.t.includes("[crew-" + b + "]") && r.t.includes("docs/api.md") && /your own user's other terminal/.test(r.t), r.t.slice(0, 3000));
const liveSec = (r.t.split("## Live now")[1] || "").split("\n## ")[0];
ok("but not the reader itself", !liveSec.includes("[crew-" + a + "]"), liveSec);
ok("it says how to coordinate", /Coordinate live/.test(r.t));
const solo = (await call("zed", "POST", "/api/projects", { name: "Solo" })).j.id;
const ST = (await call("zed", "POST", "/api/projects/" + solo + "/tokens", { label: "only" })).j.token;
r = await bearer(ST, ""); ok("no Live now section when you are alone", r.s === 200 && !/## Live now/.test(r.t), r.t.slice(0, 500));

// CLI updates: an old copy hears about the new version once, and update replaces the file in place
const old = path.join(tmp, "old"); fs.mkdirSync(old);
const fresh = (await req("GET", "/hh.mjs")).t, ver = (await req("GET", "/cli/version")).j?.version;
ok("the hub reports the CLI version", /^[0-9a-f]{10}$/.test(ver) && fresh.includes('const CLI_VERSION = "' + ver + '"'), ver);
fs.writeFileSync(path.join(old, "hh.mjs"), fresh.replace('const CLI_VERSION = "' + ver + '"', 'const CLI_VERSION = "0000000000"'));
const envOld = { ...env, HOME: old, USERPROFILE: old };
let y = spawnSync(process.execPath, [path.join(old, "hh.mjs"), "projects"], { cwd: old, env: envOld, encoding: "utf8" });
ok("an old copy says a newer version is available, and still runs the command", y.status === 0 && /newer version is available. Run: node hh.mjs update/.test(y.stderr), y.stdout + y.stderr);
y = spawnSync(process.execPath, [path.join(old, "hh.mjs"), "update"], { cwd: old, env: envOld, encoding: "utf8" });
ok("update replaces the file with the current one", y.status === 0 && /0000000000 -> /.test(y.stdout) && fs.readFileSync(path.join(old, "hh.mjs"), "utf8") === fresh, y.stdout + y.stderr);
y = spawnSync(process.execPath, [path.join(old, "hh.mjs"), "projects"], { cwd: old, env: envOld, encoding: "utf8" });
ok("after updating, no notice", y.status === 0 && !/newer version/.test(y.stderr), y.stderr);
y = spawnSync(process.execPath, [path.join(old, "hh.mjs"), "update"], { cwd: old, env: envOld, encoding: "utf8" });
ok("updating again says it is up to date", /Already up to date/.test(y.stdout), y.stdout);

// Who-it's-for pages: public, one per audience, with the agent setup prompt
for (const w of ["hackathons", "agencies", "students", "open-source"]) {
  const r2 = await req("GET", "/for/" + w);
  ok("/for/" + w + " is served", r2.s === 200 && /<h1>/.test(r2.t) && r2.t.includes(B + "/start") && !/noindex/.test(r2.t), r2.s);
}
ok("an unknown audience is a 404", (await req("GET", "/for/nobody")).s === 404);

// Control room: a person messages one agent (terminal) directly; only that terminal is addressed
const tA = (await call("mira", "POST", "/api/projects/" + pid + "/tokens", { label: "crA" })).j.token;
const tB = (await call("mira", "POST", "/api/projects/" + pid + "/tokens", { label: "crB" })).j.token;
const lst = (await call("mira", "GET", "/api/projects/" + pid)).j.members[0].terminals;
const idA = lst.find((t) => t.label === "crA").id;
r = await call("mira", "POST", "/api/projects/" + pid + "/messages", { body: "only for crA: which port?", kind: "directive", to_member_id: lst.length && (await call("mira", "GET", "/api/projects/" + pid)).j.me.id, to_token_id: idA });
ok("message to one agent is accepted", r.s === 200 && r.j.id, r.t);
const ctxA = (await bearer(tA, "")).t, ctxB = (await bearer(tB, "")).t;
ok("that agent sees it", ctxA.includes("only for crA"), ctxA.slice(0, 400));
ok("the person's other agent does not", !ctxB.includes("only for crA"), "");

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
