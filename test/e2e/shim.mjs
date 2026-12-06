// Local stand-in for Supabase: real Postgres (PGlite, in memory) with the project's migrations applied, behind
// the small part of the PostgREST and Auth HTTP API that handoff-hub uses. For local end-to-end testing only.
import http from "node:http";
import fs from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";

const PORT = Number(process.env.SHIM_PORT || 8801);
const R = new URL("../../supabase/migrations/", import.meta.url);
const db = new PGlite({ extensions: { pgcrypto } });
await db.exec("create schema auth; create table auth.users(id uuid primary key default gen_random_uuid(), email text, name text unique, created_at timestamptz not null default now());");
for (const f of fs.readdirSync(R).filter((x) => /^\d{4}_.*\.sql$/.test(x)).sort()) await db.exec(fs.readFileSync(new URL(f, R), "utf8"));

const types = {}, pks = {};
for (const r of (await db.query("select table_name t, column_name c, udt_name u from information_schema.columns where table_schema='public'")).rows) (types[r.t] ??= {})[r.c] = r.u;
for (const r of (await db.query(`select c.relname t, a.attname c from pg_index i join pg_class c on c.oid=i.indrelid join pg_namespace n on n.oid=c.relnamespace
  join pg_attribute a on a.attrelid=c.oid and a.attnum=any(i.indkey) where i.indisprimary and n.nspname='public'`)).rows) (pks[r.t] ??= []).push(r.c);
const fks = (await db.query(`select c1.relname t, c2.relname ft, a.attname col from pg_constraint k join pg_class c1 on c1.oid=k.conrelid join pg_class c2 on c2.oid=k.confrelid
  join pg_namespace n on n.oid=c2.relnamespace join pg_attribute a on a.attrelid=k.conrelid and a.attnum=k.conkey[1] where k.contype='f' and n.nspname='public'`)).rows;

const q = (id) => '"' + String(id).replace(/"/g, "") + '"';
const E = (code, message) => Object.assign(new Error(message), { code });
function splitTop(s) {
  const out = []; let depth = 0, cur = "", inq = false;
  for (const ch of s) {
    if (ch === '"') inq = !inq;
    if (!inq && ch === "(") depth++;
    if (!inq && ch === ")") depth--;
    if (!inq && ch === "," && depth === 0) { out.push(cur); cur = ""; } else cur += ch;
  }
  if (cur !== "") out.push(cur);
  return out;
}
const unq = (v) => (v.startsWith('"') && v.endsWith('"') ? v.slice(1, -1).replace(/\\"/g, '"') : v);
const colOf = (t, c) => { if (!types[t]) throw E("42P01", `relation "public.${t}" does not exist`); if (!types[t][c]) throw E("42703", `column ${t}.${c} does not exist`); return q(t) + "." + q(c); };

function cond(t, col, expr, params) {
  let neg = false;
  if (expr.startsWith("not.")) { neg = true; expr = expr.slice(4); }
  const i = expr.indexOf("."), op = expr.slice(0, i), val = expr.slice(i + 1);
  const c = colOf(t, col), ty = types[t][col];
  const P = (v) => { params.push(v); return `$${params.length}::text::${ty}`; };
  let s;
  if (op === "is") s = val === "null" ? `${c} is null` : `${c} is ${val === "true" ? "true" : "false"}`;
  else if (op === "in") { const items = splitTop(val.slice(1, -1)).map(unq); s = items.length ? `${c} in (${items.map(P).join(",")})` : "false"; }
  else if (op === "ilike" || op === "like") { params.push(val.replace(/\*/g, "%")); s = `${c}::text ${op} $${params.length}::text`; }
  else { const m = { eq: "=", neq: "<>", lt: "<", lte: "<=", gt: ">", gte: ">=" }[op]; if (!m) throw E("PGRST100", "shim: unsupported operator " + op); s = `${c} ${m} ${P(val)}`; }
  return neg ? `not (${s})` : s;
}
function selList(t, sel) {
  if (!types[t]) throw E("42P01", `relation "public.${t}" does not exist`);
  if (!sel || sel.trim() === "*") return q(t) + ".*";
  return splitTop(sel).map((raw) => {
    const it = raw.trim();
    const m = it.match(/^(?:(\w+):)?(\w+)(?:!\w+)?\((.*)\)$/s);
    if (m) {
      const alias = m[1] || m[2], ft = m[2], c = fks.filter((f) => f.t === t && f.ft === ft);
      if (c.length !== 1) throw E("PGRST201", `Could not embed because ${c.length} relationships were found for '${t}' and '${ft}'`);
      return `(select to_jsonb(_e) from (select ${selList(ft, m[3])} from ${q(ft)} where ${q(ft)}."id" = ${q(t)}.${q(c[0].col)}) _e) as ${q(alias)}`;
    }
    if (it === "*") return q(t) + ".*";
    const m2 = it.match(/^(?:(\w+):)?(\w+)$/);
    if (!m2) throw E("PGRST100", "shim: cannot parse select item " + it);
    return colOf(t, m2[2]) + (m2[1] ? ` as ${q(m2[1])}` : "");
  }).join(", ");
}

async function rest(req, t, sp, body) {
  if (!types[t]) throw E("42P01", `relation "public.${t}" does not exist`);
  const params = [], where = [];
  let order = "", limit = "", sel = null;
  for (const [k, v] of sp) {
    if (k === "select") sel = v;
    else if (k === "order") order = " order by " + v.split(",").map((o) => { const [c, ...r] = o.split("."); return colOf(t, c) + (r.includes("desc") ? " desc" : " asc") + (r.includes("nullsfirst") ? " nulls first" : r.includes("nullslast") ? " nulls last" : ""); }).join(", ");
    else if (k === "limit") limit += ` limit ${Number(v) | 0}`;
    else if (k === "offset") limit += ` offset ${Number(v) | 0}`;
    else if (k === "on_conflict" || k === "columns") continue;
    else if (k === "or") where.push("(" + splitTop(v.slice(1, -1)).map((p) => { const i = p.indexOf("."); return cond(t, p.slice(0, i), p.slice(i + 1), params); }).join(" or ") + ")");
    else if (k === "and") throw E("PGRST100", "shim: and() not supported");
    else where.push(cond(t, k, v, params));
  }
  const W = where.length ? " where " + where.join(" and ") : "";
  const prefer = String(req.headers.prefer || ""), wantRows = prefer.includes("return=representation");
  const single = String(req.headers.accept || "").includes("vnd.pgrst.object");
  const T = "public." + q(t);
  let rows, count = null, status = 200;
  if (req.method === "GET" || req.method === "HEAD") {
    if (prefer.includes("count=exact")) count = (await db.query(`select count(*)::int n from ${T} as ${q(t)}${W}`, params)).rows[0].n;
    rows = req.method === "HEAD" ? [] : (await db.query(`select ${selList(t, sel)} from ${T} as ${q(t)}${W}${order}${limit}`, params)).rows;
  } else {
    let dml;
    if (req.method === "POST") {
      const arr = Array.isArray(body) ? body : [body];
      const cols = [...new Set(arr.flatMap((r) => Object.keys(r)))]; cols.forEach((c) => colOf(t, c));
      params.push(JSON.stringify(arr));
      let conflict = "";
      if (prefer.includes("resolution=ignore-duplicates")) conflict = " on conflict do nothing";
      else if (prefer.includes("resolution=merge-duplicates")) {
        const pk = (sp.get("on_conflict") ? sp.get("on_conflict").split(",") : pks[t]), upd = cols.filter((c) => !pk.includes(c));
        conflict = ` on conflict (${pk.map(q).join(",")}) ` + (upd.length ? "do update set " + upd.map((c) => `${q(c)} = excluded.${q(c)}`).join(", ") : "do nothing");
      }
      dml = `insert into ${T} (${cols.map(q).join(",")}) select ${cols.map(q).join(",")} from json_populate_recordset(null::${T}, $${params.length}::text::json)${conflict}`;
      status = 201;
    } else if (req.method === "PATCH") {
      const cols = Object.keys(body); cols.forEach((c) => colOf(t, c));
      if (!cols.length) throw E("PGRST100", "empty update");
      params.push(JSON.stringify(body));
      dml = `update ${T} as ${q(t)} set (${cols.map(q).join(",")}) = (select ${cols.map(q).join(",")} from json_populate_record(null::${T}, $${params.length}::text::json))${W}`;
    } else if (req.method === "DELETE") dml = `delete from ${T} as ${q(t)}${W}`;
    else throw E("PGRST100", "method");
    rows = (await db.query(`with _r as (${dml} returning *) select ${wantRows ? selList(t, sel) : "1 as _"} from _r as ${q(t)}`, params)).rows;
    if (!wantRows) return { status: status === 201 ? 201 : 204, body: null, count };
  }
  if (single) {
    if (rows.length !== 1) return { status: 406, body: { code: "PGRST116", message: "JSON object requested, multiple (or no) rows returned", details: `The result contains ${rows.length} rows`, hint: null }, count };
    return { status, body: rows[0], count };
  }
  return { status, body: rows, count };
}

const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*", "access-control-expose-headers": "content-range" };
http.createServer(async (req, res) => {
  const u = new URL(req.url, "http://x");
  const send = (status, body, extra = {}) => { res.writeHead(status, { "content-type": "application/json", ...CORS, ...extra }); res.end(body == null || req.method === "HEAD" ? undefined : JSON.stringify(body)); };
  if (req.method === "OPTIONS") return send(204, null);
  let raw = ""; for await (const ch of req) raw += ch;
  try {
    if (u.pathname === "/auth/v1/user") {
      const m = String(req.headers.authorization || "").match(/^Bearer dev-([a-z0-9]{1,20})$/);
      if (!m) return send(401, { code: 401, msg: "invalid JWT", message: "invalid JWT" });
      const r = (await db.query("insert into auth.users(name, email) values($1, $2) on conflict (name) do update set email = excluded.email returning id", [m[1], m[1] + "@dev.local"])).rows[0];
      return send(200, { id: r.id, aud: "authenticated", role: "authenticated", email: m[1] + "@dev.local", app_metadata: { provider: "github" }, user_metadata: { user_name: m[1], name: m[1], full_name: m[1] } });
    }
    // Refresh tokens look like "rt-<name>" and trade for the access token "dev-<name>".
    if (u.pathname === "/auth/v1/token" && u.searchParams.get("grant_type") === "refresh_token") {
      const m = String((raw ? JSON.parse(raw) : {}).refresh_token || "").match(/^rt-([a-z0-9]{1,20})$/);
      if (!m) return send(400, { error: "invalid_grant", error_description: "Invalid Refresh Token" });
      return send(200, { access_token: "dev-" + m[1], refresh_token: "rt-" + m[1], expires_in: 3600, token_type: "bearer", user: { id: "x" } });
    }
    if (u.pathname === "/auth/v1/logout") return send(204, null);
    const adm = u.pathname.match(/^\/auth\/v1\/admin\/users\/([0-9a-f-]{36})$/);
    if (adm) {
      const r = (await db.query("select id, name, email from auth.users where id = $1", [adm[1]])).rows[0];
      if (!r) return send(404, { code: 404, msg: "User not found" });
      return send(200, { id: r.id, aud: "authenticated", role: "authenticated", email: r.email, app_metadata: { provider: "github" }, user_metadata: { user_name: r.name, name: r.name } });
    }
    // admin user list (paged), as supabase-js auth.admin.listUsers calls it
    if (u.pathname === "/auth/v1/admin/users" && req.method === "GET") {
      const per = Number(u.searchParams.get("per_page") || 50), page = Number(u.searchParams.get("page") || 1);
      const total = (await db.query("select count(*)::int n from auth.users")).rows[0].n;
      const rs = (await db.query("select id, name, email, created_at from auth.users order by created_at limit $1 offset $2", [per, (page - 1) * per])).rows;
      return send(200, { users: rs.map((r) => ({ id: r.id, aud: "authenticated", email: r.email, created_at: r.created_at, last_sign_in_at: r.created_at, app_metadata: { provider: "github" }, user_metadata: { user_name: r.name } })), aud: "authenticated" }, { "x-total-count": String(total) });
    }
    // Postgres functions: POST /rest/v1/rpc/<name> with named arguments
    const fn = u.pathname.match(/^\/rest\/v1\/rpc\/(\w+)$/);
    if (fn && req.method === "POST") {
      const args = raw ? JSON.parse(raw) : {}, keys = Object.keys(args);
      const r = await db.query("select " + q(fn[1]) + "(" + keys.map((k, i) => q(k) + " => $" + (i + 1)).join(", ") + ") as v", keys.map((k) => args[k]));
      return send(200, r.rows[0] && r.rows[0].v !== undefined ? r.rows[0].v : null);
    }
    const m = u.pathname.match(/^\/rest\/v1\/(\w+)$/);
    if (!m) return send(404, { code: "PGRST125", message: "shim: unknown path " + u.pathname });
    const out = await rest(req, m[1], u.searchParams, raw ? JSON.parse(raw) : null);
    send(out.status, out.body, out.count == null ? {} : { "content-range": "*/" + out.count });
  } catch (e) {
    const code = e.code || "XX000";
    if (process.env.SHIM_LOG) console.log("ERR", req.method, req.url, code, e.message);
    send(code === "23505" ? 409 : code === "42P01" ? 404 : 400, { code, message: e.message, details: e.detail ?? null, hint: null });
  }
}).listen(PORT, () => console.log("supabase shim on http://localhost:" + PORT));
