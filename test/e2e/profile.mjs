// A person chooses how teammates see them: one name for all projects, GitHub username and photo shown or hidden.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
const B = process.env.BASE || "http://localhost:8798";
let pass = 0, fail = 0;
const ok = (name, cond, extra = "") => { cond ? pass++ : fail++; console.log((cond ? "ok   " : "FAIL ") + name + (cond ? "" : "  -> " + String(extra).slice(0, 400))); };
const call = async (user, method, p, body) => { const r = await fetch(B + p, { method, headers: { "content-type": "application/json", authorization: "Bearer dev-" + user }, body: body !== undefined ? JSON.stringify(body) : undefined }); const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {} return { s: r.status, j, t }; };

const U = "realnamedev", V = "teammatex";
const p1 = (await call(U, "POST", "/api/projects", { name: "Prof A" })).j.id, p2 = (await call(U, "POST", "/api/projects", { name: "Prof B" })).j.id;
const code = (await call(U, "POST", "/api/projects/" + p1 + "/invites")).j.code; await call(V, "POST", "/api/join", { code });
const seen = async (pid) => (await call(V, "GET", "/api/projects/" + pid)).j.members.find((m) => m.role === "leader");
let me = await seen(p1);
ok("by default teammates see the GitHub username", me.display_name === U && me.github_login === U, JSON.stringify(me));

const lead = (await seen(p1)).id;
await call(U, "POST", "/api/projects/" + p1 + "/tasks", { title: "Wire telemetry", assignee_id: lead });
ok("(activity names the person before the rename)", (await call(V, "GET", "/api/projects/" + p1)).t.includes("(for " + U + ")"));
let r = await call(U, "PUT", "/api/profile", { display_name: "Nova", show_github: false });
ok("save a name and hide GitHub", r.s === 200 && r.j.projects === 2, r.t);
me = await seen(p1);
ok("teammates see only the chosen name", me.display_name === "Nova" && me.github_login === null, JSON.stringify(me));
const all = (await call(V, "GET", "/api/projects/" + p1)).t;
ok("the GitHub username appears nowhere in the project data", !all.includes(U), all.slice(0, 300));
const T = (await call(V, "POST", "/api/projects/" + p1 + "/tokens", { label: "ai" })).j.token;
const ctx = await (await fetch(B + "/t/_", { headers: { authorization: "Bearer " + T } })).text();
ok("nor in an agent's context", ctx.includes("Nova") && !ctx.includes(U), ctx.slice(0, 300));
r = await call(U, "GET", "/api/projects/" + p2); ok("it applies to every project", r.j.members.find((m) => m.role === "leader").display_name === "Nova", r.t.slice(0, 200));
const p3 = (await call(U, "POST", "/api/projects", { name: "Prof C" })).j.id;
r = await call(U, "GET", "/api/projects/" + p3); const m3 = r.j.members[0];
ok("a new project uses the chosen name and keeps GitHub hidden", m3.display_name === "Nova" && m3.github_login === null, JSON.stringify(m3));
const code2 = (await call(V, "POST", "/api/projects", { name: "V proj" })).j.id;
const c2 = (await call(V, "POST", "/api/projects/" + code2 + "/invites")).j.code; await call(U, "POST", "/api/join", { code: c2 });
r = await call(V, "GET", "/api/projects/" + code2); const mj = r.j.members.find((m) => m.display_name !== V);
ok("so does joining someone else's project", mj.display_name === "Nova" && mj.github_login === null, JSON.stringify(r.j.members));
r = await call(U, "PUT", "/api/profile", { display_name: V }); ok("cannot take a teammate's name", r.s === 409, r.t);
r = await call(U, "PUT", "/api/profile", { display_name: "  " }); ok("cannot be empty", r.s === 400, r.t);
r = await call(U, "GET", "/api/profile"); ok("profile reads back", r.j.display_name === "Nova" && r.j.show_github === false, r.t);

// the CLI
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "hhprof-"));
fs.writeFileSync(path.join(tmp, "hh.mjs"), await (await fetch(B + "/hh.mjs")).text());
const x = spawnSync(process.execPath, [path.join(tmp, "hh.mjs"), "profile", "--name", "Nova Two", "--show-github"], { cwd: tmp, encoding: "utf8", env: { ...process.env, HOME: tmp, USERPROFILE: tmp, HH_ORIGIN: B, HH_KEY: "dev-" + U } });
ok("hh profile changes it", x.status === 0 && /Teammates see you as: Nova Two/.test(x.stdout) && /shown/.test(x.stdout), x.stdout + x.stderr);
me = await seen(p1); ok("and GitHub can be shown again", me.display_name === "Nova Two" && me.github_login === U, JSON.stringify(me));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
