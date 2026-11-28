// The installer affects only the project it is run in: CLAUDE.md is never changed (Claude Code gets the rules from a
// folder-scoped MCP server), the rule is inert where the project was not connected, the home folder is refused, and the
// uninstaller removes everything again.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";

const B = process.env.BASE || "http://localhost:8798";
let pass = 0, fail = 0;
const ok = (name, cond, extra = "") => { cond ? pass++ : fail++; console.log((cond ? "ok   " : "FAIL ") + name + (cond ? "" : "  -> " + String(extra).slice(0, 500))); };
const call = async (user, method, p, body) => { const r = await fetch(B + p, { method, headers: { "content-type": "application/json", authorization: "Bearer dev-" + user }, body: body ? JSON.stringify(body) : undefined }); return r.json(); };

const P = "/api/projects/" + (await call("sam", "POST", "/api/projects", { name: "Scope test" })).id;
const tokenFor = async (label) => (await call("sam", "POST", P + "/tokens", { label })).token;

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "hhscope-"));
// A stand-in for the claude CLI: logs its arguments; CLAUDE_FAIL=1 makes "mcp add" fail.
const bin = path.join(tmp, "bin"); fs.mkdirSync(bin);
const log = path.join(tmp, "claude.log");
fs.writeFileSync(path.join(bin, "claude"), `#!/bin/sh\necho "$*" >> "${log}"\ncase "$*" in "mcp add"*) [ -n "$CLAUDE_FAIL" ] && exit 1 ;; esac\nexit 0\n`, { mode: 0o755 });
const PATH = bin + path.delimiter + process.env.PATH.split(path.delimiter).filter((d) => !fs.existsSync(path.join(d, "claude"))).join(path.delimiter);
const repo = (name) => { const d = path.join(tmp, name); fs.mkdirSync(d); execFileSync("git", ["init", "-q"], { cwd: d }); return d; };
const read = (d, f) => fs.existsSync(path.join(d, f)) ? fs.readFileSync(path.join(d, f), "utf8") : null;
const install = async (dir, token, args = [], env = {}) => {
  const script = await (await fetch(B + "/t/" + token + "/install.sh")).text();
  const f = path.join(tmp, "i-" + Math.random().toString(36).slice(2) + ".sh"); fs.writeFileSync(f, script);
  return spawnSync("sh", [f, ...args], { cwd: dir, encoding: "utf8", env: { ...process.env, PATH, HOME: path.join(tmp, "home"), HH_NO_REPO: "1", ...env } });
};
const uninstall = async (dir, args = []) => {
  const f = path.join(tmp, "u.sh"); fs.writeFileSync(f, await (await fetch(B + "/uninstall.sh")).text());
  return spawnSync("sh", [f, ...args], { cwd: dir, encoding: "utf8", env: { ...process.env, PATH } });
};
fs.mkdirSync(path.join(tmp, "home"));
const OLD = "<!-- handoff-hub:start -->\n## Handoff Hub: shared team context\nold rule text\n<!-- handoff-hub:end -->\n";

// 1. A repo whose CLAUDE.md has the user's text plus the section an older version wrote
const a = repo("a");
fs.writeFileSync(path.join(a, "CLAUDE.md"), "# My Claude notes\nUse pnpm.\n\n" + OLD);
fs.writeFileSync(path.join(a, "AGENTS.md"), "# Agents\nBe brief.\n");
let x = await install(a, await tokenFor("a"));
ok("installer succeeds", x.status === 0, x.stdout + x.stderr);
ok("CLAUDE.md keeps the user's text and loses the old section", read(a, "CLAUDE.md") === "# My Claude notes\nUse pnpm.\n", read(a, "CLAUDE.md"));
ok("and says why", /CLAUDE\.md\s+Handoff Hub section removed/.test(x.stdout), x.stdout);
ok("no CLAUDE.local.md when the MCP server is registered", read(a, "CLAUDE.local.md") === null);
const calls = fs.readFileSync(log, "utf8");
ok("the MCP server is registered for this folder only (local scope)", /mcp add -s local --transport http handoff /.test(calls), calls);
const ag = read(a, "AGENTS.md");
ok("AGENTS.md keeps the user's text and gets the rule", ag.startsWith("# Agents\nBe brief.\n") && ag.includes("<!-- handoff-hub:start -->"), ag);
ok("the rule only applies where the project was connected", /Only for this project, and only on a computer where it was connected on purpose/.test(ag) && /If that file is missing, ignore this whole section/.test(ag), ag.slice(0, 1500));
ok("the rule says what may leave the computer", /What leaves this computer/.test(ag) && /Never send source code, file contents, diffs, logs/.test(ag), ag.slice(0, 1500));
ok("the summary says how to undo", /uninstall\.sh/.test(x.stdout), x.stdout);

// 2. A CLAUDE.md that only held the old section is removed entirely
const b = repo("b"); fs.writeFileSync(path.join(b, "CLAUDE.md"), OLD);
x = await install(b, await tokenFor("b"), ["--dry-run"]);
ok("dry run previews the removal and writes nothing", x.status === 0 && /CLAUDE\.md\s+would be deleted/.test(x.stdout) && read(b, "CLAUDE.md") === OLD && read(b, ".handoff.local") === null, x.stdout);
x = await install(b, await tokenFor("b2"));
ok("a CLAUDE.md that only had the section is deleted", x.status === 0 && read(b, "CLAUDE.md") === null, x.stdout);

// 3. Personal setup never touches the shared CLAUDE.md
const c = repo("c"); fs.writeFileSync(path.join(c, "CLAUDE.md"), "# team\n\n" + OLD);
x = await install(c, await tokenFor("c"), ["--personal"]);
ok("personal setup leaves a shared CLAUDE.md alone", x.status === 0 && read(c, "CLAUDE.md") === "# team\n\n" + OLD && /personal setup leaves shared files alone/.test(x.stdout), x.stdout);

// 4. Claude present but the MCP server cannot be registered: CLAUDE.local.md, ignored by git, never CLAUDE.md
const d = repo("d");
x = await install(d, await tokenFor("d"), [], { CLAUDE_FAIL: "1" });
ok("falls back to CLAUDE.local.md", x.status === 0 && /Only for this project/.test(read(d, "CLAUDE.local.md") ?? "") && read(d, "CLAUDE.md") === null, x.stdout);
ok("CLAUDE.local.md is git-ignored on this computer", /^CLAUDE\.local\.md$/m.test(read(d, ".git/info/exclude") ?? ""), read(d, ".git/info/exclude"));
x = await install(d, await tokenFor("d2"));
ok("once MCP works, CLAUDE.local.md is cleaned up", read(d, "CLAUDE.local.md") === null, x.stdout);

// 5. Never the home folder
const home = path.join(tmp, "home");
x = await install(home, await tokenFor("home"), [], { HOME: home });
ok("refuses to run in the home folder", x.status !== 0 && /home folder/.test(x.stderr) && fs.readdirSync(home).length === 0, x.stdout + x.stderr);

// 6. The MCP server carries the rules, scoped to the project
const T = await tokenFor("mcp");
const r = await fetch(B + "/mcp", { method: "POST", headers: { "content-type": "application/json", accept: "application/json, text/event-stream", authorization: "Bearer " + T },
  body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "t", version: "1" } } }) });
const init = await r.json().catch(() => null);
const ins = init?.result?.instructions ?? "";
ok("MCP initialize returns the rules as instructions", /registered only for this project folder/.test(ins) && /1\. \*\*Start:\*\*/.test(ins) && /What leaves this computer/.test(ins), JSON.stringify(init).slice(0, 500));

// 7. Uninstall
fs.writeFileSync(log, "");
x = await uninstall(a, ["--dry-run"]);
ok("uninstall --dry-run changes nothing", x.status === 0 && /would remove the Handoff Hub section/.test(x.stdout) && read(a, ".handoff.local") !== null && fs.readFileSync(log, "utf8") === "", x.stdout + x.stderr);
const hook = path.join(a, ".git/hooks/pre-push");
ok("(installer had added the pre-push guard)", fs.existsSync(hook));
x = await uninstall(a);
ok("uninstall succeeds", x.status === 0, x.stdout + x.stderr);
ok("AGENTS.md is back to the user's own text", read(a, "AGENTS.md") === "# Agents\nBe brief.\n", read(a, "AGENTS.md"));
ok("token file and hook are removed", read(a, ".handoff.local") === null && !fs.existsSync(hook));
ok("the folder's MCP server is removed", /mcp remove handoff -s local/.test(fs.readFileSync(log, "utf8")), fs.readFileSync(log, "utf8"));
ok("CLAUDE.md untouched by uninstall (it had no section left)", read(a, "CLAUDE.md") === "# My Claude notes\nUse pnpm.\n");
x = await uninstall(d);
ok("uninstall after the CLAUDE.local.md fallback leaves no generated files", x.status === 0 && read(d, "AGENTS.md") === null && read(d, "CLAUDE.local.md") === null, x.stdout);

// 8. hh disconnect does the same
const e = repo("e"); await install(e, await tokenFor("e"));
fs.writeFileSync(path.join(tmp, "hh.mjs"), await (await fetch(B + "/hh.mjs")).text());
x = spawnSync(process.execPath, [path.join(tmp, "hh.mjs"), "disconnect"], { cwd: e, encoding: "utf8", env: { ...process.env, PATH, HOME: home, HH_ORIGIN: B } });
ok("hh disconnect removes it from the folder", x.status === 0 && read(e, ".handoff.local") === null && read(e, "AGENTS.md") === null, x.stdout + x.stderr);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
