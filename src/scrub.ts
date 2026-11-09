// Best-effort secret redaction. Not a guarantee: swap for gitleaks rules before real use.
const PATTERNS: RegExp[] = [
  /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g,
  /\bgh[pousr]_[A-Za-z0-9]{30,}\b/g,
  /\bgithub_pat_[A-Za-z0-9_]{40,}\b/g,
  /\bsk-[A-Za-z0-9_-]{20,}\b/g,
  /\bAKIA[0-9A-Z]{16}\b/g,
  /\bAIza[0-9A-Za-z_-]{35}\b/g,
  /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/g,
  /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g,
  /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis):\/\/[^\s'"]*:[^\s'"]*@[^\s'"]+/g,
  /\b(api[_-]?key|secret|token|password|passwd)\b(\s*[:=]\s*)(["']?)[^\s"']{8,}\3/gi,
];

export function scrub(text: string | undefined | null): { text: string; count: number } {
  if (!text) return { text: "", count: 0 };
  let count = 0;
  let out = text;
  for (const re of PATTERNS) {
    out = out.replace(re, (m, ...g) => {
      count++;
      return /^(api|secret|token|pass)/i.test(m) && g[1] !== undefined ? `${g[0]}${g[1]}[REDACTED]` : "[REDACTED]";
    });
  }
  return { text: out, count };
}
