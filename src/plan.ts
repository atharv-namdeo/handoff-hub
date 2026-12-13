// Plan limits, and the accounts exempt from them.
// UNLIMITED_USERS (comma-separated GitHub usernames or Supabase user ids) lifts the plan caps for those accounts and
// for every project they own. It never lifts size limits on single items or abuse rate limits.
import { sb } from "./db.js";

let cache = { key: "", ids: new Set<string>(), at: 0, missing: 0, found: new Set<string>() };
// Resolved usernames are kept 5 minutes; a username not found yet (no sign-in so far) is looked up again after 15 s.
const TTL_MS = 5 * 60_000, RETRY_MS = 15_000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The GitHub usernames an account carries (GitHub sign-in stores it in a few places), lowercased; empty if not GitHub. */
function githubLogins(u: any): string[] {
  const viaGithub = u?.app_metadata?.provider === "github" || (u?.app_metadata?.providers ?? []).includes("github") || (u?.identities ?? []).some((i: any) => i?.provider === "github");
  if (!viaGithub) return [];
  const names = [u?.user_metadata?.user_name, u?.user_metadata?.preferred_username,
    ...(u?.identities ?? []).filter((i: any) => i?.provider === "github").flatMap((i: any) => [i?.identity_data?.user_name, i?.identity_data?.preferred_username])];
  return [...new Set(names.filter((x) => typeof x === "string" && x).map((x: string) => x.toLowerCase()))];
}

/** User ids exempt from plan limits. GitHub usernames are resolved through Supabase Auth (cached; see isUnlimitedUser). */
export async function unlimitedIds(): Promise<Set<string>> {
  const raw = (process.env.UNLIMITED_USERS ?? "").trim();
  if (!raw) return new Set();
  const age = Date.now() - cache.at;
  if (cache.key === raw && age < (cache.missing ? RETRY_MS : TTL_MS)) return cache.ids;
  const items = raw.split(/[\s,]+/).filter(Boolean);
  const ids = new Set(items.filter((x) => UUID.test(x)).map((x) => x.toLowerCase()));
  const logins = new Set(items.filter((x) => !UUID.test(x)).map((x) => x.toLowerCase()));
  const found = new Set<string>();
  if (logins.size) {
    for (let page = 1; page <= 20; page++) {
      const r = await sb.auth.admin.listUsers({ page, perPage: 1000 }).catch(() => null);
      if (!r || r.error) break;
      for (const u of r.data.users as any[]) {
        // Only GitHub identities count: the username is GitHub's, not something a user typed.
        const match = githubLogins(u).filter((l) => logins.has(l));
        if (match.length) { ids.add(String(u.id).toLowerCase()); match.forEach((l) => found.add(l)); }
      }
      if (r.data.users.length < 1000) break;
    }
  }
  cache = { key: raw, ids, at: Date.now(), missing: [...logins].filter((l) => !found.has(l)).length, found };
  return ids;
}

// Per-account answers for usernames the cached list has not matched yet (someone who signed up after it was built).
const one = new Map<string, { ok: boolean; at: number }>();
export async function isUnlimitedUser(userId: string | null | undefined) {
  if (!userId) return false;
  const id = String(userId).toLowerCase(), ids = await unlimitedIds();
  if (ids.has(id)) return true;
  if (!cache.missing) return false;
  const hit = one.get(id);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.ok;
  const logins = new Set((process.env.UNLIMITED_USERS ?? "").split(/[\s,]+/).filter((x) => x && !UUID.test(x)).map((x) => x.toLowerCase()));
  const r = await sb.auth.admin.getUserById(id).catch(() => null);
  const u: any = r && !r.error ? r.data.user : null;
  const ok = !!u && githubLogins(u).some((l) => logins.has(l));
  if (one.size > 5000) one.clear();
  one.set(id, { ok, at: Date.now() });
  if (ok) { cache.ids.add(id); githubLogins(u).filter((l) => logins.has(l)).forEach((l) => cache.found.add(l)); cache.missing = [...logins].filter((l) => !cache.found.has(l)).length; }
  return ok;
}

/** A project is unlimited when its owner is. */
export async function isUnlimitedProject(projectId: string) {
  if (!(process.env.UNLIMITED_USERS ?? "").trim()) return false;
  const r = await sb.from("projects").select("owner_id").eq("id", projectId).maybeSingle();
  return !r.error && !!r.data && isUnlimitedUser((r.data as any).owner_id);
}

/** For /admin: how many usernames are listed, and which of them match an account. */
export async function unlimitedStatus() {
  const raw = (process.env.UNLIMITED_USERS ?? "").trim();
  if (!raw) return { listed: 0, matched: 0, unmatched: [] as string[] };
  const ids = await unlimitedIds();
  const logins = raw.split(/[\s,]+/).filter((x) => x && !UUID.test(x)).map((x) => x.toLowerCase());
  const missing = cache.missing ? logins.filter((l) => !cache.found.has(l)) : [];
  return { listed: raw.split(/[\s,]+/).filter(Boolean).length, matched: ids.size, unmatched: missing };
}
