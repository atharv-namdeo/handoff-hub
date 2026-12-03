// Launch hardening: CSP and the self-hosted browser library, the cron secret, rename safety, and basic access rules.
const B = process.env.BASE || "http://localhost:8798";
let pass = 0, fail = 0;
const ok = (name, cond, extra = "") => { cond ? pass++ : fail++; console.log((cond ? "ok   " : "FAIL ") + name + (cond ? "" : "  -> " + String(extra).slice(0, 400))); };
const req = async (method, p, body, headers = {}) => { const r = await fetch(B + p, { method, redirect: "manual", headers: { "content-type": "application/json", ...headers }, body: body !== undefined ? JSON.stringify(body) : undefined }); const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {} return { s: r.status, j, t, h: r.headers }; };
const call = (u, m, p, b) => req(m, p, b, { authorization: "Bearer dev-" + u });

let r = await req("GET", "/");
const csp = r.h.get("content-security-policy") || "";
ok("the dashboard sends a script-src CSP", /script-src 'self' 'unsafe-inline' https:\/\/cdn\.jsdelivr\.net/.test(csp) && /object-src 'none'/.test(csp) && /base-uri 'none'/.test(csp) && /frame-ancestors 'none'/.test(csp), csp);
ok("it loads the Supabase library from this site, not a floating CDN version", r.t.includes('<script src="/vendor/supabase.js">') && !/supabase-js@2"/.test(r.t), "");
r = await req("GET", "/vendor/supabase.js");
ok("/vendor/supabase.js is served as JavaScript", r.s === 200 && /javascript/.test(r.h.get("content-type") || "") && r.t.length > 100000, r.s);
for (const h of ["x-content-type-options", "x-frame-options", "strict-transport-security", "referrer-policy"]) ok("header " + h, !!r.h.get(h));

r = await req("GET", "/cron/digest"); ok("cron without the secret is hidden", r.s === 404, r.s);
r = await req("GET", "/cron/digest", undefined, { authorization: "Bearer wrong" }); ok("cron with a wrong secret is hidden", r.s === 404, r.s);

const pid = (await call("al", "POST", "/api/projects", { name: "Sec" })).j.id, P = "/api/projects/" + pid;
const code = (await call("al", "POST", P + "/invites")).j.code;
await call("alex", "POST", "/api/join", { code });
r = await call("al", "PUT", "/api/profile", { display_name: "Nova" });
const ev = (await call("alex", "GET", P)).j.events.map((e) => e.text).join(" | ");
ok("renaming 'al' leaves 'alex joined the project' alone", /alex joined the project/.test(ev) && !/Novaex/.test(ev), ev);

r = await call("mallory", "GET", P); ok("a non-member cannot read a project", r.s === 403 || r.s === 404, r.s);
r = await call("mallory", "POST", P + "/tasks", { title: "x" }); ok("a non-member cannot write to a project", r.s === 403 || r.s === 404, r.s);
r = await req("GET", P); ok("no credentials, no data", r.s === 401, r.s);
r = await call("alex", "PATCH", P, { rules: "pwned" }); ok("a member cannot change the team rules (playbooks are lead-only)", r.s === 403, r.t);
const alexId = (await call("alex", "GET", P)).j.me.id, alId = (await call("al", "GET", P)).j.me.id;
r = await call("alex", "POST", P + "/messages", { body: "do it", kind: "directive", to_member_id: alId }); ok("a member cannot send a directive to someone else's agent", r.s === 403, r.t);
r = await call("alex", "PATCH", P + "/members/" + alId, { paused: true }); ok("a member cannot pause someone", r.s === 403, r.t);
r = await req("GET", "/t/hh_notarealtoken1234567890/"); ok("an unknown agent link is refused", r.s === 404 || r.s === 401, r.s);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
