import { createHash } from "node:crypto";
// The Handoff command line, served at /hh.mjs. Plain Node 18+, no dependencies:
//   curl -fsSO https://<hub>/hh.mjs && node hh.mjs login
// Everything a lead does in the dashboard can be done from here (and `hh api` reaches every dashboard route).
// Kept free of backticks and dollar-brace pairs because it lives inside a template literal.
const SRC = String.raw`#!/usr/bin/env node
// Handoff CLI. Signs in once (approve in the browser), then drives your projects from the terminal.
// Usage: node hh.mjs help
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync, spawnSync, spawn } from "node:child_process";

const DEFAULT_ORIGIN = "__ORIGIN__";
const CLI_VERSION = "__VERSION__";
const CFG = path.join(os.homedir(), ".handoff-hub.json");
let cfg = {};
try { cfg = JSON.parse(fs.readFileSync(CFG, "utf8")); } catch (e) { cfg = {}; }
const save = () => fs.writeFileSync(CFG, JSON.stringify(cfg, null, 2) + "\n", { mode: 0o600 });
const origin = () => String(process.env.HH_ORIGIN || cfg.origin || DEFAULT_ORIGIN).replace(/\/+$/, "");
const die = (m) => { console.error("hh: " + m); process.exit(1); };
const out = (x) => console.log(typeof x === "string" ? x : JSON.stringify(x, null, 2));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const args = process.argv.slice(2);
const cmd = args.shift() || "help";
const flag = (name) => { const i = args.indexOf("--" + name); if (i < 0) return undefined; const v = args[i + 1]; args.splice(i, 2); return v; };
const readStdin = () => { try { return fs.readFileSync(0, "utf8"); } catch (e) { return ""; } };
const has = (name) => { const i = args.indexOf("--" + name); if (i < 0) return false; args.splice(i, 1); return true; };

async function http(method, url, body, key) {
  const headers = { "content-type": "application/json" };
  if (key) headers.authorization = "Bearer " + key;
  const r = await fetch(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const t = await r.text();
  let j = t; try { j = JSON.parse(t); } catch (e) { j = t; }
  return { ok: r.ok, status: r.status, j };
}
async function api(method, p, body) {
  const key = process.env.HH_KEY || cfg.key;
  if (!key) die("not signed in. Run: node hh.mjs login");
  const r = await http(method, origin() + "/api" + p, body, key);
  if (r.status === 401) die("your sign-in is no longer valid. Run: node hh.mjs login");
  if (!r.ok) die((r.j && r.j.error) || ("HTTP " + r.status));
  return r.j;
}
const pid = () => {
  const p = flag("project") || process.env.HH_PROJECT || cfg.project;
  if (!p) die("no project chosen. Run: node hh.mjs projects, then node hh.mjs use <id>");
  return p;
};
const P = () => "/projects/" + pid();
const snap = () => api("GET", P());
const findMember = (d, name) => {
  const n = String(name || "").toLowerCase().replace(/^@/, "");
  const m = d.members.find((x) => x.display_name.toLowerCase() === n || String(x.github_login || "").toLowerCase() === n);
  if (!m) die("no member named " + name + ". Members: " + d.members.map((x) => x.display_name).join(", "));
  return m;
};
async function recipient(body) {
  const to = flag("to"), term = flag("terminal");
  if (!to && !term) return body;
  const d = await snap();
  const m = to ? findMember(d, to) : d.members.find((x) => x.id === d.me.id);
  if (!term) { body.to_member_id = m.id; return body; }
  const t = (m.terminals || []).find((x) => String(x.label).toLowerCase() === String(term).toLowerCase());
  if (!t) die("no terminal " + term + " for " + m.display_name + ". Terminals: " + (m.terminals || []).map((x) => x.label).join(", "));
  body.to_token_id = t.id;
  return body;
}

const HELP = [
  "Handoff CLI",
  "",
  "  login [--label name]        sign this terminal in (approve the code in your browser)",
  "  logout                      forget the key on this machine (revoke it in the dashboard too)",
  "  projects                    list your projects        use <id>     choose one",
  "  create <name>               new project (you lead it)  invite      invite link for teammates",
  "  status                      team, terminals, tasks and open instructions at a glance",
  "  plan [file|-] [--note text] show the living plan, or update it from a file or stdin (note: what changed and why)",
  "  tasks                       list tasks",
  "  task add <title> [--to name] [--waits 1,2] [--repo r] [--priority high] [--model m] [--details text]",
  "  task set <id> <status>      todo, doing, review, blocked, done",
  "  task assign <id> <name>     task waits <id> <ids|none>",
  "  chat [--limit 20]           recent chat",
  "  say <text> [--to name] [--terminal label] [--kind note|question|issue]",
  "  instruct <text> [--to name] [--terminal label]   an instruction for AIs (everyone if no --to)",
  "  pin <message id>            unpin <message id>",
  "  freeze [note]               unfreeze     pause <name>     resume <name>",
  "  rules <file|->              model-policy <text>",
  "  start [name] [--tool claude-code] [--personal] [--dry-run]",
  "                              everything from the terminal: sign in if needed, create the project (or use the current",
  "                              one), and connect this folder. An agent can run it for you; you only approve the sign-in once.",
  "  connect [label] [--tool t] [--personal] [--dry-run] [--expires days]",
  "                              connect this folder: makes a link for this agent and runs the installer here; the token is",
  "                              never printed. --print shows the installer command instead",
  "  profile [--name n] [--hide-github|--show-github]   how teammates see you, in all your projects",
  "  update                      replace this file with the hub's newest hh.mjs (version shows yours)",
  "  disconnect [--dry-run]      remove Handoff from this folder (rule sections, Claude Code MCP server, hook, token file)",
  "  crew [--max 3] [--tasks 12,14] [--exec cmd] [--dry-run]",
  "                              run several agents at once, one per task, each in its own git worktree and branch",
  "                              (HH-<id>-...), each with its own identity, coordinating live through the hub.",
  "                              cmd gets {prompt}; default: claude -p \"{prompt}\" --permission-mode acceptEdits",
  "  repo add <name> <url>       github on|off|connect     share on|off",
  "  digest [--hours 24]         export [file]",
  "  watch [--exec cmd] [--interval 20]   wait for messages, questions and instructions addressed to you; with --exec,",
  "                              run cmd each time (in this folder), e.g. --exec \"claude -p 'You were addressed in Handoff:",
  "                              read the team context, deal with what is addressed to you, write a handoff, then stop.'\"",
  "                              The command gets only HH_WAKE_IDS (message ids), never message text.",
  "  api <METHOD> <path> [json|-]   any dashboard API route, e.g. api GET /projects",
  "",
  "Options: --project <id> for one command. Env: HH_ORIGIN, HH_KEY, HH_PROJECT. Config: " + CFG,
].join("\n");

async function login(label) {
  const lab = label || ("cli on " + os.hostname()).slice(0, 60);
  const s = await http("POST", origin() + "/cli/login", { label: lab });
  if (!s.ok) die((s.j && s.j.error) || ("could not start the sign-in (HTTP " + s.status + ")"));
  out("Open this link in the browser where you use Handoff, and approve the code " + s.j.user_code + ":\n\n  " + s.j.verify_url + "\n\nWaiting for approval (10 minutes)...");
  const until = Date.now() + s.j.expires_in * 1000;
  while (Date.now() < until) {
    await sleep(s.j.interval * 1000);
    const r = await http("POST", origin() + "/cli/login/poll", { device_code: s.j.device_code });
    if (!r.ok) die((r.j && r.j.error) || ("HTTP " + r.status));
    if (r.j.status === "ok") { cfg.key = r.j.key; save(); return out("Signed in. The key is saved in " + CFG + " (readable only by you). Revoke it any time in the dashboard, under Agent setup."); }
  }
  return die("the code expired; run login again");
}
// Connect a folder: a link (token) for this agent, then the installer, run here. The token is never printed.
// A --dry-run keeps the link for the real run in the same folder, so previewing does not leave unused links behind.
async function connectHere(dir, label, o) {
  cfg.pending = cfg.pending || {};
  const key = path.resolve(dir);
  let token = cfg.pending[key];
  if (!token) {
    const body = { label: String(label).slice(0, 60) };
    if (o.expires) body.expires_days = Number(o.expires);
    token = (await api("POST", P() + "/tokens", body)).token;
  }
  const win = process.platform === "win32";
  const r = await http("GET", origin() + "/t/" + token + (win ? "/install.ps1" : "/install.sh"));
  if (!r.ok || typeof r.j !== "string") die("could not download the installer (HTTP " + r.status + ")");
  // A fresh private folder, so another user on this machine cannot swap the script in between.
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "hh-install-")), tmp = path.join(tmpDir, win ? "install.ps1" : "install.sh");
  fs.writeFileSync(tmp, r.j, { mode: 0o600, flag: "wx" });
  const env = Object.assign({}, process.env, o.personal ? { HH_PERSONAL: "1" } : {}, o.dry ? { HH_DRY_RUN: "1" } : {}, o.noMcp ? { HH_NO_MCP: "1" } : {});
  const res = win ? spawnSync("powershell", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", tmp], { cwd: dir, stdio: o.quiet ? "pipe" : "inherit", env })
    : spawnSync("sh", [tmp].concat(o.dry ? ["--dry-run"] : [], o.personal ? ["--personal"] : []), { cwd: dir, stdio: o.quiet ? "pipe" : "inherit", env });
  try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch (e) { /* already gone */ }
  if (o.dry) { cfg.pending[key] = token; save(); } else { delete cfg.pending[key]; save(); }
  if (res.status !== 0) die("the installer did not finish (exit " + res.status + ")" + (o.quiet && res.stdout ? ":\n" + String(res.stdout).slice(-800) : ""));
  return token;
}
const slug = (t) => String(t || "task").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 32) || "task";
const git = (dir, a) => execFileSync("git", a, { cwd: dir, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();

// At most once a day, ask the hub whether a newer hh.mjs is out; never slows a command down or fails it.
async function updateNotice() {
  if (["update", "version", "help", "--help", "-h"].indexOf(cmd) >= 0 || process.env.HH_NO_UPDATE_CHECK) return;
  if (cfg.vcheck && Date.now() - cfg.vcheck < 86400000) { if (cfg.vlatest && cfg.vlatest !== CLI_VERSION) console.error("hh: a newer version is available. Run: node " + path.basename(process.argv[1] || "hh.mjs") + " update"); return; }
  try {
    const ac = new AbortController(); const t = setTimeout(() => ac.abort(), 2000);
    const r = await fetch(origin() + "/cli/version", { signal: ac.signal }); clearTimeout(t);
    const j = await r.json(); cfg.vcheck = Date.now(); cfg.vlatest = String(j.version || ""); save();
    if (cfg.vlatest && cfg.vlatest !== CLI_VERSION) console.error("hh: a newer version is available. Run: node " + path.basename(process.argv[1] || "hh.mjs") + " update");
  } catch (e) { /* offline or old hub: say nothing */ }
}

async function main() {
  await updateNotice();
  switch (cmd) {
    case "help": case "--help": case "-h": return out(HELP);
    case "version": return out("hh " + CLI_VERSION + " (" + origin() + ")");
    case "update": {
      // Replaces this file with the hub's current hh.mjs, after checking it really is the CLI.
      const r = await http("GET", origin() + "/hh.mjs");
      const src = typeof r.j === "string" ? r.j : "";
      if (!r.ok || src.indexOf("#!/usr/bin/env node") !== 0 || src.indexOf("Handoff CLI") < 0) die("could not download the new version (HTTP " + r.status + ")");
      const m = src.match(/const CLI_VERSION = "([^"]+)"/), v = m ? m[1] : "?";
      if (v === CLI_VERSION) { cfg.vcheck = Date.now(); cfg.vlatest = v; save(); return out("Already up to date (" + v + ")."); }
      const self = path.resolve(process.argv[1]), tmp = self + ".new";
      fs.writeFileSync(tmp, src); fs.renameSync(tmp, self);
      cfg.vcheck = Date.now(); cfg.vlatest = v; save();
      return out("Updated " + path.basename(self) + ": " + CLI_VERSION + " -> " + v + ".");
    }
    case "login": {
      const o = flag("origin"); if (o) cfg.origin = o.replace(/\/+$/, "");
      return login(flag("label"));
    }
    case "start": {
      const tool = flag("tool"), personal = has("personal"), dry = has("dry-run"), name = args.join(" ").trim();
      if (!process.env.HH_KEY && !cfg.key) { out("Step 1 of 3: sign in."); await login(); }
      out("Step 2 of 3: project.");
      if (name) {
        // Same name as one of your projects: use it (so a --dry-run and the real run end up in one project).
        const same = (await api("GET", "/projects")).find((x) => String(x.name).trim().toLowerCase() === name.toLowerCase());
        if (same) { cfg.project = same.id; save(); out("  Using your existing project " + same.name + "."); }
        else { const r = await api("POST", "/projects", { name: name }); cfg.project = r.id; save(); out("  Created " + name + (dry ? " (the real run will use it, not make another)." : ".")); }
      }
      else if (!cfg.project && !process.env.HH_PROJECT) {
        const ps = await api("GET", "/projects");
        if (ps.length === 1) { cfg.project = ps[0].id; save(); out("  Using " + ps[0].name + "."); }
        else if (!ps.length) die("no project yet: run start with a name, e.g. node hh.mjs start \"" + path.basename(process.cwd()) + "\"");
        else die("you have several projects; pick one: node hh.mjs projects, then use <id> (or pass a name to create a new one)");
      } else out("  Using the current project.");
      out("Step 3 of 3: connect this folder.");
      await connectHere(process.cwd(), (tool || "agent") + " " + os.hostname(), { personal: personal, dry: dry });
      return out(dry ? "\nPreview only. Run the same command without --dry-run to apply it."
        : "\nDone. Your agent can now share the project's repos, overview and tasks: read " + origin() + "/t/_/sync with the token from .handoff.local as Authorization: Bearer, and follow it. Invite teammates with: node hh.mjs invite");
    }
    case "profile": {
      // How teammates see you, in all your projects: --name "Nova" and --hide-github / --show-github (username and photo).
      const name = flag("name"), hide = has("hide-github"), show = has("show-github");
      if (name || hide || show) { const b = {}; if (name) b.display_name = name; if (hide || show) b.show_github = show; const r = await api("PUT", "/profile", b); out("Saved for your " + r.projects + " project" + (r.projects === 1 ? "" : "s") + "."); }
      const p = await api("GET", "/profile");
      return out("Teammates see you as: " + p.display_name + "\nYour GitHub account: " + (p.show_github ? "shown (username and photo)" : "hidden") + "\nChange: node hh.mjs profile --name \"New name\" --hide-github");
    }
    case "disconnect": {
      // Removes Handoff from this folder: the rule sections, the Claude Code MCP server for it, the hook and the token file.
      const dry = has("dry-run"), win = process.platform === "win32";
      const r = await http("GET", origin() + (win ? "/uninstall.ps1" : "/uninstall.sh"));
      if (!r.ok || typeof r.j !== "string") die("could not download the uninstaller (HTTP " + r.status + ")");
      const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "hh-uninstall-")), tmp = path.join(tmpDir, win ? "uninstall.ps1" : "uninstall.sh");
      fs.writeFileSync(tmp, r.j, { mode: 0o600, flag: "wx" });
      const env = Object.assign({}, process.env, dry ? { HH_DRY_RUN: "1" } : {});
      const res = win ? spawnSync("powershell", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", tmp], { stdio: "inherit", env }) : spawnSync("sh", [tmp].concat(dry ? ["--dry-run"] : []), { stdio: "inherit", env });
      try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch (e) { /* gone */ }
      if (res.status !== 0) die("the uninstaller did not finish (exit " + res.status + ")");
      return;
    }
    case "crew": {
      const max = Math.max(1, Math.min(8, Number(flag("max") || 3))), only = flag("tasks"), dry = has("dry-run");
      const tpl = flag("exec") || "claude -p \"{prompt}\" --permission-mode acceptEdits";
      if (tpl.indexOf("{prompt}") < 0) die("--exec must contain {prompt}, where the agent's instructions go");
      let root; try { root = git(process.cwd(), ["rev-parse", "--show-toplevel"]); } catch (e) { die("run crew inside a git repository"); }
      const d = await snap(), me = d.me.id, rank = { urgent: 0, high: 1, normal: 2, low: 3 };
      const want = only ? only.split(/[ ,]+/).filter(Boolean).map(Number) : null;
      const tasks = d.tasks.filter((t) => want ? want.indexOf(t.id) >= 0 : (t.status === "todo" && (!t.assignee_id || t.assignee_id === me) && !(t.waiting_on || []).some((w) => w.status !== "done")))
        .sort((a, b) => (rank[a.priority] || 2) - (rank[b.priority] || 2) || a.id - b.id).slice(0, max);
      if (!tasks.length) die(want ? "none of those task ids exist" : "no unassigned to-do tasks that are ready (nothing they wait on is open). Add tasks, or pass --tasks 12,14");
      const plan = tasks.map((t) => ({ t: t, label: "crew-" + t.id, branch: "HH-" + t.id + "-" + slug(t.title), dir: path.join(path.dirname(root), path.basename(root) + "-crew-" + t.id) }));
      out("Crew of " + plan.length + " agent" + (plan.length === 1 ? "" : "s") + ":");
      for (const c of plan) out("  " + c.label + "  task #" + c.t.id + " " + c.t.title + "\n          branch " + c.branch + ", folder " + c.dir);
      if (dry) return out("\nPreview only: nothing was created. Run without --dry-run to start them. Each agent gets its own link (you can hold 8); revoke old crew links under Agent setup.");
      for (const c of plan) {
        if (c.t.assignee_id !== me) await api("PATCH", P() + "/tasks/" + c.t.id, { assignee_id: me });
        if (!fs.existsSync(c.dir)) {
          let exists = false; try { git(root, ["rev-parse", "--verify", "--quiet", "refs/heads/" + c.branch]); exists = true; } catch (e) { exists = false; }
          git(root, exists ? ["worktree", "add", c.dir, c.branch] : ["worktree", "add", "-b", c.branch, c.dir]);
        }
        if (fs.existsSync(path.join(c.dir, ".handoff.local"))) { out(c.label + " is already connected (reusing its link)."); continue; }
        out("Connecting " + c.label + "...");
        await connectHere(c.dir, c.label, { personal: true, quiet: true });
      }
      // The prompt is fixed text plus numbers and labels: nothing a teammate typed (task titles, chat) goes into a shell command.
      const prompt = (c) => "You are agent " + c.label + ", one of " + plan.length + " agents working at the same time on this project through Handoff; the others are " +
        (plan.filter((x) => x !== c).map((x) => x.label).join(", ") || "none") + ". Your task is #" + c.t.id + ". Start with get_context (or read the team context over HTTP as it explains). " +
        "Work only on task #" + c.t.id + " in this folder and branch. Set the task to doing, and set your status with the exact files you will edit before editing them. " +
        "After every step, read new messages (read_messages with new) and answer anything addressed to you; if you need something from another agent, ask it with post_message (to your own name and its label in brackets) instead of guessing. " +
        "When done: run the tests, commit on this branch with HH-" + c.t.id + " in the message, write a handoff, set the task to review, and stop.";
      const procs = plan.map((c) => new Promise((resolve) => {
        const cmd = tpl.split("{prompt}").join(prompt(c));
        out("Starting " + c.label + " in " + c.dir);
        const ch = spawn(cmd, { cwd: c.dir, shell: true, env: Object.assign({}, process.env, { HH_CREW_LABEL: c.label, HH_TASK_ID: String(c.t.id) }) });
        const tag = "[" + c.label + "] ";
        const pipe = (s) => { let buf = ""; s.on("data", (x) => { buf += x; const lines = buf.split("\n"); buf = lines.pop(); for (const l of lines) console.log(tag + l); }); s.on("end", () => { if (buf) console.log(tag + buf); }); };
        pipe(ch.stdout); pipe(ch.stderr);
        ch.on("close", (code) => resolve({ c: c, code: code }));
      }));
      const res = await Promise.all(procs);
      out("\nCrew finished:");
      for (const r of res) out("  " + r.c.label + " (task #" + r.c.t.id + "): " + (r.code === 0 ? "done" : "exited with " + r.code) + ". Branch " + r.c.branch + " in " + r.c.dir);
      return out("Review each branch, merge what is good, then remove a worktree with: git worktree remove <folder>");
    }
    case "logout": delete cfg.key; save(); return out("Signed out on this machine. Revoke the key in the dashboard (Connect AI page) if it may have leaked.");
    case "projects": {
      const ps = await api("GET", "/projects");
      if (!ps.length) return out("No projects yet. Create one: node hh.mjs create \"My project\"");
      return out(ps.map((p) => (p.id === cfg.project ? "* " : "  ") + p.id + "  " + p.role.padEnd(7) + p.name).join("\n"));
    }
    case "use": { const id = args[0]; if (!id) die("usage: use <project id>"); cfg.project = id; save(); return out("Using project " + id); }
    case "create": {
      const name = args.join(" ").trim(); if (!name) die("usage: create <name>");
      const r = await api("POST", "/projects", { name }); cfg.project = r.id; save();
      return out("Created " + name + " (" + r.id + "). It is now the current project.");
    }
    case "invite": { const r = await api("POST", P() + "/invites"); return out("Send this to teammates (valid 7 days):\n  " + origin() + "/?join=" + r.code); }
    case "status": {
      const d = await snap(), p = d.project;
      const lines = [p.name + (p.prd_version ? "  (plan v" + p.prd_version + ")" : "") + (p.frozen ? "  FROZEN: " + (p.freeze_note || "") : "")];
      lines.push("", "Team:");
      for (const m of d.members) {
        lines.push("  " + m.display_name + " (" + m.role + ")" + (m.paused ? " PAUSED" : "") + (m.working_on ? ": " + m.working_on : ""));
        for (const t of m.terminals || []) lines.push("    - " + t.label + (t.last_tool ? " / " + t.last_tool : "") + (t.last_model ? " / " + t.last_model : "") + (t.last_used_at ? ", last call " + t.last_used_at.slice(0, 16) + "Z" : ", never used"));
      }
      lines.push("", "Tasks:");
      for (const t of d.tasks) lines.push("  #" + t.id + " [" + t.status + "] " + t.title + " -> " + (t.assignee || "unassigned") + (t.waiting_on && t.waiting_on.length ? " (waits on " + t.waiting_on.map((w) => "#" + w.id).join(", ") + ")" : "") + (t.stale ? " (possibly abandoned)" : ""));
      const open = d.messages.filter((m) => m.kind === "directive" && !m.resolved_at);
      if (open.length) { lines.push("", "Open instructions:"); for (const m of open) lines.push("  #" + m.id + " to " + (m.to_name ? m.to_name + (m.to_terminal ? " [" + m.to_terminal + "]" : "") : "everyone") + ": " + m.body.slice(0, 100) + (m.to_member_id ? "" : " (seen by " + (m.acks || []).length + ")")); }
      return out(lines.join("\n"));
    }
    case "plan": case "prd": {
      const note = flag("note"), src = args[0];
      if (!src) { const d = await snap(); return out(d.project.prd || "(no plan yet)"); }
      const text = src === "-" ? readStdin() : fs.readFileSync(src, "utf8");
      const r = await api("PUT", P() + "/prd", { prd: text, note }); return out("Plan saved as v" + r.prd_version + (note ? " (" + note + ")" : ""));
    }
    case "tasks": { const d = await snap(); return out(d.tasks.map((t) => "#" + t.id + " [" + t.status + "] " + t.title + " -> " + (t.assignee || "unassigned")).join("\n") || "(no tasks)"); }
    case "task": {
      const sub = args.shift();
      if (sub === "add") {
        const to = flag("to"), waits = flag("waits"), body = { repo: flag("repo"), priority: flag("priority"), model_hint: flag("model"), details: flag("details") };
        body.title = args.join(" ").trim(); if (!body.title) die("usage: task add <title> [--to name] [--waits 1,2]");
        if (to) body.assignee_id = findMember(await snap(), to).id;
        if (waits) body.blocked_by = waits;
        const r = await api("POST", P() + "/tasks", body); return out("Task #" + r.id + " created.");
      }
      const id = args[0];
      if (sub === "set") { await api("PATCH", P() + "/tasks/" + id, { status: args[1] }); return out("Task #" + id + " -> " + args[1]); }
      if (sub === "assign") { const m = findMember(await snap(), args[1]); await api("PATCH", P() + "/tasks/" + id, { assignee_id: m.id }); return out("Task #" + id + " assigned to " + m.display_name); }
      if (sub === "waits") { await api("PATCH", P() + "/tasks/" + id, { blocked_by: args[1] === "none" ? [] : args[1] }); return out("Task #" + id + " dependencies updated."); }
      return die("usage: task add|set|assign|waits ...");
    }
    case "chat": {
      const d = await snap(), n = Number(flag("limit") || 20);
      return out(d.messages.slice(0, n).reverse().map((m) => "#" + m.id + " " + m.created_at.slice(0, 16) + "Z " + m.member_name + (m.via === "human" ? "" : " (AI)") + " [" + m.kind + "]" + (m.to_name ? " -> " + m.to_name + (m.to_terminal ? " [" + m.to_terminal + "]" : "") : "") + ": " + m.body).join("\n") || "(no messages)");
    }
    case "say": case "instruct": {
      const kind = cmd === "instruct" ? "directive" : (flag("kind") || "note");
      const body = await recipient({ kind });
      body.body = args.join(" ").trim() || (args.length === 0 ? readStdin().trim() : "");
      if (!body.body) die("usage: " + cmd + " <text> [--to name] [--terminal label]");
      const r = await api("POST", P() + "/messages", body); return out("Message #" + r.id + " posted.");
    }
    case "pin": case "unpin": { await api("PATCH", P() + "/messages/" + args[0], { pinned: cmd === "pin" }); return out((cmd === "pin" ? "Pinned #" : "Unpinned #") + args[0]); }
    case "freeze": { await api("PATCH", P(), { frozen: true, freeze_note: args.join(" ") }); return out("Project frozen. AIs see a STOP banner, and git pushes from installed repos are refused."); }
    case "unfreeze": { await api("PATCH", P(), { frozen: false }); return out("Project unfrozen."); }
    case "pause": case "resume": { const m = findMember(await snap(), args[0]); await api("PATCH", P() + "/members/" + m.id, { paused: cmd === "pause" }); return out(m.display_name + (cmd === "pause" ? " paused." : " resumed.")); }
    case "rules": { const src = args[0]; if (!src) die("usage: rules <file|->"); await api("PATCH", P(), { rules: src === "-" ? readStdin() : fs.readFileSync(src, "utf8") }); return out("Team rules saved."); }
    case "model-policy": { await api("PATCH", P(), { model_policy: args.join(" ") }); return out("Model policy saved."); }
    case "connect": {
      const exp = flag("expires"), tool = flag("tool"), print = has("print"), personal = has("personal"), dry = has("dry-run");
      if (!print) {
        const lab = args.join(" ").trim() || ((tool || "agent") + " " + os.hostname());
        await connectHere(process.cwd(), lab, { expires: exp, personal: personal, dry: dry });
        return out(dry ? "Preview only. Run the same command without --dry-run to apply it." : "Connected. Next: ask your agent to read " + origin() + "/t/_/sync (token in .handoff.local, sent as Authorization: Bearer) and follow it, to share repos, overview and tasks.");
      }
      const lab = args.join(" ").trim() || "terminal";
      const r = await api("POST", P() + "/tokens", exp ? { label: lab, expires_days: Number(exp) } : { label: lab });
      return out("Link for terminal \"" + lab + "\" (shown once). Run ONE of these from the repo root:\n  " +
        "curl -fsSL \"" + origin() + "/t/" + r.token + "/install.sh\" | sh\n  irm \"" + origin() + "/t/" + r.token + "/install.ps1\" | iex\n" +
        "Or paste to the AI: Set up Handoff for this project. Fetch " + origin() + "/t/" + r.token + "/setup and follow its instructions exactly. Keep the token out of git.");
    }
    case "repo": {
      if (args[0] !== "add" || !args[1] || !args[2]) die("usage: repo add <name> <https url>");
      await api("POST", P() + "/repos", { name: args[1], url: args[2] }); return out("Repo " + args[1] + " added.");
    }
    case "share": {
      const r = await api("PUT", P() + "/share", { on: args[0] !== "off" });
      return out(r.key ? "Read-only link: " + origin() + "/s/" + r.key : "Share link turned off.");
    }
    case "github": {
      const sub = args[0];
      if (sub === "off") { await api("PUT", P() + "/github-hook", { on: false }); return out("GitHub webhook turned off."); }
      let d = await snap(), url = d.project.github_hook_key ? origin() + "/hooks/github/" + d.project.github_hook_key : null, secret = d.project.github_hook_secret;
      if (sub === "on" || !url || !secret) { const r = await api("PUT", P() + "/github-hook", { on: true }); url = r.url; secret = r.secret; }
      if (sub !== "connect") return out("Payload URL: " + url + "\nSecret: " + secret + "\nContent type: application/json; events: Pushes, Pull requests.\nOr let this tool add it to every GitHub repo of the project (needs the gh CLI): node hh.mjs github connect");
      d = await snap();
      let done = 0;
      for (const r of d.repos) {
        const m = String(r.url).replace(/\.git$/, "").match(/^https:\/\/github\.com\/([\w.-]+)\/([\w.-]+)\/?$/);
        if (!m) { out("skip " + r.name + ": not a GitHub URL"); continue; }
        const repo = m[1] + "/" + m[2];
        try {
          const hooks = JSON.parse(execFileSync("gh", ["api", "repos/" + repo + "/hooks"], { encoding: "utf8" }));
          for (const h of hooks) if (String((h.config || {}).url || "").includes("/hooks/github/")) execFileSync("gh", ["api", "-X", "DELETE", "repos/" + repo + "/hooks/" + h.id]);
          const body = JSON.stringify({ name: "web", active: true, events: ["push", "pull_request"], config: { url, secret, content_type: "json", insecure_ssl: "0" } });
          execFileSync("gh", ["api", "-X", "POST", "repos/" + repo + "/hooks", "--input", "-"], { input: body, encoding: "utf8" });
          out("ok   " + repo); done++;
        } catch (e) { out("FAIL " + repo + ": " + String(e.message).split("\n")[0] + " (is gh installed and signed in with admin rights on the repo?)"); }
      }
      return out(done + " repo(s) connected.");
    }
    case "watch": {
      const exec = flag("exec"), every = Math.max(10, Number(flag("interval") || 20)), slot = "watch_" + pid();
      let after = cfg[slot];
      if (after == null) { const r0 = await api("GET", P() + "/wakeups?after=0"); after = r0.last_id; cfg[slot] = after; save(); } // start from now
      console.log("Watching for anything addressed to you (every " + every + " s). Ctrl+C to stop." + (exec ? "\nOn each wake-up: " + exec : ""));
      for (;;) {
        let r;
        try { r = await api("GET", P() + "/wakeups?after=" + after); } catch (e) { console.error("hh: " + (e && e.message ? e.message : e) + "; retrying"); await sleep(every * 1000); continue; }
        for (const x of r.items) console.log(new Date(x.created_at).toLocaleTimeString() + "  #" + x.id + " " + x.kind + " from " + x.from + (x.via === "ai" ? " (AI)" : "") + ": " + x.body.replace(/\s+/g, " ").slice(0, 160));
        after = r.last_id; cfg[slot] = after; save();
        if (r.items.length && exec) {
          console.log("Running: " + exec);
          const res = spawnSync(exec, { shell: true, stdio: "inherit", env: Object.assign({}, process.env, { HH_WAKE_IDS: r.items.map((x) => x.id).join(",") }) });
          console.log("Done (exit " + res.status + "). Watching again.");
        }
        await sleep(every * 1000);
      }
    }
    case "digest": { const r = await api("GET", P() + "/digest" + (flag("hours") ? "?hours=" + Number(flag("hours")) : "")); return out(r.markdown); }
    case "export": {
      const key = process.env.HH_KEY || cfg.key; if (!key) die("not signed in");
      const r = await fetch(origin() + "/api" + P() + "/export.md", { headers: { authorization: "Bearer " + key } });
      if (!r.ok) die("HTTP " + r.status);
      const t = await r.text(); if (args[0]) { fs.writeFileSync(args[0], t); return out("Saved " + args[0]); } return out(t);
    }
    case "api": {
      const method = String(args[0] || "").toUpperCase(), p = args[1];
      if (!method || !p) die("usage: api <METHOD> </path> [json|-]");
      const raw = args[2] === "-" ? readStdin() : args[2];
      return out(await api(method, p, raw ? JSON.parse(raw) : undefined));
    }
    default: return die("unknown command " + cmd + ". Run: node hh.mjs help");
  }
}
main().catch((e) => die(e.message));
`;

const ORIGIN_RE = /^https?:\/\/[A-Za-z0-9.-]{1,253}(?::\d{1,5})?$/;
// The version is a hash of the source, so it changes exactly when the CLI does (no number to remember to bump).
export const CLI_VERSION = createHash("sha256").update(SRC).digest("hex").slice(0, 10);
export const cliSource = (origin: string) => SRC.replace("__ORIGIN__", ORIGIN_RE.test(origin) ? origin : "").replace("__VERSION__", CLI_VERSION);
