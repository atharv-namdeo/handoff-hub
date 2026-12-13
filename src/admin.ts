// Owner-only /admin: site traffic, users, projects and agent activity.
// The password lives only in the ADMIN_PASSWORD environment variable; without it /admin does not exist (404).
// Traffic is counted here, without cookies or stored IPs: daily counters plus a daily one-way visitor hash.
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import type { Context } from "hono";
import { sb } from "./db.js";
import { unlimitedStatus } from "./plan.js";

const DAY_MS = 86_400_000;
const today = () => new Date().toISOString().slice(0, 10);
const esc = (v: unknown) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string));
const sha = (s: string) => createHash("sha256").update(s).digest();
const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|linkedinbot|whatsapp|telegram|discord|curl|wget|python|go-http|node-fetch|headless/i;

// ---- traffic counting ----
const PAGES = /^\/(?:$|for\/[\w-]+$|quickstart$|start$)/;
/** Counts a hit. Never throws and never holds the response up for long. */
export async function recordHit(c: Context) {
  try {
    if (c.req.method !== "GET") return;
    const url = new URL(c.req.url), path = url.pathname;
    let kind: "page" | "cli" | "install" | null = null;
    if (PAGES.test(path)) kind = "page";
    else if (path === "/hh.mjs") kind = "cli";
    else if (/^\/t\/[^/]+\/install\.(sh|ps1)$/.test(path)) kind = "install";
    if (!kind) return;
    const ua = c.req.header("user-agent") ?? "", bot = BOT.test(ua), d = today(), keys: string[] = [];
    if (kind === "page") {
      if (bot) keys.push("bot");
      else {
        keys.push("view", "page:" + path);
        const ref = c.req.header("referer");
        if (ref) { try { const h = new URL(ref).hostname.replace(/^www\./, "").replace(/^lnkd\.in$/, "linkedin.com"); if (h && h !== url.hostname.replace(/^www\./, "")) keys.push("ref:" + h.slice(0, 80)); } catch { /* not a URL */ } }
        const utm = url.searchParams.get("utm_source"); if (utm) keys.push("ref:" + utm.toLowerCase().replace(/[^a-z0-9._-]/g, "").slice(0, 40));
        const cc = c.req.header("x-vercel-ip-country"); if (cc && /^[A-Z]{2}$/.test(cc)) keys.push("country:" + cc);
      }
    } else keys.push(kind);
    const work: PromiseLike<unknown>[] = keys.map((k) => sb.rpc("bump_stat", { d, k }));
    if (kind === "page" && !bot) {
      const ip = (c.req.header("x-forwarded-for") ?? "").split(",")[0].trim();
      const vid = createHmac("sha256", process.env.SUPABASE_SERVICE_ROLE_KEY ?? "hh").update(d + "|" + ip + "|" + ua).digest("hex").slice(0, 32);
      work.push(sb.from("site_visitors").upsert({ day: d, vid }, { ignoreDuplicates: true }));
    }
    await Promise.race([Promise.allSettled(work.map((w) => Promise.resolve(w))), new Promise((r) => setTimeout(r, 400))]);
  } catch { /* counting must never break a page */ }
}

// ---- sign-in ----
const COOKIE = "hh_admin", TTL_S = 12 * 3600;
const adminKey = () => sha("hh-admin|" + (process.env.ADMIN_PASSWORD ?? "") + "|" + (process.env.SUPABASE_SERVICE_ROLE_KEY ?? ""));
const sign = (exp: number) => createHmac("sha256", adminKey()).update("admin|" + exp).digest("base64url");
export const adminEnabled = () => !!process.env.ADMIN_PASSWORD;
export function passwordOk(given: unknown) {
  const want = process.env.ADMIN_PASSWORD;
  if (!want || typeof given !== "string") return false;
  return timingSafeEqual(sha(given), sha(want));
}
export function sessionCookie(secure: boolean) {
  const exp = Math.floor(Date.now() / 1000) + TTL_S;
  return `${COOKIE}=${exp}.${sign(exp)}; Path=/admin; HttpOnly; SameSite=Strict; Max-Age=${TTL_S}${secure ? "; Secure" : ""}`;
}
export const clearCookie = (secure: boolean) => `${COOKIE}=; Path=/admin; HttpOnly; SameSite=Strict; Max-Age=0${secure ? "; Secure" : ""}`;
export function signedIn(c: Context) {
  const raw = (c.req.header("cookie") ?? "").split(/;\s*/).find((x) => x.startsWith(COOKIE + "="))?.slice(COOKIE.length + 1) ?? "";
  const [e, s] = raw.split(".");
  const exp = Number(e);
  if (!exp || !s || exp < Date.now() / 1000) return false;
  const want = Buffer.from(sign(exp)), got = Buffer.from(s);
  return want.length === got.length && timingSafeEqual(want, got);
}

// ---- numbers ----
async function count(table: string, f?: (q: any) => any) {
  let q: any = sb.from(table).select("*", { count: "exact", head: true });
  if (f) q = f(q);
  const r = await q;
  return r.error ? null : (r.count ?? 0);
}
async function rows(table: string, cols: string, f?: (q: any) => any, limit = 5000) {
  let q: any = sb.from(table).select(cols);
  if (f) q = f(q);
  const r = await q.limit(limit);
  return r.error ? [] : (r.data as any[]);
}
async function allUsers(): Promise<{ id: string; login: string; created_at: string; last: string | null }[] | null> {
  const out: any[] = [];
  for (let page = 1; page <= 20; page++) {
    const r = await sb.auth.admin.listUsers({ page, perPage: 1000 }).catch(() => null);
    if (!r || r.error) return out.length ? out : null;
    const us = r.data.users;
    out.push(...us.map((u: any) => ({ id: u.id, login: u.user_metadata?.user_name ?? u.user_metadata?.name ?? "", created_at: u.created_at, last: u.last_sign_in_at ?? null })));
    if (us.length < 1000) break;
  }
  return out;
}

export async function adminStats() {
  const since30 = new Date(Date.now() - 30 * DAY_MS).toISOString(), d30 = since30.slice(0, 10);
  const active5 = new Date(Date.now() - 5 * 60_000).toISOString(), active24 = new Date(Date.now() - DAY_MS).toISOString();
  const [users, projects, members, tokens, tasks, handoffs30, stats, visitors,
    nHandoffs, nMessages, nTasks, nRepos, nAttach, events24] = await Promise.all([
    allUsers(),
    rows("projects", "id, name, created_at, frozen"),
    rows("members", "id, project_id, user_id, display_name, created_at"),
    rows("api_tokens", "id, member_id, label, last_used_at, last_tool, created_at, revoked_at", (q) => q.is("revoked_at", null)),
    rows("tasks", "project_id, status, created_at"),
    rows("handoffs", "project_id, created_at", (q) => q.gte("created_at", since30)),
    rows("site_stats", "day, key, n", (q) => q.gte("day", d30), 20000),
    rows("site_visitors", "day", (q) => q.gte("day", d30), 100000),
    count("handoffs"), count("messages"), count("tasks"), count("repos"), count("attachments"),
    count("events", (q) => q.gte("created_at", active24)),
  ]);
  const unlimited = await unlimitedStatus().catch(() => ({ listed: 0, matched: 0, unmatched: [] as string[] }));
  const days: string[] = []; for (let i = 29; i >= 0; i--) days.push(new Date(Date.now() - i * DAY_MS).toISOString().slice(0, 10));
  const perDay = (list: { created_at?: string; day?: string }[], key: "created_at" | "day") => {
    const m = new Map(days.map((d) => [d, 0])); for (const x of list) { const d = String((x as any)[key] ?? "").slice(0, 10); if (m.has(d)) m.set(d, m.get(d)! + 1); } return days.map((d) => m.get(d)!);
  };
  const statDay = (k: string) => days.map((d) => stats.filter((s) => s.day?.slice(0, 10) === d && s.key === k).reduce((a, s) => a + Number(s.n), 0));
  const statTop = (prefix: string, n = 10) => {
    const m = new Map<string, number>(); for (const s of stats) if (s.key.startsWith(prefix)) m.set(s.key.slice(prefix.length), (m.get(s.key.slice(prefix.length)) ?? 0) + Number(s.n));
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n);
  };
  const userIds = users ? users.map((u) => u.id) : [...new Set(members.map((m) => m.user_id))];
  const memberUsers = new Set(members.map((m) => m.user_id));
  const byProject = new Map<string, { name: string; created_at: string; frozen: boolean; members: number; tasks: number; done: number; handoffs30: number; agents: number; last: string | null }>();
  for (const p of projects) byProject.set(p.id, { name: p.name, created_at: p.created_at, frozen: !!p.frozen, members: 0, tasks: 0, done: 0, handoffs30: 0, agents: 0, last: null });
  const memberProject = new Map(members.map((m) => [m.id, m.project_id]));
  for (const m of members) { const p = byProject.get(m.project_id); if (p) p.members++; }
  for (const t of tasks) { const p = byProject.get(t.project_id); if (p) { p.tasks++; if (t.status === "done") p.done++; } }
  for (const h of handoffs30) { const p = byProject.get(h.project_id); if (p) p.handoffs30++; }
  for (const t of tokens) { const p = byProject.get(memberProject.get(t.member_id) ?? ""); if (p) { p.agents++; if (t.last_used_at && (!p.last || t.last_used_at > p.last)) p.last = t.last_used_at; } }
  const toolCount = new Map<string, number>(); for (const t of tokens) { const k = t.last_tool || "unknown"; toolCount.set(k, (toolCount.get(k) ?? 0) + 1); }
  const statusCount = new Map<string, number>(); for (const t of tasks) statusCount.set(t.status, (statusCount.get(t.status) ?? 0) + 1);
  return {
    totals: {
      users: userIds.length, users_with_project: memberUsers.size, projects: projects.length, members: members.length,
      agents: tokens.length, agents_active_now: tokens.filter((t) => t.last_used_at && t.last_used_at >= active5).length,
      agents_active_24h: tokens.filter((t) => t.last_used_at && t.last_used_at >= active24).length,
      tasks: nTasks, handoffs: nHandoffs, messages: nMessages, repos: nRepos, attachments: nAttach, events_24h: events24,
      views_30d: statDay("view").reduce((a, b) => a + b, 0), visitors_30d: visitors.length,
      cli_30d: statDay("cli").reduce((a, b) => a + b, 0), installs_30d: statDay("install").reduce((a, b) => a + b, 0),
      bots_30d: statDay("bot").reduce((a, b) => a + b, 0),
    },
    days,
    series: {
      views: statDay("view"), visitors: perDay(visitors, "day"),
      signups: users ? perDay(users, "created_at") : perDay(members, "created_at"),
      projects: perDay(projects, "created_at"), handoffs: perDay(handoffs30, "created_at"),
    },
    top: { pages: statTop("page:"), referrers: statTop("ref:"), countries: statTop("country:") },
    tools: [...toolCount.entries()].sort((a, b) => b[1] - a[1]),
    task_status: [...statusCount.entries()],
    recent_users: users ? users.slice().sort((a, b) => (b.created_at > a.created_at ? 1 : -1)).slice(0, 15) : null,
    projects: [...byProject.values()].sort((a, b) => (b.handoffs30 - a.handoffs30) || ((b.last ?? "") > (a.last ?? "") ? 1 : -1)).slice(0, 25),
    traffic_ready: stats.length > 0 || visitors.length > 0,
    unlimited,
  };
}

// ---- pages ----
const CSS = `:root{color-scheme:dark;--bg:#0b0b0c;--card:#141416;--line:rgba(255,255,255,.08);--fg:#ecebe7;--mut:#9a9893;--faint:#5f5e5a;--acc:#b9d3c8;--sans:Inter,system-ui,-apple-system,"Segoe UI",sans-serif;--mono:"JetBrains Mono",ui-monospace,Menlo,Consolas,monospace}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:14px/1.5 var(--sans)}main{max-width:1180px;margin:0 auto;padding:36px 20px 80px}
h1{font-size:24px;margin:0;font-weight:600;letter-spacing:-.02em}h2{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--mut);font-weight:500;margin:34px 0 12px}
.top{display:flex;align-items:center;gap:12px}.top .sp{flex:1}.sub{color:var(--mut);font-size:13px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:10px}
.card{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:14px 16px}
.k{font-size:12px;color:var(--mut)}.v{font-size:26px;font-weight:600;letter-spacing:-.02em;margin-top:2px;font-variant-numeric:tabular-nums}.s{font-size:12px;color:var(--faint)}
.charts{display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:10px}
.bars{display:flex;align-items:flex-end;gap:2px;height:90px;margin-top:10px}.bars i{flex:1;background:var(--acc);opacity:.75;border-radius:2px 2px 0 0;min-height:1px}
.axis{display:flex;justify-content:space-between;font:11px var(--mono);color:var(--faint);margin-top:4px}
table{width:100%;border-collapse:collapse;font-size:13px}td,th{text-align:left;padding:7px 8px;border-bottom:1px solid var(--line);vertical-align:top}th{font-weight:500;color:var(--mut);font-size:11px;letter-spacing:.08em;text-transform:uppercase}
td.n{text-align:right;font-variant-numeric:tabular-nums;font-family:var(--mono)}
.two{display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:10px}
button,input{font:inherit}input{width:100%;height:40px;border-radius:8px;border:1px solid var(--line);background:#0f0f11;color:var(--fg);padding:0 12px}
button{height:36px;padding:0 14px;border-radius:8px;border:1px solid var(--line);background:var(--card);color:var(--fg);cursor:pointer}button.pri{background:var(--fg);color:#0b0b0c;border-color:var(--fg);font-weight:600}
.warn{color:#d6b97e}.err{color:#e38f84;font-size:13px;margin:8px 0 0}`;
const shell = (title: string, body: string) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><title>${esc(title)}</title><style>${CSS}</style></head><body><main>${body}</main></body></html>`;

export const loginPage = (error?: string) => shell("Handoff admin", `
<div style="max-width:360px;margin:12vh auto 0" class="card"><h1 style="font-size:20px;margin-bottom:6px">Handoff admin</h1><p class="sub" style="margin:0 0 16px">Owner only.</p>
<form method="post" action="/admin/login"><input type="password" name="password" placeholder="Password" autocomplete="current-password" autofocus required>
${error ? `<p class="err">${esc(error)}</p>` : ""}<div style="margin-top:14px"><button class="pri" type="submit">Sign in</button></div></form></div>`);

const fmt = (n: number | null) => n == null ? "–" : n.toLocaleString("en-US");
const ago = (iso: string | null) => { if (!iso) return "never"; const s = (Date.now() - Date.parse(iso)) / 1000; return s < 90 ? "just now" : s < 5400 ? Math.round(s / 60) + " min ago" : s < 129600 ? Math.round(s / 3600) + " h ago" : Math.round(s / 86400) + " d ago"; };
const card = (k: string, v: number | null, s = "") => `<div class="card"><div class="k">${esc(k)}</div><div class="v">${fmt(v)}</div>${s ? `<div class="s">${esc(s)}</div>` : ""}</div>`;
function chart(title: string, vals: number[], days: string[]) {
  const max = Math.max(1, ...vals), sum = vals.reduce((a, b) => a + b, 0);
  return `<div class="card"><div class="top"><span class="k">${esc(title)}</span><span class="sp"></span><span class="s">${fmt(sum)} in 30 days · today ${fmt(vals[vals.length - 1])}</span></div>
<div class="bars">${vals.map((v, i) => `<i style="height:${Math.round((v / max) * 100)}%" title="${esc(days[i])}: ${v}"></i>`).join("")}</div><div class="axis"><span>${esc(days[0].slice(5))}</span><span>today</span></div></div>`;
}
const list = (title: string, items: [string, number][], empty: string) => `<div class="card"><div class="k" style="margin-bottom:6px">${esc(title)}</div>${items.length ? `<table>${items.map(([k, n]) => `<tr><td>${esc(k)}</td><td class="n">${fmt(n)}</td></tr>`).join("")}</table>` : `<p class="s" style="margin:4px 0 0">${esc(empty)}</p>`}</div>`;

export function adminPage(d: Awaited<ReturnType<typeof adminStats>>) {
  const t = d.totals;
  return shell("Handoff admin", `
<div class="top"><h1>Handoff admin</h1><span class="sub">${esc(new Date().toUTCString())}</span><span class="sp"></span><a href="/admin" style="color:var(--mut);margin-right:10px">Refresh</a><form method="post" action="/admin/logout" style="margin:0"><button type="submit">Sign out</button></form></div>
<p class="s" style="margin:10px 0 0">Unlimited accounts: ${d.unlimited.listed ? `${d.unlimited.matched} of ${d.unlimited.listed} listed matched${d.unlimited.unmatched.length ? ` · not matched yet: ${esc(d.unlimited.unmatched.join(", "))} (signed in with GitHub under that exact username?)` : ""}` : "none (UNLIMITED_USERS is not set in this deployment)"}</p>
<h2>People and projects</h2><div class="grid">
${card("Users", t.users, `${fmt(t.users_with_project)} in a project`)}${card("Projects", t.projects)}${card("Memberships", t.members)}
${card("Agent links", t.agents, `${fmt(t.agents_active_24h)} active in 24 h`)}${card("Agents active now", t.agents_active_now, "last 5 minutes")}
${card("Tasks", t.tasks)}${card("Handoffs", t.handoffs)}${card("Messages", t.messages)}${card("Repositories", t.repos)}${card("Activity, 24 h", t.events_24h, "events")}</div>
<h2>Traffic, last 30 days</h2>${d.traffic_ready ? "" : `<p class="warn" style="margin:0 0 10px">No traffic recorded yet. If this stays empty, run migration 0013_site_stats.sql in Supabase.</p>`}<div class="grid">
${card("Page views", t.views_30d)}${card("Unique visitors", t.visitors_30d, "counted per day")}${card("CLI downloads", t.cli_30d)}${card("Installer runs", t.installs_30d)}${card("Bot hits", t.bots_30d, "not in views")}</div>
<h2>Trends</h2><div class="charts">${chart("Page views", d.series.views, d.days)}${chart("Unique visitors", d.series.visitors, d.days)}${chart("Sign-ups", d.series.signups, d.days)}${chart("New projects", d.series.projects, d.days)}${chart("Handoffs", d.series.handoffs, d.days)}</div>
<h2>Where visitors come from</h2><div class="two">${list("Referrers", d.top.referrers, "No referrers yet (direct visits do not send one).")}${list("Pages", d.top.pages, "No page views yet.")}${list("Countries", d.top.countries, "Shown once Vercel reports a country.")}</div>
<h2>Agents and tasks</h2><div class="two">${list("Agent tools", d.tools, "No agents connected yet.")}${list("Tasks by status", d.task_status as [string, number][], "No tasks yet.")}</div>
<h2>Recent sign-ups</h2><div class="card">${d.recent_users ? (d.recent_users.length ? `<table><tr><th>GitHub</th><th>Signed up</th><th>Last sign-in</th></tr>${d.recent_users.map((u) => `<tr><td>${esc(u.login || "(no username)")}</td><td>${esc(ago(u.created_at))}</td><td>${esc(ago(u.last))}</td></tr>`).join("")}</table>` : `<p class="s" style="margin:0">No users yet.</p>`) : `<p class="s" style="margin:0">The sign-up list needs the service role key; counts above use project memberships instead.</p>`}</div>
<h2>Most active projects</h2><div class="card" style="overflow-x:auto">${d.projects.length ? `<table><tr><th>Project</th><th>Members</th><th>Agents</th><th>Tasks (done)</th><th>Handoffs 30 d</th><th>Last agent activity</th><th>Created</th></tr>${d.projects.map((p) => `<tr><td>${esc(p.name)}${p.frozen ? ' <span class="warn">frozen</span>' : ""}</td><td class="n">${p.members}</td><td class="n">${p.agents}</td><td class="n">${p.tasks} (${p.done})</td><td class="n">${p.handoffs30}</td><td>${esc(ago(p.last))}</td><td>${esc(ago(p.created_at))}</td></tr>`).join("")}</table>` : `<p class="s" style="margin:0">No projects yet.</p>`}</div>
<p class="s" style="margin-top:28px">Traffic is counted by Handoff itself: no cookies, no stored IP addresses; a visitor is a one-way hash that changes daily. Bots and link previews are counted separately.</p>`);
}
