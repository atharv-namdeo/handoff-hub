// Terminal sign-in for people. A person signs in once in the browser (GitHub), and a terminal gets a personal key
// ("hhu_...") that works on every /api route as that person, with that person's role in each project. Keys are
// made by a device login (the terminal shows a short code, the person approves it in the dashboard) or directly in
// the dashboard. Only a hash of a key is stored, except for the few minutes between approval and the terminal
// picking it up.
import { randomBytes } from "node:crypto";
import { sb, check, countOf, hashToken } from "./db.js";
import { HubError } from "./service.js";

const KEY_RE = /^hhu_[A-Za-z0-9_-]{20,80}$/;
const CODE_CHARS = "BCDFGHJKLMNPQRSTVWXZ23456789";
const MAX_KEYS = 10;
const label = (v: unknown) => String(v ?? "terminal").replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 60) || "terminal";
const userCode = () => { const b = randomBytes(8); let s = ""; for (let i = 0; i < 8; i++) s += CODE_CHARS[b[i] % CODE_CHARS.length]; return s.slice(0, 4) + "-" + s.slice(4); };
const normCode = (v: unknown) => { const s = String(v ?? "").toUpperCase().replace(/[^A-Z0-9]/g, ""); return s.length === 8 ? s.slice(0, 4) + "-" + s.slice(4) : null; };

/** POST /cli/login: a terminal asks to sign in. Returns the secret it polls with and the short code the person checks. */
export async function startDeviceLogin(labelRaw: unknown) {
  const code = randomBytes(24).toString("base64url"), uc = userCode();
  check(await sb.from("device_logins").insert({ code_hash: hashToken(code), user_code: uc, label: label(labelRaw) }));
  await sb.from("device_logins").delete().lt("expires_at", new Date(Date.now() - 3_600_000).toISOString()); // housekeeping
  return { device_code: code, user_code: uc, expires_in: 600, interval: 3 };
}

/** POST /cli/login/poll: pending until the person approves; then hands over the key exactly once. */
export async function pollDeviceLogin(code: unknown): Promise<{ status: "pending" } | { status: "ok"; key: string }> {
  if (typeof code !== "string" || code.length < 20 || code.length > 100) throw new HubError(400, "device_code required");
  const row = check(await sb.from("device_logins").select("*").eq("code_hash", hashToken(code)).maybeSingle()) as any;
  if (!row) throw new HubError(404, "unknown or already used login; start again");
  const drop = () => sb.from("device_logins").delete().eq("code_hash", row.code_hash);
  if (row.denied) { await drop(); throw new HubError(403, "the sign-in was denied in the browser"); }
  if (Date.parse(row.expires_at) < Date.now()) { await drop(); throw new HubError(404, "the sign-in code expired; start again"); }
  if (!row.key_raw) return { status: "pending" };
  await drop();
  return { status: "ok", key: row.key_raw };
}

/** POST /api/device: the signed-in person approves (or denies) the code their terminal shows. */
export async function approveDeviceLogin(userId: string, codeRaw: unknown, approve: unknown) {
  const uc = normCode(codeRaw);
  const row = uc && check(await sb.from("device_logins").select("code_hash, label, user_id, expires_at").eq("user_code", uc).maybeSingle()) as any;
  if (!row || row.user_id || Date.parse(row.expires_at) < Date.now()) throw new HubError(404, "that code was not found or has expired; run the login command again");
  if (approve === false) { check(await sb.from("device_logins").update({ denied: true }).eq("code_hash", row.code_hash)); return { ok: true, approved: false }; }
  const { key } = await createUserKey(userId, row.label);
  check(await sb.from("device_logins").update({ user_id: userId, key_raw: key }).eq("code_hash", row.code_hash).is("user_id", null));
  return { ok: true, approved: true, label: row.label as string };
}

export async function createUserKey(userId: string, labelRaw: unknown): Promise<{ key: string }> {
  if (await countOf(sb.from("user_keys").select("id", { count: "exact", head: true }).eq("user_id", userId).is("revoked_at", null)) >= MAX_KEYS)
    throw new HubError(403, `at most ${MAX_KEYS} terminal sign-ins; revoke one in Settings, Connect your AI`);
  const raw = "hhu_" + randomBytes(24).toString("base64url");
  check(await sb.from("user_keys").insert({ user_id: userId, key_hash: hashToken(raw), prefix: raw.slice(0, 8), label: label(labelRaw) }));
  return { key: raw };
}

export async function listUserKeys(userId: string) {
  return check(await sb.from("user_keys").select("id, prefix, label, created_at, last_used_at").eq("user_id", userId).is("revoked_at", null).order("created_at")) as any[];
}

export async function revokeUserKey(userId: string, id: unknown) {
  if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id)) throw new HubError(404, "key not found");
  check(await sb.from("user_keys").update({ revoked_at: new Date().toISOString() }).eq("id", id).eq("user_id", userId));
  return { ok: true };
}

/** The person a personal key belongs to, shaped like a Supabase Auth user. Null for anything that is not a live key. */
export async function userByKey(raw: string) {
  if (!KEY_RE.test(raw)) return null;
  const row = check(await sb.from("user_keys").select("id, user_id, last_used_at").eq("key_hash", hashToken(raw)).is("revoked_at", null).maybeSingle()) as any;
  if (!row) return null;
  if (!row.last_used_at || Date.now() - Date.parse(row.last_used_at) > 60_000)
    await sb.from("user_keys").update({ last_used_at: new Date().toISOString() }).eq("id", row.id);
  const { data } = await sb.auth.admin.getUserById(row.user_id);
  return data.user ?? null;
}
