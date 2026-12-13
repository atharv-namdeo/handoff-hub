// UNLIMITED_USERS lifts the plan caps for those accounts and their projects; everyone else keeps them.
const B = process.env.BASE || "http://localhost:8798";
let pass = 0, fail = 0;
const ok = (name, cond, extra = "") => { cond ? pass++ : fail++; console.log((cond ? "ok   " : "FAIL ") + name + (cond ? "" : "  -> " + String(extra).slice(0, 300))); };
const call = async (u, m, p, b) => { const r = await fetch(B + p, { method: m, headers: { "content-type": "application/json", authorization: "Bearer dev-" + u }, body: b ? JSON.stringify(b) : undefined }); const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {} return { s: r.status, j, t }; };

let r, last;
for (let i = 1; i <= 7; i++) last = await call("vipuser", "POST", "/api/projects", { name: "VIP " + i });
ok("an unlimited user can create more than 5 projects", last.s === 200 && last.j.id, last.t);
for (let i = 1; i <= 6; i++) last = await call("plainuser", "POST", "/api/projects", { name: "Plain " + i });
ok("a normal user is still capped at 5", last.s === 403 && /5 projects/.test(last.t), last.t);

const vp = "/api/projects/" + (await call("vipuser", "GET", "/api/projects")).j[0].id;
for (let i = 1; i <= 10; i++) last = await call("vipuser", "POST", vp + "/tokens", { label: "agent " + i });
ok("an unlimited user can make more than 8 agent links", last.s === 200 && last.j.token, last.t);
const pp = "/api/projects/" + (await call("plainuser", "GET", "/api/projects")).j[0].id;
for (let i = 1; i <= 9; i++) last = await call("plainuser", "POST", pp + "/tokens", { label: "agent " + i });
ok("a normal user is still capped at 8 links", last.s === 403, last.t);

r = await call("vipuser", "GET", "/api/projects"); ok("the unlimited account sees all its projects", r.j.length === 7, r.j.length);
// a username that merely looks similar gets nothing
for (let i = 1; i <= 6; i++) last = await call("vipuserx", "POST", "/api/projects", { name: "X " + i });
ok("only the exact username is unlimited", last.s === 403, last.t);

// /admin shows whether the unlimited list matched real accounts
const lg = await fetch(B + "/admin/login", { method: "POST", redirect: "manual", headers: { "content-type": "application/x-www-form-urlencoded", "x-forwarded-for": "10.7.7.7" }, body: "password=test-admin-pass" });
const ck = (lg.headers.get("set-cookie") || "").split(";")[0];
const ad = await (await fetch(B + "/admin", { headers: { cookie: ck } })).text();
ok("/admin shows which unlimited usernames matched", /Unlimited accounts: 1 of 2 listed matched/.test(ad) && /not matched yet: someone-else/.test(ad), ad.match(/Unlimited accounts:[^<]*/)?.[0]);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
