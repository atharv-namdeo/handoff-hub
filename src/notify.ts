// Outbound Discord / Slack webhooks. Only these hosts are ever called, so a project setting cannot be
// turned into a request to an arbitrary (or internal) address.
const ALLOWED = [
  { prefix: "https://discord.com/api/webhooks/", kind: "discord" },
  { prefix: "https://discordapp.com/api/webhooks/", kind: "discord" },
  { prefix: "https://hooks.slack.com/", kind: "slack" },
] as const;

export type WebhookKind = "discord" | "slack";

// Returns which service the URL belongs to, or null if it is not an accepted webhook URL.
export function webhookKind(u: unknown): WebhookKind | null {
  if (typeof u !== "string" || u.length > 500 || /[\s\\\u0000-\u001f\u007f]/.test(u)) return null;
  const hit = ALLOWED.find((a) => u.startsWith(a.prefix));
  if (!hit || u.length === hit.prefix.length) return null;
  let p: URL;
  try { p = new URL(u); } catch { return null; }
  // Re-check after parsing: "../" segments, userinfo or a port must not move the request somewhere else.
  if (p.protocol !== "https:" || p.username || p.password || p.port) return null;
  if (p.origin !== new URL(hit.prefix).origin || !p.href.startsWith(hit.prefix)) return null;
  return hit.kind;
}

export const validWebhookUrl = (u: unknown): u is string => webhookKind(u) !== null;

// Awaited by callers, never throws, gives up after 3 seconds. Returns whether the service accepted it.
export async function sendWebhook(url: string | null | undefined, text: string): Promise<boolean> {
  const kind = webhookKind(url);
  if (!kind || !text) return false;
  const body = kind === "discord"
    ? { content: text.slice(0, 1900), allowed_mentions: { parse: [] } } // no @everyone from user text
    : { text: text.slice(0, 3000).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;") }; // no <!channel>
  try {
    const r = await fetch(url as string, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
      signal: AbortSignal.timeout(3000), redirect: "error",
    });
    return r.ok;
  } catch {
    return false; // the URL is a secret: do not log it
  }
}

// ---- personal wake-ups ----
// A person's own channel: Discord, Slack, ntfy.sh (phone push) or their own HTTPS endpoint (signed JSON, for automation
// that starts their AI). The URL is user input that the server will call, so it is checked hard: https only, the default
// port, no credentials, and for a custom endpoint a public-looking host name (no IP literals, no localhost or .local style
// names). Redirects are refused, so a check cannot be bypassed by a redirect to an internal address.
export type WakeKind = WebhookKind | "ntfy" | "webhook";
const PRIVATE_HOST = /(^|\.)(localhost|local|localdomain|internal|intranet|lan|home|corp|test|invalid|example)$/i;
export function wakeKind(u: unknown): WakeKind | null {
  // End-to-end tests only (test/e2e/run.mjs sets it): lets wake-ups reach a local receiver. Never set this in production.
  const testPrefix = process.env.HH_TEST_WAKE_PREFIX;
  if (testPrefix && typeof u === "string" && u.startsWith(testPrefix)) return "webhook";
  const k = webhookKind(u);
  if (k) return k;
  if (typeof u !== "string" || u.length > 500 || /[\s\\\u0000-\u001f\u007f]/.test(u)) return null;
  let p: URL;
  try { p = new URL(u); } catch { return null; }
  if (p.protocol !== "https:" || p.username || p.password || p.port) return null;
  const host = p.hostname.toLowerCase();
  if (host === "ntfy.sh") return /^\/[A-Za-z0-9_-]{6,64}$/.test(p.pathname) && !p.search ? "ntfy" : null;
  if (!host.includes(".") || PRIVATE_HOST.test(host) || /^[\d.]+$/.test(host) || host.includes(":") || host.startsWith("[")) return null;
  return "webhook";
}

export type WakeMessage = { title: string; text: string; link: string | null; event: string; data: Record<string, unknown> };
/** Never throws; gives up after 4 seconds. A custom endpoint gets JSON signed with HMAC-SHA256 in x-hh-signature. */
export async function sendWake(url: string, secret: string | null, msg: WakeMessage): Promise<boolean> {
  const kind = wakeKind(url);
  if (!kind) return false;
  if (kind === "discord" || kind === "slack") return sendWebhook(url, `**${msg.title}**\n${msg.text}${msg.link ? `\n${msg.link}` : ""}`);
  try {
    if (kind === "ntfy") {
      const headers: Record<string, string> = { Title: msg.title.replace(/[^\x20-\x7e]/g, "").slice(0, 200), Tags: "bell" };
      if (msg.link) headers.Click = msg.link;
      const r = await fetch(url, { method: "POST", headers, body: msg.text.slice(0, 3000), signal: AbortSignal.timeout(4000), redirect: "error" });
      return r.ok;
    }
    const { createHmac } = await import("node:crypto");
    const body = JSON.stringify({ event: msg.event, title: msg.title, text: msg.text, link: msg.link, ...msg.data, sent_at: new Date().toISOString() });
    const sig = secret ? "sha256=" + createHmac("sha256", secret).update(body).digest("hex") : "";
    const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json", "x-hh-event": msg.event, ...(sig ? { "x-hh-signature": sig } : {}) },
      body, signal: AbortSignal.timeout(4000), redirect: "error" });
    return r.ok;
  } catch {
    return false; // the URL is a secret: do not log it
  }
}
