// /admin: password sign-in, signed cookie, rate limit, and the privacy-friendly traffic counters.
const B = process.env.BASE || "http://localhost:8798";
let pass = 0, fail = 0;
const ok = (name, cond, extra = "") => { cond ? pass++ : fail++; console.log((cond ? "ok   " : "FAIL ") + name + (cond ? "" : "  -> " + String(extra).slice(0, 400))); };
const get = (p, h = {}) => fetch(B + p, { redirect: "manual", headers: h });
const login = (pw, ip = "10.0.0.1") => fetch(B + "/admin/login", { method: "POST", redirect: "manual", headers: { "content-type": "application/x-www-form-urlencoded", "x-forwarded-for": ip }, body: "password=" + encodeURIComponent(pw) });
const UA = { "user-agent": "Mozilla/5.0 (Windows NT 10.0) Chrome/130 Safari/537.36" };

let r = await get("/admin"); let t = await r.text();
ok("/admin asks for the password", r.status === 200 && /type="password"/.test(t) && /noindex/.test(t) && /no-store/.test(r.headers.get("cache-control") || ""), r.status);
r = await login("nope"); ok("a wrong password is refused", r.status === 401 && !r.headers.get("set-cookie"), r.status);
r = await login("test-admin-pass");
const sc = r.headers.get("set-cookie") || "", cookie = sc.split(";")[0];
ok("the right password signs in with a strict, http-only cookie", r.status === 303 && /HttpOnly/.test(sc) && /SameSite=Strict/.test(sc) && /Path=\/admin/.test(sc), sc);
r = await get("/admin", { cookie: cookie.replace(/\.(.)/, ".X$1") });
ok("a forged cookie is not accepted", /type="password"/.test(await r.text()));

// traffic: compare against the numbers before (other suites also visit pages)
const num = (html, k) => { const m = html.match(new RegExp('<div class="k">' + k + '</div><div class="v">([\\d,]+)</div>')); return m ? Number(m[1].replace(/,/g, "")) : NaN; };
const before = await (await get("/admin", { cookie })).text();
for (const p of ["/", "/for/hackathons", "/quickstart"]) await get(p, { ...UA, referer: "https://www.linkedin.com/feed/", "x-forwarded-for": "1.2.3.4" });
await get("/", { ...UA, "x-forwarded-for": "1.2.3.4" });
await get("/", { ...UA, "x-forwarded-for": "5.6.7.8", referer: "https://x.com/" });
await get("/", { "user-agent": "LinkedInBot/1.0" });
await get("/hh.mjs", UA);
await new Promise((z) => setTimeout(z, 300));

r = await get("/admin", { cookie }); t = await r.text();
const d = (k) => num(t, k) - num(before, k);
const card = (k) => { const m = t.match(new RegExp('<div class="k">' + k + '</div><div class="v">([\\d,–]+)</div>')); return m ? m[1] : null; };
ok("the dashboard opens with the cookie", r.status === 200 && /Handoff admin/.test(t) && /Sign out/.test(t), t.slice(0, 200));
ok("page views are counted (bots excluded)", d("Page views") === 5, d("Page views"));
ok("unique visitors are counted once per visitor per day", d("Unique visitors") === 2, d("Unique visitors"));
ok("bots are counted separately", d("Bot hits") === 1, d("Bot hits"));
ok("CLI downloads are counted", d("CLI downloads") === 1, d("CLI downloads"));
ok("referrers are listed", /linkedin\.com<\/td><td class="n">3</.test(t) && /x\.com<\/td><td class="n">1</.test(t), t.match(/Referrers[\s\S]{0,400}/)?.[0]);
ok("pages are listed", /\/for\/hackathons<\/td>/.test(t));
ok("users and projects are counted", card("Users") !== null && card("Projects") !== null, card("Users") + " / " + card("Projects"));
ok("no IP address appears anywhere", !t.includes("1.2.3.4") && !t.includes("5.6.7.8"));

r = await fetch(B + "/admin/logout", { method: "POST", redirect: "manual", headers: { cookie } });
ok("sign out clears the cookie", r.status === 303 && /Max-Age=0/.test(r.headers.get("set-cookie") || ""), r.headers.get("set-cookie"));

let last;
for (let i = 0; i < 9; i++) last = await login("wrong" + i, "10.9.9.9");
ok("too many wrong passwords are rate-limited", last.status === 429, last.status);
r = await login("test-admin-pass", "10.9.9.9"); ok("even the right password waits out the limit", r.status === 429, r.status);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
