// Best-effort secret redaction. Not a guarantee: swap for gitleaks rules before real use.
// Rules run in order. A rule with a named group `keep` redacts only what follows it (the key name stays readable).

// A base64url-ish token must not be cut short by a trailing "-" or "_", so these end on a lookahead instead of \b.
const END = "(?![A-Za-z0-9_-])";

// Values that are plainly not literals: already redacted, shell/template variables, placeholders, masks,
// plain numbers, URLs, and code expressions such as process.env.X or getToken().
const NOT_LITERAL = "(?!\\[REDACTED\\]|[$<{*]|\\d+(?![^\\s\"',;])|https?:\\/\\/|[A-Za-z_]\\w*[.(\\[])";
const QUOTED = `(["'])${NOT_LITERAL}[^\\s"']{8,}\\2`;

const PATTERNS: RegExp[] = [
  /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g,
  /\bgh[pousr]_[A-Za-z0-9]{30,}\b/g,                                   // GitHub
  /\bgithub_pat_[A-Za-z0-9_]{40,}\b/g,
  /\bglpat-[A-Za-z0-9_-]{20,}/g,                                       // GitLab
  /\bsk-[A-Za-z0-9_-]{20,}/g,                                          // OpenAI, Anthropic (sk-ant-...)
  /\b[sr]k_(?:live|test)_[A-Za-z0-9]{16,}/g,                           // Stripe secret / restricted
  /\bwhsec_[A-Za-z0-9]{24,}/g,                                         // Stripe webhook secret
  /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g,                                    // AWS access key id
  /\bAIza[0-9A-Za-z_-]{35}/g,                                          // Google API key
  /\bGOCSPX-[A-Za-z0-9_-]{20,}/g,                                      // Google OAuth client secret
  /\bya29\.[A-Za-z0-9_-]{20,}/g,                                       // Google OAuth access token
  /\bxox[abeprs]-[A-Za-z0-9-]{10,}/g,                                  // Slack
  /\bxapp-[A-Za-z0-9-]{20,}/g,
  /\bnpm_[A-Za-z0-9]{36}\b/g,                                          // npm
  /\bsb_secret_[A-Za-z0-9_-]{16,}/g,                                   // Supabase secret key
  /\bsbp_[A-Za-z0-9]{32,}/g,                                           // Supabase access token
  new RegExp(`\\bhh_[A-Za-z0-9_-]{32}${END}`, "g"),                    // Handoff Hub member token
  /\bhf_[A-Za-z0-9]{30,}/g,                                            // Hugging Face
  /\bSG\.[A-Za-z0-9_-]{16,}\.[A-Za-z0-9_-]{16,}/g,                     // SendGrid
  /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g,  // JWT (Supabase anon/service keys too)
  /\bhttps:\/\/(?:discord(?:app)?\.com\/api\/webhooks\/\d+\/[A-Za-z0-9_-]+|hooks\.slack\.com\/services\/[A-Za-z0-9\/]+)/g,
  /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|rediss?|amqps?):\/\/[^\s'"]*:[^\s'"]*@[^\s'"]+/g,
  /\bhttps?:\/\/[^\s'"\/:@]+:[^\s'"\/@]+@[^\s'"]+/g,                   // user:password@host
  // Authorization headers and bare bearer tokens: keep the scheme, redact the credential.
  /(?<keep>\bauthorization["']?\s*[:=]\s*["']?(?:bearer|basic|token)\s+)(?!\[REDACTED\]|[$<{])[^\s"']{8,}/gi,
  /(?<keep>\bbearer\s+)(?=[A-Za-z0-9._~+\/=-]*\d)[A-Za-z0-9._~+\/=-]{20,}/gi,
  // .env style: SOMETHING_KEY=value, SOMETHING_SECRET="value" (upper-case names only, so prose and code are left alone).
  new RegExp(`(?<keep>(?<![A-Za-z0-9_])[A-Z][A-Z0-9_]*_(?:KEY|KEY_BASE|SECRET|TOKEN|PASSWORD|PASSWD|PASS|CREDENTIALS)[ \\t]*=[ \\t]*)(?:${QUOTED}|${NOT_LITERAL}[^\\s"']{8,})`, "g"),
  // key = value / "key": "value" for well-known names. Unquoted values must contain a digit, which keeps prose out.
  new RegExp(`(?<keep>(?<![A-Za-z0-9_.-])[A-Za-z0-9_.-]*?(?:api[_-]?key|secret|token|password|passwd)(?![A-Za-z0-9])["']?\\s*[:=]\\s*)(?:${QUOTED}|${NOT_LITERAL}(?=[^\\s"']*\\d)[^\\s"']{8,})`, "gi"),
];

export function scrub(text: string | undefined | null): { text: string; count: number } {
  if (!text) return { text: "", count: 0 };
  let count = 0;
  let out = text;
  for (const re of PATTERNS) {
    out = out.replace(re, (...a) => {
      count++;
      const groups = a[a.length - 1];
      return (typeof groups === "object" && groups?.keep ? groups.keep : "") + "[REDACTED]";
    });
  }
  return { text: out, count };
}
