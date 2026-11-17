import type { Context } from "hono";
import { getCookie, setCookie, deleteCookie } from "hono/cookie";

/* Browser sign-in lives in two httpOnly cookies, so no script on the page can read the session:
 *   hh_at  the Supabase access token, sent with every request (Path=/), lives as long as the token.
 *   hh_rt  the refresh token, sent only to /auth/* (Path=/auth), kept for 30 days.
 * Both are SameSite=Lax. On top of that, every cookie-signed request that changes something must carry the
 * header "x-hh: 1": a page on another site cannot add a custom header without a CORS preflight we never allow.
 * The CLI, the MCP server and AI links keep using "Authorization: Bearer ..." and are not affected. */
export const AT = "hh_at", RT = "hh_rt";
const RT_DAYS = 30;
export const CSRF_HEADER = "x-hh";

const isLocal = (c: Context) => /^(localhost|127\.0\.0\.1|\[::1\])$/.test(new URL(c.req.url).hostname);
const base = (c: Context) => ({ httpOnly: true, secure: !isLocal(c), sameSite: "Lax" as const });

export function setSession(c: Context, s: { access_token: string; refresh_token?: string; expires_in?: number }) {
  const ttl = Math.max(60, Math.min(Number(s.expires_in) || 3600, 24 * 3600));
  setCookie(c, AT, s.access_token, { ...base(c), path: "/", maxAge: ttl });
  if (s.refresh_token) setCookie(c, RT, s.refresh_token, { ...base(c), path: "/auth", maxAge: RT_DAYS * 86400 });
}
export function clearSession(c: Context) {
  deleteCookie(c, AT, { ...base(c), path: "/" });
  deleteCookie(c, RT, { ...base(c), path: "/auth" });
}
export const cookieToken = (c: Context) => getCookie(c, AT) || undefined;
export const cookieRefresh = (c: Context) => getCookie(c, RT) || undefined;

const authUrl = (p: string) => String(process.env.SUPABASE_URL ?? "").replace(/\/+$/, "") + "/auth/v1" + p;
const anon = () => String(process.env.SUPABASE_ANON_KEY ?? "");

/** Trade a refresh token for a new session. A plain fetch, never the shared service-role client:
 *  refreshing on that client would make its later database calls run as this user. */
export async function refreshWith(refresh_token: string) {
  if (!refresh_token || refresh_token.length > 4096) return null;
  const r = await fetch(authUrl("/token?grant_type=refresh_token"), {
    method: "POST", headers: { apikey: anon(), "content-type": "application/json" }, body: JSON.stringify({ refresh_token }),
  }).catch(() => null);
  if (!r || !r.ok) return null;
  const j = (await r.json().catch(() => null)) as { access_token?: string; refresh_token?: string; expires_in?: number; user?: any } | null;
  return j?.access_token ? { access_token: j.access_token, refresh_token: j.refresh_token, expires_in: j.expires_in, user: j.user } : null;
}

/** Sign this session out at Supabase too, so its refresh token stops working. Best effort. */
export async function revoke(access_token: string | undefined) {
  if (!access_token) return;
  await fetch(authUrl("/logout?scope=local"), { method: "POST", headers: { apikey: anon(), authorization: "Bearer " + access_token } }).catch(() => null);
}

/** What the browser gets to know about the signed-in person. */
export const publicUser = (u: any) => u && ({ id: u.id, email: u.email ?? null, user_metadata: u.user_metadata ?? {}, app_metadata: { provider: u.app_metadata?.provider ?? null } });
