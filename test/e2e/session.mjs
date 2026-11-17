// v0.11: browser sign-in in httpOnly cookies, renewal from the refresh cookie, sign-out, and the x-hh CSRF header.
const B = process.env.BASE || "http://localhost:8798";
let pass = 0, fail = 0;
const ok = (name, cond, extra = "") => { cond ? pass++ : fail++; console.log((cond ? "ok   " : "FAIL ") + name + (cond ? "" : "  -> " + String(extra).slice(0, 500))); };
const req = async (method, p, { cookie, csrf, bearer, body } = {}) => {
  const headers = { "content-type": "application/json" };
  if (cookie) headers.cookie = cookie;
  if (csrf) headers["x-hh"] = "1";
  if (bearer) headers.authorization = "Bearer " + bearer;
  const r = await fetch(B + p, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), redirect: "manual" });
  const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {}
  return { s: r.status, j, t, set: r.headers.getSetCookie ? r.headers.getSetCookie() : [] };
};
const jar = (set) => set.map((c) => c.split(";")[0]).filter((c) => !/=$/.test(c)).join("; ");
const find = (set, name) => set.find((c) => c.startsWith(name + "="));

let r = await req("POST", "/auth/session", { body: { access_token: "dev-cookie1", refresh_token: "rt-cookie1" } });
ok("handing over a session needs the x-hh header", r.s === 403, r.t);
r = await req("POST", "/auth/session", { csrf: true, body: { access_token: "dev-cookie1", refresh_token: "rt-cookie1", expires_in: 3600 } });
ok("a valid session is accepted and returns the user", r.s === 200 && r.j.user?.user_metadata?.user_name === "cookie1" && !("access_token" in r.j), r.t);
const at = find(r.set, "hh_at"), rt = find(r.set, "hh_rt");
ok("the access cookie is httpOnly, Lax, Path=/", at && /HttpOnly/i.test(at) && /SameSite=Lax/i.test(at) && /Path=\/(;|$)/.test(at) && /Max-Age=3600/.test(at), at);
ok("the refresh cookie is httpOnly and only sent to /auth", rt && /HttpOnly/i.test(rt) && /Path=\/auth/.test(rt), rt);
ok("no Secure flag on localhost, so local dev works over http", at && !/Secure/i.test(at), at);
const cookie = jar(r.set);

r = await req("GET", "/api/projects", { cookie });
ok("the cookie signs API reads in", r.s === 200 && Array.isArray(r.j), r.t);
r = await req("POST", "/api/projects", { cookie, body: { name: "Cookie project" } });
ok("a cookie-signed change without x-hh is refused", r.s === 403 && /x-hh/.test(r.t), r.t);
r = await req("POST", "/api/projects", { cookie, csrf: true, body: { name: "Cookie project" } });
ok("a cookie-signed change with x-hh works", r.s === 200 && r.j.id, r.t);
const pid = r.j.id;
r = await req("PATCH", "/api/projects/" + pid + "/overview", { bearer: "dev-cookie1", body: { summary: "Bearer still works" } });
ok("Bearer tokens (CLI, scripts) need no x-hh header", r.s === 200, r.t);
r = await req("GET", "/api/projects", { cookie: "hh_at=garbage" });
ok("a bad access cookie is a 401", r.s === 401, r.t);

r = await req("GET", "/auth/me", { cookie });
ok("/auth/me returns who is signed in", r.s === 200 && r.j.user.user_metadata.user_name === "cookie1", r.t);
r = await req("GET", "/auth/me", { cookie: "hh_at=expired; hh_rt=rt-cookie1" });
ok("/auth/me renews from the refresh cookie", r.s === 200 && r.j.user.user_metadata.user_name === "cookie1" && find(r.set, "hh_at")?.startsWith("hh_at=dev-cookie1"), r.t + " " + r.set.join(" | "));
r = await req("GET", "/auth/me", { cookie: "hh_at=expired; hh_rt=rt-BAD!" });
ok("a bad refresh cookie signs out and clears both cookies", r.s === 401 && /hh_at=;/.test(find(r.set, "hh_at") || "") && /hh_rt=;/.test(find(r.set, "hh_rt") || ""), r.set.join(" | "));
r = await req("GET", "/auth/me");
ok("no cookies: signed out", r.s === 401, r.t);

r = await req("POST", "/auth/session", { csrf: true, body: { access_token: "stale", refresh_token: "rt-cookie2" } });
ok("an expired saved session is upgraded with its refresh token", r.s === 200 && r.j.user.user_metadata.user_name === "cookie2" && find(r.set, "hh_at")?.startsWith("hh_at=dev-cookie2"), r.t);
r = await req("POST", "/auth/session", { csrf: true, body: { access_token: "stale", refresh_token: "nope" } });
ok("a dead session is refused", r.s === 401, r.t);
r = await req("POST", "/auth/session", { csrf: true, body: { access_token: "hhu_" + "a".repeat(40) } });
ok("a personal key cannot become a browser cookie", r.s === 401, r.t);
r = await req("POST", "/auth/session", { csrf: true, body: {} });
ok("an empty hand-over is a 400", r.s === 400, r.t);

r = await req("POST", "/auth/logout", { cookie });
ok("signing out needs the x-hh header", r.s === 403, r.t);
r = await req("POST", "/auth/logout", { cookie, csrf: true });
ok("signing out clears both cookies", r.s === 200 && /hh_at=;/.test(find(r.set, "hh_at") || "") && /Max-Age=0/i.test(find(r.set, "hh_at") || "") && /hh_rt=;/.test(find(r.set, "hh_rt") || ""), r.set.join(" | "));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
