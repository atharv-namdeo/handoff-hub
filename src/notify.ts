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
