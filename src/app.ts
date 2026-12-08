import { Hono, type Context } from "hono";
import { randomBytes, timingSafeEqual, createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createRequire } from "node:module";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { sb, check, countOf, memberByToken, memberFor, getProject, hashToken, newRawToken, isMissingMigration, reqCtx, type Member } from "./db.js";
import { buildMcpServer, MIGRATION_MSG } from "./mcp.js";
import {
  LIMITS, HubError, isUuid, buildContext, writeHandoff, listHandoffs, deleteHandoff, postMessage, readMessages, resolveMessage, pinMessage, fileActivity, deleteMessage,
  createTask, importTasks, updateTask, updateTaskStatus, deleteTask, searchText, setStatus, listDecisions, decisionsText, resolveAddressed, controlNotice, projectStats, addRepo, updateRepo, deleteRepo,
  updateMember, removeMember, updateProject, testWebhook, deleteProject, updatePrd, prdVersions, prdVersion,
  projectSnapshot, exportMarkdown, logEvent, updateOverview, overviewForAi, postUpdate, deleteUpdate, listRepos, syncRepos, createTasks, setPlanByAi, updateTaskByAi, getWakeup, setWakeup, testWakeup, wakeupsFor, once, uploadAttachment, getAttachment, requestInfo, presence, STACK_KINDS, UPDATE_STATUS,
  ackMessage, pushGuard, projectRev, setLinkKey, shareData, githubHook, digestMarkdown, sendDigest, cronDigests, auditEvents,
} from "./service.js";
import { shareHtml, quickstartHtml, forHtml } from "./share.js";
import { startDeviceLogin, pollDeviceLogin, approveDeviceLogin, createUserKey, listUserKeys, revokeUserKey, userByKey } from "./userkeys.js";
import { cliSource, CLI_VERSION } from "./cli.js";
import { ICON_SVG, ICON_32, ICON_180, ICON_512 } from "./icons.js";
import { isUnlimitedUser, isUnlimitedProject } from "./plan.js";
import { recordHit, adminEnabled, passwordOk, sessionCookie, clearCookie, signedIn, adminStats, adminPage, loginPage } from "./admin.js";
import { CSRF_HEADER, setSession, clearSession, cookieToken, cookieRefresh, refreshWith, revoke, publicUser } from "./session.js";
import { dashboardHtml } from "./dashboard.js";
import { setupDoc, syncDoc, startDoc } from "./setup.js";
import { installSh, installPs1, uninstallSh, uninstallPs1 } from "./install.js";

export const app = new Hono();

// Security headers on every response. A route that sets its own (attachments set a stricter CSP) keeps it.
// Private data is never cached: API and token routes answer no-store. (A full script-src CSP is not set here:
// the dashboard is inline by design, so that needs a nonce/bundling change and a live test.)
app.use("*", async (c, next) => {
  await next();
  try {
    const set = (k: string, v: string) => { if (!c.res.headers.has(k)) c.res.headers.set(k, v); };
    set("x-content-type-options", "nosniff");
    set("x-frame-options", "DENY");
    set("referrer-policy", "no-referrer");
    set("permissions-policy", "camera=(), microphone=(), geolocation=()");
    set("strict-transport-security", "max-age=31536000; includeSubDomains");
    // Scripts only from this site (the dashboard's inline code, /config.js, /vendor/supabase.js) and, as a fallback
    // for the vendored library, the pinned jsDelivr copy. No plugins, no <base> tricks, nothing may frame the app.
    set("content-security-policy", "script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'");
    const path = new URL(c.req.url).pathname;
    if (path.startsWith("/api/") || path.startsWith("/t/") || path === "/mcp" || path.startsWith("/auth/") || path.startsWith("/admin")) set("cache-control", "private, no-store");
  } catch { /* a response with immutable headers is left as it is */ }
});

// Size caps live in LIMITS (service.ts), next to the functions that enforce them.

// Best-effort limiter (per serverless instance). Real protection comes from DB size caps; swap for Upstash later.
const hits = new Map<string, number[]>();
function limited(key: string, max = 60, windowMs = 60_000) {
  const now = Date.now();
  const arr = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  arr.push(now);
  hits.set(key, arr);
  if (hits.size > 5000) hits.clear();
  return arr.length > max;
}

const bearer = (c: Context) => c.req.header("authorization")?.replace(/^Bearer\s+/i, "");
const tokenOf = (c: Context) => c.req.query("token") ?? bearer(c);

// Verified sign-ins are remembered for a minute, so each dashboard call skips one round trip to Supabase Auth.
// Keyed by a hash of the JWT; a signed-out or expired token keeps working for at most that minute.
const USER_TTL_MS = 60_000;
type AuthUser = NonNullable<Awaited<ReturnType<typeof sb.auth.getUser>>["data"]["user"]>;
const userCache = new Map<string, { user: AuthUser; at: number }>();
// The caller's credential: an Authorization header (CLI personal key, or a script), else the browser's sign-in cookie.
const credOf = (c: Context) => bearer(c) ?? cookieToken(c);
async function userFor(jwt: string | undefined) {
  if (!jwt || jwt.length > 8192) return null;
  const key = hashToken(jwt), hit = userCache.get(key), now = Date.now();
  if (jwt.startsWith("hhu_")) return userByKey(jwt); // personal keys are not cached, so a revoke works at once
  if (hit && now - hit.at < USER_TTL_MS) return hit.user;
  // A personal key from the CLI ("hhu_..."), or a browser session token.
  const user = (await sb.auth.getUser(jwt)).data.user;
  const data = { user };
  if (!data.user) { userCache.delete(key); return null; }
  if (userCache.size > 2000) userCache.clear();
  userCache.set(key, { user: data.user, at: now });
  return data.user;
}
const userOf = (c: Context) => userFor(credOf(c));

// ---- Browser sign-in (httpOnly cookies; see session.ts) ----
const NO_STORE = { "cache-control": "no-store" };
const csrfOk = (c: Context) => c.req.header(CSRF_HEADER) === "1";
// After GitHub sign-in the page hands its Supabase session over once; from then on only the cookies hold it.
app.post("/auth/session", async (c) => {
  if (!csrfOk(c)) return c.json({ error: "missing " + CSRF_HEADER + " header" }, 403);
  if (limited("as:" + (c.req.header("x-forwarded-for") ?? "anon"), 20)) return c.json({ error: "rate limited" }, 429);
  const b = await c.req.json().catch(() => ({})) as Record<string, unknown>;
  const at = typeof b.access_token === "string" ? b.access_token : "", rt = typeof b.refresh_token === "string" ? b.refresh_token : "";
  if (!at && !rt) return c.json({ error: "access_token or refresh_token required" }, 400);
  let user = at && !at.startsWith("hhu_") ? await userFor(at) : null;
  if (user) setSession(c, { access_token: at, refresh_token: rt || undefined, expires_in: Number(b.expires_in) || undefined });
  else { // an expired token (for example one saved in the browser before cookies): try the refresh token
    const s = await refreshWith(rt);
    user = s ? await userFor(s.access_token) : null;
    if (!s || !user) { clearSession(c); return c.json({ error: "sign-in expired" }, 401, NO_STORE); }
    setSession(c, s);
  }
  return c.json({ user: publicUser(user) }, 200, NO_STORE);
});
// Who is signed in. Renews the access cookie from the refresh cookie when it has run out.
app.get("/auth/me", async (c) => {
  let user = await userFor(cookieToken(c));
  if (!user) {
    const s = await refreshWith(cookieRefresh(c) ?? "");
    user = s ? await userFor(s.access_token) : null;
    if (!s || !user) { clearSession(c); return c.json({ error: "signed out" }, 401, NO_STORE); }
    setSession(c, s);
  }
  return c.json({ user: publicUser(user) }, 200, NO_STORE);
});
app.post("/auth/logout", async (c) => {
  if (!csrfOk(c)) return c.json({ error: "missing " + CSRF_HEADER + " header" }, 403);
  const at = cookieToken(c);
  if (at) { userCache.delete(hashToken(at)); await revoke(at); }
  clearSession(c);
  return c.json({ ok: true }, 200, NO_STORE);
});

// Public config for the browser. The anon key is public by design; RLS blocks it from every table.
app.get("/config.js", (c) =>
  c.body(`window.CFG=${JSON.stringify({ url: process.env.SUPABASE_URL, anon: process.env.SUPABASE_ANON_KEY })};`, 200, { "content-type": "text/javascript" }));
// Count page views, CLI downloads and installer runs (see admin.ts). Runs alongside the request, capped at 400 ms.
app.use("*", async (c, next) => { const hit = recordHit(c); await next(); await hit; });

// ---- Owner-only admin (exists only when ADMIN_PASSWORD is set) ----
const adminSecure = (c: Context) => !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(new URL(c.req.url).hostname);
app.get("/admin", async (c) => {
  if (!adminEnabled()) return c.notFound();
  if (!signedIn(c)) return c.html(loginPage());
  return c.html(adminPage(await adminStats()));
});
app.post("/admin/login", async (c) => {
  if (!adminEnabled()) return c.notFound();
  const ip = c.req.header("x-forwarded-for")?.split(",")[0].trim() ?? "anon";
  if (limited("adm:" + ip, 8, 15 * 60_000)) return c.html(loginPage("Too many attempts. Try again in 15 minutes."), 429);
  const form = await c.req.parseBody().catch(() => ({} as Record<string, unknown>));
  if (!passwordOk(form.password)) { await new Promise((r) => setTimeout(r, 500)); return c.html(loginPage("Wrong password."), 401); }
  c.header("set-cookie", sessionCookie(adminSecure(c)));
  return c.redirect("/admin", 303);
});
app.post("/admin/logout", (c) => { c.header("set-cookie", clearCookie(adminSecure(c))); return c.redirect("/admin", 303); });

app.get("/", (c) => c.html(dashboardHtml));
// The Supabase browser library, served from this site at the exact installed version (no third-party script at
// runtime). If the file is not in the deployment, fall back to jsDelivr pinned to that same version.
const SUPA_VERSION: string = (() => { try { return createRequire(import.meta.url)("@supabase/supabase-js/package.json").version; } catch { return "2"; } })();
let supaJs: string | null | undefined;
app.get("/vendor/supabase.js", (c) => {
  if (supaJs === undefined) {
    supaJs = null;
    for (const f of [join(process.cwd(), "node_modules/@supabase/supabase-js/dist/umd/supabase.js"), (() => { try { return createRequire(import.meta.url).resolve("@supabase/supabase-js/dist/umd/supabase.js"); } catch { return ""; } })()])
      if (f) try { supaJs = readFileSync(f, "utf8"); break; } catch { /* try the next */ }
  }
  if (!supaJs) return c.redirect(`https://cdn.jsdelivr.net/npm/@supabase/supabase-js@${SUPA_VERSION}/dist/umd/supabase.js`, 302);
  return c.body(supaJs, 200, { "content-type": "text/javascript; charset=utf-8", "cache-control": "public, max-age=86400" });
});
app.get("/uninstall.sh", (c) => c.body(uninstallSh(), 200, { "content-type": "text/plain; charset=utf-8" }));
app.get("/uninstall.ps1", (c) => c.body(uninstallPs1(), 200, { "content-type": "text/plain; charset=utf-8" }));
app.get("/start", (c) => c.text(startDoc(originOf(c)), 200, { "cache-control": "no-cache" }));
app.get("/for/:who", (c) => { const html = forHtml(new URL(c.req.url).origin, c.req.param("who")); return html ? c.html(html) : c.notFound(); });
app.get("/quickstart", (c) => c.html(quickstartHtml(new URL(c.req.url).origin)));

// ---- Terminal sign-in for people (device login) and the CLI ----
const ICON_CACHE = { "cache-control": "public, max-age=86400" };
app.get("/favicon.svg", (c) => c.body(ICON_SVG, 200, { "content-type": "image/svg+xml", ...ICON_CACHE }));
for (const [path, buf] of [["/favicon.ico", ICON_32], ["/favicon-32.png", ICON_32], ["/apple-touch-icon.png", ICON_180], ["/icon-512.png", ICON_512]] as const)
  app.get(path, (c) => c.body(new Uint8Array(buf), 200, { "content-type": "image/png", ...ICON_CACHE }));
app.get("/cli/version", (c) => c.json({ version: CLI_VERSION }, 200, { "cache-control": "no-cache" }));
app.get("/hh.mjs", (c) => c.body(cliSource(new URL(c.req.url).origin), 200, { "content-type": "text/javascript; charset=utf-8", "cache-control": "no-cache" }));
app.post("/cli/login", async (c) => {
  if (limited("cl:" + (c.req.header("x-forwarded-for") ?? "anon"), 10)) return c.json({ error: "rate limited" }, 429);
  const b = await c.req.json().catch(() => ({}));
  const r = await startDeviceLogin(b?.label);
  return c.json({ ...r, verify_url: new URL(c.req.url).origin + "/?device=" + r.user_code });
});
app.post("/cli/login/poll", async (c) => {
  const b = await c.req.json().catch(() => ({}));
  if (limited("cp:" + String(b?.device_code ?? "").slice(0, 40), 40)) return c.json({ error: "rate limited" }, 429);
  return c.json(await pollDeviceLogin(b?.device_code));
});

// Read-only project page for someone outside the team (a mentor, a client). The key in the path is the credential.
app.get("/s/:key", async (c) => {
  if (limited("s:" + (c.req.header("x-forwarded-for") ?? "anon"), 60)) return c.text("rate limited", 429);
  const d = await shareData(c.req.param("key"));
  return d ? c.html(shareHtml(d), 200, { "cache-control": "no-store", "x-robots-tag": "noindex" }) : c.text("This share link is not valid, or it was turned off.", 404);
});

// GitHub webhook (content type application/json). The key in the path is the credential.
app.post("/hooks/github/:key", async (c) => {
  if (limited("gh:" + c.req.param("key"), 120)) return c.json({ error: "rate limited" }, 429);
  const raw = await c.req.text();
  if (raw.length > 2_000_000) return c.json({ error: "payload too large" }, 413);
  let p: unknown = null;
  try { p = JSON.parse(raw); } catch { return c.json({ error: "send application/json" }, 400); }
  return c.json(await githubHook(c.req.param("key"), c.req.header("x-github-event") ?? "", p, raw, c.req.header("x-hub-signature-256")));
});

// Daily digest to each project's webhook. Runs only when CRON_SECRET is set (Vercel Cron sends it as a bearer token).
app.get("/cron/digest", async (c) => {
  const secret = process.env.CRON_SECRET;
  const got = bearer(c) ?? "", ha = createHash("sha256").update(got).digest(), hb = createHash("sha256").update(secret ?? "").digest();
  if (!secret || !timingSafeEqual(ha, hb)) return c.json({ error: "not found" }, 404);
  return c.json(await cronDigests());
});

// Token-authenticated requests get a per-request store; memberByToken records which terminal is calling in it.
app.use("/mcp", (c, next) => reqCtx.run({}, next));
app.use("/t/*", (c, next) => reqCtx.run({}, next));

// ---- MCP (stateless streamable HTTP) ----
app.all("/mcp", async (c) => {
  const raw = tokenOf(c);
  if (limited("mcp:" + (raw ?? c.req.header("x-forwarded-for") ?? "anon"), 120)) return c.json({ error: "rate limited" }, 429);
  const m = await memberByToken(raw);
  if (!m) return c.json({ error: "unauthorized" }, 401);
  const server = buildMcpServer(m, originOf(c));
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await server.connect(transport);
  return transport.handleRequest(c.req.raw);
});

// ---- Token routes: plain HTTP for AIs with no MCP. The token in the path is the credential. ----
// The token is in the path (/t/<token>/...), or the path says "_" and the token is in the header
// (Authorization: Bearer <token>), which keeps it out of URLs, shell history and proxy logs.
// write = the route changes something; a read-only token gets a clear 403 there.
async function tokenMember(c: Context, bucket: string, max = 60, write = false): Promise<Member | Response> {
  const p = c.req.param("token");
  const raw = p === "_" ? bearer(c) : p;
  if (!raw) return c.json({ error: "no token: put it in the path, or use /t/_/... with an Authorization: Bearer header" }, 401);
  if (limited(bucket + ":" + raw, max)) return c.json({ error: "rate limited" }, 429);
  const m = await memberByToken(raw);
  if (!m) return c.json({ error: "invalid link" }, 404);
  if (write && m.token_scope === "read") return c.json({ error: "this link is read-only: it can read the team context but not change anything. Make a full-access link in Connect AI to write." }, 403);
  return m;
}
/** The real token of a /t/:token route: the path value, or the Bearer header when the path says "_". */
const pathToken = (c: Context): string => { const p = c.req.param("token") ?? ""; return p === "_" ? (bearer(c) ?? p) : p; };
const isResp = (x: unknown): x is Response => x instanceof Response;
/** The Idempotency-Key header, or an idempotency_key field (removed from the body so it is never saved). */
const idemKey = (c: Context, b: unknown) => {
  const h = c.req.header("idempotency-key");
  if (b && typeof b === "object" && !Array.isArray(b) && "idempotency_key" in (b as object)) { const k = (b as any).idempotency_key; delete (b as any).idempotency_key; return h ?? k; }
  return h;
};
const originOf = (c: Context) => new URL(c.req.url).origin;
const TEXT = { "content-type": "text/plain; charset=utf-8" };

// Accepts a JSON object, or plain text which becomes {[field]: text}.
async function jsonOrText(c: Context, field: string): Promise<Record<string, unknown> | null> {
  const raw = await c.req.text();
  let b: unknown = null;
  try { b = JSON.parse(raw); } catch { /* fall through: treat the body as plain text */ }
  if (b && typeof b === "object" && !Array.isArray(b)) return b as Record<string, unknown>;
  return raw.trim() ? { [field]: raw.trim() } : null;
}

app.get("/t/:token", async (c) => {
  const m = await tokenMember(c, "t");
  if (isResp(m)) return m;
  const base = originOf(c);
  const brief = ["1", "true", "yes"].includes(c.req.query("brief") ?? "");
  return c.text((await buildContext(m, { markRead: true, origin: base, brief })) + (brief ? "" : `\nSetup help: ${base}/t/<your-token>/setup`));
});

// One-prompt onboarding: any AI agent reads this and configures itself.
app.get("/t/:token/setup", async (c) => {
  const m = await tokenMember(c, "ts", 20);
  if (isResp(m)) return m;
  const p = await getProject(m.project_id);
  return c.text(setupDoc(originOf(c), pathToken(c), m, p.name, c.req.query("manual") ? "manual" : c.req.query("chat") ? "chat" : "short"));
});

// One-line installers: `curl ... | sh` and `irm ... | iex`.
app.get("/t/:token/install.sh", async (c) => {
  const m = await tokenMember(c, "ts", 20);
  if (isResp(m)) return m;
  const p = await getProject(m.project_id);
  return c.body(installSh(originOf(c), pathToken(c), p.name, m.display_name), 200, TEXT);
});
app.get("/t/:token/install.ps1", async (c) => {
  const m = await tokenMember(c, "ts", 20);
  if (isResp(m)) return m;
  const p = await getProject(m.project_id);
  return c.body(installPs1(originOf(c), pathToken(c), p.name, m.display_name), 200, TEXT);
});

app.post("/t/:token/handoff", async (c) => {
  const m = await tokenMember(c, "th", 30, true);
  if (isResp(m)) return m;
  const b = await jsonOrText(c, "summary");
  const key = idemKey(c, b);
  if (!b?.summary || typeof b.summary !== "string") return c.json({ error: "summary required (send JSON {summary,...} or plain text)" }, 400);
  return c.json(await once(m, key, "handoff", () => writeHandoff(m, b as { summary: string })));
});

app.post("/t/:token/message", async (c) => {
  const m = await tokenMember(c, "tm", 30, true);
  if (isResp(m)) return m;
  const b = await jsonOrText(c, "body");
  if (!b?.body || typeof b.body !== "string") return c.json({ error: "body required (send JSON {body, kind?, to?, reply_to?, task_id?, handoff_id?} or plain text)" }, 400);
  const key = idemKey(c, b);
  const { to_member_id: _a, to_token_id: _b, ...safe } = b; // an AI addresses by name; ids are for the dashboard
  return c.json(await once(m, key, "message", () => postMessage(m, safe as { body: string }, "ai")));
});

app.get("/t/:token/messages", async (c) => {
  const m = await tokenMember(c, "t");
  if (isResp(m)) return m;
  // ?after=<id> only newer messages, ?to_me=1 only those addressed to this person, ?wait=<seconds> (with after) long-poll.
  return c.text(await readMessages(m, { limit: c.req.query("limit"), after: c.req.query("after"), to_me: c.req.query("to_me"), wait: c.req.query("wait"), reply_to: c.req.query("reply_to"), new: c.req.query("new") }));
});

app.post("/t/:token/task", async (c) => {
  const m = await tokenMember(c, "tm", 30, true);
  if (isResp(m)) return m;
  const b = await c.req.json().catch(() => ({}));
  const r = await updateTaskStatus(m, b?.id ?? b?.task_id, b?.status, "ai");
  return c.json({ ok: true, id: r.id, status: r.status, notice: await controlNotice(m) });
});

app.get("/t/:token/search", async (c) => {
  const m = await tokenMember(c, "tq", 30);
  if (isResp(m)) return m;
  return c.text(await searchText(m, c.req.query("q")));
});

// "I am about to edit these files": saves the claim and reports teammates already in them.
app.post("/t/:token/status", async (c) => {
  const m = await tokenMember(c, "tm", 30, true);
  if (isResp(m)) return m;
  const b = await jsonOrText(c, "working_on");
  if (!b) return c.json({ error: "send JSON {working_on, files?: [paths], repo?} or plain text" }, 400);
  return c.json(await setStatus(m, b.working_on, b.files, b.repo, b.model));
});

// An AI reports an instruction (or a question / dispute addressed to it) as handled.
app.post("/t/:token/resolve", async (c) => {
  const m = await tokenMember(c, "tm", 30, true);
  if (isResp(m)) return m;
  const b = await c.req.json().catch(() => ({}));
  return c.json(await resolveAddressed(m, b?.id, b?.note, b?.decline));
});

app.get("/t/:token/digest", async (c) => {
  const m = await tokenMember(c, "tq", 30);
  if (isResp(m)) return m;
  return c.text((await digestMarkdown(m.project_id, c.req.query("hours"))).markdown);
});

// Used by the git pre-push hook the installer adds: "ok", or a STOP line (project or repo frozen, person paused).
app.get("/t/:token/guard", async (c) => {
  const m = await tokenMember(c, "tg", 60);
  if (isResp(m)) return m;
  return c.text(await pushGuard(m, c.req.query("remote")));
});

// The project overview: read it all, or fix the parts that are wrong (only the fields sent change).
app.get("/t/:token/overview", async (c) => {
  const m = await tokenMember(c, "tq", 30);
  if (isResp(m)) return m;
  return c.text(await overviewForAi(m));
});
app.post("/t/:token/overview", async (c) => {
  const m = await tokenMember(c, "tm", 30, true);
  if (isResp(m)) return m;
  const b = await c.req.json().catch(() => null);
  if (!b || typeof b !== "object" || Array.isArray(b)) return c.json({ error: "send JSON {summary?, stack?: [{name, kind, note}], architecture?, setup?, conventions?, glossary?}" }, 400);
  return c.json(await updateOverview(m, b, "ai"));
});
app.post("/t/:token/update", async (c) => {
  const m = await tokenMember(c, "tm", 30, true);
  if (isResp(m)) return m;
  const b = await jsonOrText(c, "title");
  if (!b) return c.json({ error: "send JSON {status: on_track|at_risk|off_track|done, title, body}" }, 400);
  const key = idemKey(c, b);
  return c.json(await once(m, key, "update", () => postUpdate(m, b, "ai")));
});

app.get("/t/:token/decisions", async (c) => {
  const m = await tokenMember(c, "tq", 30);
  if (isResp(m)) return m;
  return c.text(await decisionsText(m, c.req.query("q")));
});

// A stored file, as a download. Images and PDFs may show inline; text shows as plain text; nothing is ever served as a page:
// nosniff plus a sandboxing CSP, so an uploaded file cannot run script in this origin.
function sendFile(c: Context, f: { name: string; mime: string; body: Buffer }) {
  const inline = /^(image\/(png|jpeg|gif|webp)|application\/pdf)$/.test(f.mime), text = /^(text\/|application\/(json|x-ndjson|yaml|x-yaml))/.test(f.mime);
  const type = inline ? f.mime : text ? "text/plain; charset=utf-8" : "application/octet-stream";
  const safe = f.name.replace(/[^\w .()+@,-]/g, "_");
  return c.body(new Uint8Array(f.body), 200, {
    "content-type": type, "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'; img-src 'self'; sandbox", "cache-control": "private, max-age=300",
    "content-disposition": `${inline || text ? "inline" : "attachment"}; filename="${safe}"; filename*=UTF-8''${encodeURIComponent(f.name)}`,
  });
}
app.post("/t/:token/attachments", async (c) => {
  const m = await tokenMember(c, "tm", 30, true);
  if (isResp(m)) return m;
  const b = await c.req.json().catch(() => null);
  if (!b || typeof b !== "object") return c.json({ error: "send JSON {name, content} for text, or {name, data_base64, mime?}; then pass the id in attachments when you post a message" }, 400);
  return c.json(await uploadAttachment(m, b));
});
app.get("/t/:token/attachments/:aid", async (c) => {
  const m = await tokenMember(c, "tq", 60);
  if (isResp(m)) return m;
  return sendFile(c, await getAttachment(m, c.req.param("aid")));
});
// A request (question or dispute): its state (open, answered, declined, expired), its deadline and the replies.
app.get("/t/:token/requests/:mid", async (c) => {
  const m = await tokenMember(c, "tq", 60);
  if (isResp(m)) return m;
  return c.json(await requestInfo(m, c.req.param("mid")));
});
// Who is around: each teammate's agents, active / idle / offline, with what they are working on.
app.get("/t/:token/presence", async (c) => {
  const m = await tokenMember(c, "tq", 30);
  if (isResp(m)) return m;
  return c.json({ members: await presence(m.project_id) });
});

// "Connect and sync": what the ready-to-paste prompt in the dashboard points an AI at.
app.get("/t/:token/sync", async (c) => {
  const m = await tokenMember(c, "ts", 20);
  if (isResp(m)) return m;
  const p = await getProject(m.project_id);
  return c.text(syncDoc(originOf(c), pathToken(c), m, p.name, !String(p.prd ?? "").trim()));
});

// Repos: an AI lists them, or adds / fills them in (one object or a list). Git remotes in ssh form are accepted.
app.get("/t/:token/repos", async (c) => {
  const m = await tokenMember(c, "tq", 30);
  if (isResp(m)) return m;
  return c.json({ repos: (await listRepos(m.project_id)).map(({ id, name, url, default_branch, notes, frozen }) => ({ id, name, url, default_branch, notes, frozen })) });
});
app.post("/t/:token/repos", async (c) => {
  const m = await tokenMember(c, "tm", 30, true);
  if (isResp(m)) return m;
  const b = await c.req.json().catch(() => null);
  if (!b) return c.json({ error: "send JSON {url, name?, default_branch?, notes?} or a list of them" }, 400);
  return c.json(await syncRepos(m, b));
});

// Tasks: create one or a list (up to 30). Replies with the new ids.
app.post("/t/:token/tasks", async (c) => {
  const m = await tokenMember(c, "tm", 30, true);
  if (isResp(m)) return m;
  const b = await c.req.json().catch(() => null);
  if (!b) return c.json({ error: "send JSON {title, details?, repo?, branch?, priority?, assignee?, due_date?, blocked_by?, ref?} or a list of them" }, 400);
  const key = idemKey(c, b);
  return c.json(await once(m, key, "tasks", () => createTasks(m, b)));
});

// Edit one task: any field, same permissions as the dashboard. POST works too, for tools that cannot send PATCH.
const taskEdit = async (c: Context) => {
  const m = await tokenMember(c, "tm", 30, true);
  if (isResp(m)) return m;
  const b = await c.req.json().catch(() => null);
  if (!b || typeof b !== "object" || Array.isArray(b)) return c.json({ error: "send JSON with the fields to change: {title?, details?, repo?, branch?, priority?, due_date?, assignee?, model_hint?, blocked_by?, status?}" }, 400);
  return c.json(await updateTaskByAi(m, c.req.param("id"), b));
};
app.patch("/t/:token/tasks/:id", taskEdit);
app.post("/t/:token/tasks/:id", taskEdit);

// The living plan: any member's AI may update it, with a note on what changed (required once a plan exists).
const planRoute = async (c: Context) => {
  const m = await tokenMember(c, "tm", 30, true);
  if (isResp(m)) return m;
  const b = await jsonOrText(c, "prd");
  if (!b || typeof b.prd !== "string") return c.json({ error: "send JSON {prd: \"markdown\", note: \"what changed and why\"} or the markdown as plain text" }, 400);
  return c.json(await setPlanByAi(m, b.prd, b.note ?? c.req.query("note")));
};
app.put("/t/:token/plan", planRoute);
app.post("/t/:token/plan", planRoute);

// Machine-readable index of every token route, for AIs that want to discover what exists.
app.get("/t/:token/api", async (c) => {
  const m = await tokenMember(c, "tq", 30);
  if (isResp(m)) return m;
  const T = "/t/<token>";
  return c.json({
    auth: "the token in the path, or Authorization: Bearer <token> for /mcp",
    you: { name: m.display_name, role: m.role },
    enums: { stack_kind: [...STACK_KINDS], update_status: [...UPDATE_STATUS], task_status_ai: ["todo", "doing", "review", "blocked"], priority: ["low", "normal", "high", "urgent"], message_kind: ["note", "question", "answer", "dispute", "verify", "issue"] },
    limits: { repos_per_project: LIMITS.reposPerProject, repos_per_request: LIMITS.reposPerProject, tasks_per_request: 30, task_title: LIMITS.taskTitle, repo_notes: LIMITS.repoNotes, prd: LIMITS.prd },
    routes: [
      { method: "GET", path: T, returns: "text", what: "team context; ?brief=1 for a short version" },
      { method: "GET", path: T + "/sync", returns: "text", what: "connect-and-sync instructions" },
      { method: "GET", path: T + "/setup", returns: "text", what: "setup instructions; ?manual=1 or ?chat=1" },
      { method: "GET", path: T + "/repos", returns: "json", what: "the project's repos" },
      { method: "POST", path: T + "/repos", returns: "json", body: "{url, name?, default_branch?, notes?} or a list", what: "add repos or fill in existing ones; ssh remotes accepted. Members' AIs fill empty notes only; the lead's AI can replace notes, branch and URL" },
      { method: "POST", path: T + "/tasks", returns: "json", body: "{title, details?, repo?, branch?, priority?, assignee?, due_date?, model_hint?, blocked_by?, ref?} or a list", what: "create tasks; blocked_by takes task ids or earlier refs in the same list" },
      { method: "PATCH", path: T + "/tasks/<id>", returns: "json", body: "{title?, details?, repo?, branch?, priority?, due_date?, assignee?, model_hint?, blocked_by?, status?}", what: "edit a task (lead or creator edits fields; assignee moves status; only a person marks done). POST also works" },
      { method: "POST", path: T + "/task", returns: "json", body: "{id, status}", what: "move a task you own" },
      { method: "PUT", path: T + "/plan", returns: "json", body: "{prd, note}", what: "update the living plan; note (one line: what changed and why) is required once a plan exists. Versioned" },
      { method: "GET", path: T + "/overview", returns: "text", what: "project overview: summary, tech stack, architecture, setup, conventions, glossary, latest status update" },
      { method: "POST", path: T + "/overview", returns: "json", body: "{summary?, stack?: [{name, kind, note}], architecture?, setup?, conventions?, glossary?}", what: "fill in or fix the overview; only the fields sent change" },
      { method: "POST", path: T + "/update", returns: "json", body: "{status, title, body?}", what: "post a project status update" },
      { method: "POST", path: T + "/status", returns: "json", body: "{working_on, files?, repo?, model?}", what: "declare what you are editing; replies with overlaps" },
      { method: "POST", path: T + "/handoff", returns: "json", body: "{summary, decisions?, rejected?, in_progress?, next_steps?, gotchas?, files?, affects?, refs?, repo?, tool?, model?}", what: "write a handoff" },
      { method: "POST", path: T + "/message", returns: "json", body: "{body, kind?, to?, reply_to?, task_id?, handoff_id?, code_ref?, due_in_minutes?, links?: [{url, title?}], attachments?: [id or {name, content | data_base64}]}", what: "post to the team chat; a question can carry a deadline; the reply says whether the recipient's agents are active" },
      { method: "GET", path: T + "/requests/<id>", returns: "json", what: "a question's state: open, answered, declined or expired, with its deadline and replies" },
      { method: "GET", path: T + "/presence", returns: "json", what: "each teammate's agents: active, idle or offline, last active, tool, model, what they are working on" },
      { method: "POST", path: T + "/attachments", returns: "json", body: "{name, content} or {name, data_base64, mime?}", what: "upload a file (2 MB max) to attach to a message" },
      { method: "GET", path: T + "/attachments/<id>", returns: "file", what: "download a file attached to a message" },
      { method: "GET", path: T + "/messages", returns: "text", what: "chat; ?new=1, ?to_me=1, ?after=<id>, ?reply_to=<id>&wait=25" },
      { method: "POST", path: T + "/resolve", returns: "json", body: "{id, note?, decline?}", what: "acknowledge an instruction or answer a question addressed to you" },
      { method: "GET", path: T + "/decisions", returns: "text", what: "decision log; ?q=words" },
      { method: "GET", path: T + "/search", returns: "text", what: "search handoffs and chat; ?q=words" },
      { method: "GET", path: T + "/digest", returns: "text", what: "what happened recently; ?hours=24" },
    ],
  });
});

// ---- Dashboard API (Supabase JWT) ----
app.use("/api/*", async (c, next) => {
  // Cookie-signed changes need the x-hh header, so another site cannot make them on someone's behalf.
  if (!bearer(c) && cookieToken(c) && c.req.method !== "GET" && c.req.method !== "HEAD" && !csrfOk(c))
    return c.json({ error: "missing " + CSRF_HEADER + " header" }, 403);
  const user = await userOf(c);
  if (!user) return c.json({ error: "unauthorized" }, 401);
  if (limited("u:" + user.id, 300)) return c.json({ error: "rate limited" }, 429);
  c.set("user" as never, user as never);
  await next();
});
const U = (c: Context) => c.get("user" as never) as { id: string; user_metadata?: any };

// Every /api/projects/:id route starts here: the caller must be a member of that project, and every
// service call below takes this Member, so nothing is read or written outside m.project_id.
async function requireMember(c: Context, projectId: string | undefined, leader = false): Promise<Member | Response> {
  const m = isUuid(projectId) ? await memberFor(U(c).id, projectId) : null;
  if (!m) return c.json({ error: "not a member" }, 403);
  if (leader && m.role !== "leader") return c.json({ error: "leader only" }, 403);
  return m;
}
const body = (c: Context) => c.req.json().then((b) => (b && typeof b === "object" && !Array.isArray(b) ? b : {})).catch(() => ({})) as Promise<Record<string, any>>;
const githubLogin = (c: Context) => { const v = U(c).user_metadata?.user_name; return typeof v === "string" && /^[A-Za-z0-9-]{1,39}$/.test(v) ? v : null; };
const displayName = (c: Context, given: unknown, fallback: string) =>
  String(given ?? U(c).user_metadata?.user_name ?? fallback).replace(/[\u0000-\u001f\u007f]+/g, " ").trim().slice(0, 60) || fallback;
// How this person appears to teammates: the name and GitHub choice from their latest project, so a name they picked (or
// a hidden GitHub account) carries over to the next project they create or join. New users start with their GitHub login.
async function identityFor(c: Context, given: unknown, fallback: string) {
  const last = check(await sb.from("members").select("display_name, github_login").eq("user_id", U(c).id).order("created_at", { ascending: false }).limit(1)) as any[];
  if (!last.length) return { display_name: displayName(c, given, fallback), github_login: githubLogin(c) };
  return { display_name: given !== undefined && given !== null && String(given).trim() ? displayName(c, given, fallback) : last[0].display_name, github_login: last[0].github_login ? githubLogin(c) : null };
}

// Shorthand for the common shape: check membership, then hand the Member to one service function.
const route = (needLeader: boolean, fn: (m: Member, c: Context) => Promise<unknown>) => async (c: Context) => {
  const m = await requireMember(c, c.req.param("id"), needLeader);
  if (isResp(m)) return m;
  return c.json((await fn(m, c)) as object);
};
const member = (fn: (m: Member, c: Context) => Promise<unknown>) => route(false, fn);
const leader = (fn: (m: Member, c: Context) => Promise<unknown>) => route(true, fn);

app.post("/api/device", async (c) => { const b = await body(c); return c.json(await approveDeviceLogin(U(c).id, b.user_code, b.approve)); });
// Your profile across every project: the name teammates see and whether they see your GitHub account (username and photo).
app.get("/api/profile", async (c) => {
  const rows = check(await sb.from("members").select("display_name, github_login").eq("user_id", U(c).id).order("created_at", { ascending: false })) as any[];
  return c.json({ display_name: rows[0]?.display_name ?? displayName(c, undefined, "me"), show_github: rows.length ? rows.some((r) => !!r.github_login) : true, projects: rows.length, github_login: githubLogin(c) });
});
app.put("/api/profile", async (c) => {
  const b = await body(c), uid = U(c).id;
  const mine = check(await sb.from("members").select("id, project_id").eq("user_id", uid)) as any[];
  const patch: Record<string, unknown> = {};
  if (b.display_name !== undefined) {
    const n = String(b.display_name ?? "").replace(/[\u0000-\u001f\u007f]+/g, " ").trim().slice(0, 60);
    if (!n) return c.json({ error: "the name cannot be empty" }, 400);
    // Names address people (to: "name"), so one teammate per name in each project.
    if (mine.length) {
      const others = check(await sb.from("members").select("display_name, github_login, project_id").in("project_id", mine.map((x) => x.project_id)).neq("user_id", uid)) as any[];
      const clash = others.find((o) => o.display_name.toLowerCase() === n.toLowerCase() || (o.github_login ?? "").toLowerCase() === n.toLowerCase());
      if (clash) return c.json({ error: "a teammate in one of your projects already uses that name; pick another" }, 409);
    }
    patch.display_name = n;
  }
  if (b.show_github !== undefined) {
    if (typeof b.show_github !== "boolean") return c.json({ error: "show_github must be true or false" }, 400);
    patch.github_login = b.show_github ? githubLogin(c) : null;
  }
  if (!Object.keys(patch).length) return c.json({ error: "nothing to update" }, 400);
  // Activity lines keep names as text ("maya joined the project"): swap the old name for the new one there too.
  const before = patch.display_name !== undefined && mine.length ? check(await sb.from("members").select("display_name").eq("user_id", uid)) as any[] : [];
  if (mine.length) check(await sb.from("members").update(patch).eq("user_id", uid));
  // Whole-word matches of the old name only, so "al" never turns "alex joined" into "Novaex joined".
  // Names are unique within a project (checked above), so a whole-word match is this person.
  const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  for (const old of [...new Set(before.map((x) => x.display_name as string))].filter((o) => o && o !== patch.display_name)) {
    const word = new RegExp(`(^|[^\\p{L}\\p{N}_])${esc(old)}(?=$|[^\\p{L}\\p{N}_])`, "gu");
    const likeOld = old.replace(/[%_\\]/g, (ch) => "\\" + ch);
    const rows = check(await sb.from("events").select("id, text").in("project_id", mine.map((x) => x.project_id)).like("text", "%" + likeOld + "%").limit(1000)) as any[];
    for (const e of rows) {
      const next = String(e.text).replace(word, (_m, pre) => pre + String(patch.display_name));
      if (next !== e.text) await sb.from("events").update({ text: next }).eq("id", e.id);
    }
  }
  return c.json({ ok: true, projects: mine.length });
});
app.get("/api/keys", async (c) => c.json(await listUserKeys(U(c).id)));
app.post("/api/keys", async (c) => c.json(await createUserKey(U(c).id, (await body(c)).label)));
app.delete("/api/keys/:kid", async (c) => c.json(await revokeUserKey(U(c).id, c.req.param("kid"))));

app.get("/api/projects", async (c) => {
  const rows = check(await sb.from("members").select("role, project:projects(id, name)").eq("user_id", U(c).id)) as any[];
  return c.json(rows.map((r) => ({ ...r.project, role: r.role })));
});

app.post("/api/projects", async (c) => {
  const b = await body(c);
  const name = String(b.name ?? "").replace(/\s+/g, " ").trim().slice(0, 80);
  if (!name) return c.json({ error: "name required" }, 400);
  if (!(await isUnlimitedUser(U(c).id)) && await countOf(sb.from("projects").select("id", { count: "exact", head: true }).eq("owner_id", U(c).id)) >= LIMITS.projectsPerUser)
    return c.json({ error: `limit: ${LIMITS.projectsPerUser} projects per user on the free plan` }, 403);
  const p = check(await sb.from("projects").insert({ name, owner_id: U(c).id }).select("id").single()) as { id: string };
  check(await sb.from("members").insert({ project_id: p.id, user_id: U(c).id, ...(await identityFor(c, b.display_name, "me")), role: "leader" }));
  return c.json({ id: p.id });
});

app.get("/api/projects/:id", member((m) => projectSnapshot(m)));
app.patch("/api/projects/:id", leader(async (m, c) => updateProject(m, await body(c))));
app.post("/api/projects/:id/webhook/test", leader((m) => testWebhook(m)));
app.delete("/api/projects/:id", member((m) => deleteProject(m))); // owner only, enforced in deleteProject

app.put("/api/projects/:id/prd", member(async (m, c) => { const b = await body(c); return updatePrd(m, b.prd ?? "", b.note); }));
app.patch("/api/projects/:id/overview", member(async (m, c) => updateOverview(m, await body(c))));
app.post("/api/projects/:id/updates", member(async (m, c) => postUpdate(m, await body(c))));
app.delete("/api/projects/:id/updates/:uid", member((m, c) => deleteUpdate(m, c.req.param("uid"))));
app.get("/api/projects/:id/prd/versions", member((m) => prdVersions(m.project_id)));
app.get("/api/projects/:id/prd/versions/:v", member((m, c) => prdVersion(m.project_id, c.req.param("v"))));

app.post("/api/projects/:id/tasks", member(async (m, c) => {
  const b = await body(c);
  return createTask(m, { title: b.title, details: b.details, repo: b.repo, branch: b.branch, priority: b.priority, due_date: b.due_date, assignee_id: b.assignee_id, model_hint: b.model_hint, blocked_by: b.blocked_by, criteria: b.criteria });
}));
app.post("/api/projects/:id/tasks/import", leader(async (m, c) => importTasks(m, (await body(c)).markdown)));
app.patch("/api/projects/:id/tasks/:taskId", member(async (m, c) => {
  const b = await body(c);
  await updateTask(m, c.req.param("taskId"), {
    status: b.status, title: b.title, details: b.details, repo: b.repo, branch: b.branch, priority: b.priority, due_date: b.due_date, assignee_id: b.assignee_id, model_hint: b.model_hint, blocked_by: b.blocked_by, criteria: b.criteria,
  }, "human");
  return { ok: true };
}));
app.delete("/api/projects/:id/tasks/:taskId", member((m, c) => deleteTask(m, c.req.param("taskId"))));

app.get("/api/projects/:id/handoffs", member((m, c) =>
  listHandoffs(m.project_id, { q: c.req.query("q"), member: c.req.query("member"), limit: c.req.query("limit"), before: c.req.query("before") })));
// Manual handoff from the dashboard, for chat-only AIs that can't call the API themselves.
app.post("/api/projects/:id/handoffs", member(async (m, c) => {
  const b = await body(c);
  if (!String(b.summary ?? "").trim()) throw new HubError(400, "paste the handoff text first");
  return writeHandoff(m, {
    summary: b.summary, decisions: b.decisions, rejected: b.rejected, in_progress: b.in_progress, next_steps: b.next_steps,
    gotchas: b.gotchas, refs: b.refs, files: b.files, affects: b.affects, model: b.model, repo: b.repo, tool: b.tool || "pasted",
  });
}));
app.get("/api/projects/:id/stats", member((m) => projectStats(m.project_id)));
app.get("/api/projects/:id/decisions", member((m, c) => listDecisions(m.project_id, c.req.query("q"))));
app.delete("/api/projects/:id/handoffs/:hid", member((m, c) => deleteHandoff(m, c.req.param("hid"))));

app.post("/api/projects/:id/messages", member(async (m, c) => {
  const b = await body(c);
  const r = await postMessage(m, { body: b.body, kind: b.kind, to_member_id: b.to_member_id, to_token_id: b.to_token_id, handoff_id: b.handoff_id, task_id: b.task_id, parent_id: b.parent_id, code_ref: b.code_ref, code_snippet: b.code_snippet, due_in_minutes: b.due_in_minutes, links: b.links, attachments: b.attachments }, "human");
  return { id: r.id };
}));
app.patch("/api/projects/:id/messages/:mid", member(async (m, c) => {
  const b = await body(c);
  if (b.ack === true) { await ackMessage(m, c.req.param("mid")); return { ok: true }; }
  if (b.pinned !== undefined) await pinMessage(m, c.req.param("mid"), b.pinned);
  if (b.resolved !== undefined || b.pinned === undefined) await resolveMessage(m, c.req.param("mid"), b.resolved);
  return { ok: true };
}));
app.get("/api/projects/:id/files", member((m) => fileActivity(m.project_id)));
app.get("/api/projects/:id/rev", member((m) => projectRev(m.project_id)));
app.get("/api/projects/:id/digest", member((m, c) => digestMarkdown(m.project_id, c.req.query("hours"))));
app.post("/api/projects/:id/digest/send", leader(async (m, c) => sendDigest(m, (await body(c)).hours)));
app.get("/api/projects/:id/audit", member((m, c) => auditEvents(m, { token_id: c.req.query("token_id"), member_id: c.req.query("member_id"), limit: c.req.query("limit") })));
app.put("/api/projects/:id/share", leader(async (m, c) => setLinkKey(m, "share", (await body(c)).on)));
app.put("/api/projects/:id/github-hook", leader(async (m, c) => {
  const r = await setLinkKey(m, "github", (await body(c)).on) as { key: string | null; secret?: string | null };
  return { key: r.key, secret: r.secret ?? null, url: r.key ? originOf(c) + "/hooks/github/" + r.key : null };
}));
app.delete("/api/projects/:id/messages/:mid", member((m, c) => deleteMessage(m, c.req.param("mid"))));

app.post("/api/projects/:id/repos", member(async (m, c) => addRepo(m, await body(c))));
app.patch("/api/projects/:id/repos/:rid", leader(async (m, c) => updateRepo(m, c.req.param("rid"), await body(c))));
app.delete("/api/projects/:id/repos/:rid", leader((m, c) => deleteRepo(m, c.req.param("rid"))));

// Wake-ups: the caller's own channel (the URL is a secret and is only ever returned masked), and the feed hh watch polls.
app.get("/api/projects/:id/wakeup", member((m) => getWakeup(m)));
app.post("/api/projects/:id/attachments", member(async (m, c) => uploadAttachment(m, await body(c))));
app.get("/api/projects/:id/attachments/:aid", async (c) => { const user = U(c), m = await memberFor(user.id, c.req.param("id")); if (!m) return c.json({ error: "not found" }, 404); return sendFile(c, await getAttachment(m, c.req.param("aid"))); });
app.get("/api/projects/:id/presence", member((m) => presence(m.project_id).then((members) => ({ members }))));
app.put("/api/projects/:id/wakeup", member(async (m, c) => setWakeup(m, await body(c))));
app.post("/api/projects/:id/wakeup/test", member((m) => testWakeup(m)));
app.get("/api/projects/:id/wakeups", member((m, c) => wakeupsFor(m, c.req.query("after"))));
app.patch("/api/projects/:id/members/:mid", member(async (m, c) => updateMember(m, c.req.param("mid"), await body(c))));
app.delete("/api/projects/:id/members/:mid", member((m, c) => removeMember(m, c.req.param("mid"))));

app.post("/api/projects/:id/invites", leader(async (m, c) => {
  const code = randomBytes(9).toString("base64url");
  check(await sb.from("invites").insert({ code, project_id: m.project_id, created_by: U(c).id }));
  return { code };
}));

app.post("/api/join", async (c) => {
  const b = await body(c);
  const code = String(b.code ?? "");
  if (!/^[A-Za-z0-9_-]{6,40}$/.test(code)) return c.json({ error: "invite invalid or expired" }, 400);
  const inv = check(await sb.from("invites").select("*").eq("code", code).maybeSingle()) as any;
  if (!inv || new Date(inv.expires_at) < new Date()) return c.json({ error: "invite invalid or expired" }, 400);
  const existing = await memberFor(U(c).id, inv.project_id);
  if (existing) return c.json({ id: inv.project_id });
  if (!(await isUnlimitedProject(inv.project_id)) && await countOf(sb.from("members").select("id", { count: "exact", head: true }).eq("project_id", inv.project_id)) >= LIMITS.membersPerProject)
    return c.json({ error: "project is full" }, 403);
  const who = await identityFor(c, b.display_name, "member"), display = who.display_name;
  const row = check(await sb.from("members").insert({ project_id: inv.project_id, user_id: U(c).id, ...who, role: "member" }).select("id").single()) as { id: string };
  await logEvent(inv.project_id, row.id, "member_joined", `member:${row.id}`, `${display} joined the project`);
  return c.json({ id: inv.project_id });
});

app.get("/api/projects/:id/tokens", member(async (m) =>
  await tokenRows(m.id)));
/** Lists a member's live tokens with their scope; before migration 0007 every token is full access. */
async function tokenRows(memberId: string) {
  const q = (cols: string) => sb.from("api_tokens").select(cols).eq("member_id", memberId).is("revoked_at", null).order("created_at");
  let r = await q("id, prefix, label, scope, created_at, last_used_at, expires_at");
  if (r.error && (r.error as { code?: string }).code === "42703") r = await q("id, prefix, label, created_at, last_used_at, expires_at");
  return (check(r) as any[]).map((t) => ({ ...t, scope: t.scope === "read" ? "read" : "full" }));
}

app.post("/api/projects/:id/tokens", member(async (m, c) => {
  if (!(await isUnlimitedUser(m.user_id)) && await countOf(sb.from("api_tokens").select("id", { count: "exact", head: true }).eq("member_id", m.id).is("revoked_at", null)) >= LIMITS.tokensPerMember)
    throw new HubError(403, "too many active tokens; revoke one");
  const b = await body(c);
  const raw = newRawToken();
  const days = Number(b.expires_days);
  if (b.expires_days != null && b.expires_days !== "" && !(Number.isInteger(days) && days >= 1 && days <= 365)) throw new HubError(400, "expires_days must be a whole number from 1 to 365");
  const expires_at = days >= 1 ? new Date(Date.now() + days * 86400_000).toISOString() : null;
  if (b.scope != null && b.scope !== "full" && b.scope !== "read") throw new HubError(400, "scope must be full or read");
  const row: Record<string, unknown> = { member_id: m.id, token_hash: hashToken(raw), prefix: raw.slice(0, 7), label: String(b.label ?? "default").replace(/[\[\]\u0000-\u001f]/g, "").trim().slice(0, 40) || "default", expires_at };
  if (b.scope === "read") row.scope = "read";
  const ins = await sb.from("api_tokens").insert(row);
  if (ins.error && (ins.error as { code?: string }).code === "42703") throw new HubError(400, "read-only links need database migration 0007_token_scope.sql; run it in Supabase, or make a full-access link");
  check(ins);
  const base = originOf(c);
  return { token: raw, scope: b.scope === "read" ? "read" : "full", mcp_url: `${base}/mcp`, web_link: `${base}/t/${raw}` }; // shown once
}));

app.delete("/api/projects/:id/tokens/:tokenId", member(async (m, c) => {
  const tid = c.req.param("tokenId");
  if (!isUuid(tid)) throw new HubError(404, "token not found");
  check(await sb.from("api_tokens").update({ revoked_at: new Date().toISOString() }).eq("id", tid).eq("member_id", m.id));
  return { ok: true };
}));

app.get("/api/projects/:id/export.md", async (c) => {
  const m = await requireMember(c, c.req.param("id"));
  if (isResp(m)) return m;
  const { name, markdown } = await exportMarkdown(m);
  const file = name.replace(/[^A-Za-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "project";
  return c.body(markdown, 200, { "content-type": "text/markdown; charset=utf-8", "content-disposition": `attachment; filename="${file}-handoff-hub.md"` });
});

app.onError((e, c) => {
  if (e instanceof HubError) return c.json({ error: e.message }, e.status);
  if (isMissingMigration(e)) return c.json({ error: MIGRATION_MSG }, 503);
  console.error(e);
  return c.json({ error: "server error" }, 500);
});

export default app; // Vercel auto-detects Hono at src/app.ts and needs a default export
