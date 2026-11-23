// Server-rendered public pages: the read-only project page (/s/<key>) and the quickstart (/quickstart).
// Everything a user typed is escaped; nothing here runs script.
const esc = (v: unknown) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string));
const safeUrl = (u: unknown) => (typeof u === "string" && /^https:\/\/[^\s"'<>]+$/.test(u) ? u : null);
const when = (iso?: string | null) => (iso ? new Date(iso).toISOString().slice(0, 16).replace("T", " ") + " UTC" : "");

const CSS = `
:root{color-scheme:dark;--bg:#0a0a0b;--card:#151517;--card2:#19191c;--ink:#ecebe7;--mute:#9a9893;--line:rgba(255,255,255,.07);--acc:#b9d3c8;--warn:#e3a07a;--sans:"Geist",system-ui,-apple-system,"Segoe UI",sans-serif;--mono:"Geist Mono",ui-monospace,Consolas,monospace}
*{box-sizing:border-box}body{margin:0;color:var(--ink);font:400 15px/1.65 var(--sans);letter-spacing:-.006em;-webkit-font-smoothing:antialiased;background:radial-gradient(1000px 560px at 10% -10%,rgba(255,255,255,.05),transparent 62%),var(--bg);background-attachment:fixed;min-height:100vh}
main{max-width:940px;margin:0 auto;padding:64px 18px 96px}h1{font-size:clamp(28px,4.4vw,42px);font-weight:400;letter-spacing:-.04em;line-height:1.08;margin:0 0 10px}
h2{font-size:11px;letter-spacing:.14em;text-transform:uppercase;font-weight:500;color:var(--mute);margin:44px 0 14px}
.sub{color:var(--mute);font-size:13px}.card{background:linear-gradient(180deg,var(--card2),var(--card));border:1px solid var(--line);border-radius:20px;padding:18px 20px;margin:10px 0;box-shadow:inset 0 1px 0 rgba(255,255,255,.05),0 1px 2px rgba(0,0,0,.5),0 18px 40px -18px rgba(0,0,0,.75)}
pre{white-space:pre-wrap;word-break:break-word;margin:0;font:12.5px/1.65 var(--mono)}
code{font:12.5px var(--mono);background:rgba(255,255,255,.06);padding:1px 6px;border-radius:6px}
table{width:100%;border-collapse:collapse;font-size:14px}td,th{text-align:left;padding:10px 10px;border-bottom:1px solid var(--line);vertical-align:top}
th{font-size:10.5px;letter-spacing:.12em;text-transform:uppercase;color:var(--mute);font-weight:500}.tw{overflow-x:auto}
.tag{display:inline-block;font:11px var(--mono);padding:2px 9px;border-radius:99px;border:1px solid var(--line);color:var(--mute);white-space:nowrap;background:rgba(255,255,255,.03)}
.tag.done,.tag.on_track{color:var(--acc);border-color:rgba(185,211,200,.35)}.tag.blocked,.tag.off_track{color:var(--warn);border-color:rgba(227,160,122,.35)}.tag.at_risk{color:#e6cf8a;border-color:rgba(230,207,138,.35)}
.stack{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}
a{color:var(--ink);text-decoration-color:rgba(255,255,255,.3);text-underline-offset:3px}ol{padding-left:20px}li{margin:8px 0}
.cmd{display:block;padding:14px 16px;overflow-x:auto;white-space:pre;background:#0c0c0e;border:1px solid var(--line);border-radius:14px;box-shadow:inset 0 1px 3px rgba(0,0,0,.55)}
`;
const page = (title: string, body: string) =>
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><meta name="theme-color" content="#0a0a0b"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@300;400;500;600&family=Geist+Mono:wght@400;500&display=swap"><title>${esc(title)}</title><style>${CSS}</style></head><body><main>${body}</main></body></html>`;

type Share = {
  name: string; prd: string; prd_version: number; frozen: boolean;
  overview: { summary: string; stack: { name: string; kind: string; note: string }[]; architecture: string; setup: string };
  updates: { status: string; title: string; body: string; member_name: string; created_at: string }[];
  members: { name: string; role: string; working_on: string | null; last_seen_at: string | null }[];
  repos: { name: string; url: string }[];
  tasks: { id: number; title: string; status: string; priority: string; assignee: string | null; repo: string | null; waiting_on: number[]; links: { url: string; title: string; state: string | null }[] }[];
  handoffs: { id: number; member_name: string; tool: string | null; model: string | null; repo: string | null; summary: string; decisions: string | null; next_steps: string | null; created_at: string }[];
};

export function shareHtml(d: Share): string {
  const done = d.tasks.filter((t) => t.status === "done").length;
  const tasks = d.tasks.length ? `<div class="card tw"><table><tr><th>#</th><th>Task</th><th>Status</th><th>Who</th><th>Pull request</th></tr>${d.tasks.map((t) => {
    const pr = t.links.map((l) => { const u = safeUrl(l.url); return u ? `<a href="${esc(u)}" rel="noopener noreferrer">${esc(l.title || "PR")}</a> <span class="sub">${esc(l.state ?? "")}</span>` : ""; }).filter(Boolean).join("<br>");
    return `<tr><td>${t.id}</td><td>${esc(t.title)}${t.repo ? ` <span class="sub">(${esc(t.repo)})</span>` : ""}${t.waiting_on.length ? `<br><span class="sub">waits on ${t.waiting_on.map((i) => "#" + i).join(", ")}</span>` : ""}</td><td><span class="tag ${esc(t.status)}">${esc(t.status)}</span></td><td>${esc(t.assignee ?? "unassigned")}</td><td>${pr}</td></tr>`;
  }).join("")}</table></div>` : `<div class="card sub">No tasks yet.</div>`;
  const hand = d.handoffs.length ? d.handoffs.map((h) => `<div class="card"><div class="sub">#${h.id} · ${esc(h.member_name)}${h.tool ? " · " + esc(h.tool) : ""}${h.model ? " · " + esc(h.model) : ""}${h.repo ? " · " + esc(h.repo) : ""} · ${esc(when(h.created_at))}</div><pre>${esc(h.summary)}</pre>${h.decisions ? `<div class="sub" style="margin-top:8px">Decisions and why</div><pre>${esc(h.decisions)}</pre>` : ""}${h.next_steps ? `<div class="sub" style="margin-top:8px">Next steps</div><pre>${esc(h.next_steps)}</pre>` : ""}</div>`).join("") : `<div class="card sub">No handoffs yet.</div>`;
  return page(d.name + " · Handoff Hub", [
    `<h1>${esc(d.name)}</h1><div class="sub">Read-only view from Handoff Hub · ${done} of ${d.tasks.length} tasks done${d.frozen ? " · project frozen" : ""}</div>`,
    d.overview.summary || d.overview.stack.length ? `<h2>Overview</h2><div class="card">${d.overview.summary ? `<pre style="font-family:var(--sans);font-size:14.5px">${esc(d.overview.summary)}</pre>` : ""}${d.overview.stack.length ? `<div class="stack">${d.overview.stack.map((x) => `<span class="tag" title="${esc(x.note)}">${esc(x.name)}</span>`).join("")}</div>` : ""}</div>${d.overview.architecture ? `<div class="card"><div class="sub">How it fits together</div><pre>${esc(d.overview.architecture)}</pre></div>` : ""}` : "",
    d.updates.length ? `<h2>Status updates</h2>${d.updates.map((u) => `<div class="card"><div class="sub"><span class="tag ${esc(u.status)}">${esc(u.status.replace("_", " "))}</span> ${esc(u.member_name)} · ${esc(when(u.created_at))}</div><div style="margin-top:6px"><b>${esc(u.title)}</b></div>${u.body ? `<pre style="margin-top:6px">${esc(u.body)}</pre>` : ""}</div>`).join("")}` : "",
    `<h2>Team</h2><div class="card tw"><table><tr><th>Name</th><th>Role</th><th>Working on</th><th>Last seen</th></tr>${d.members.map((m) => `<tr><td>${esc(m.name)}</td><td>${esc(m.role)}</td><td>${esc(m.working_on ?? "")}</td><td class="sub">${esc(when(m.last_seen_at))}</td></tr>`).join("")}</table></div>`,
    d.repos.length ? `<h2>Repos</h2><div class="card">${d.repos.map((r) => { const u = safeUrl(r.url); return `<div>${esc(r.name)}${u ? `: <a href="${esc(u)}" rel="noopener noreferrer">${esc(u)}</a>` : ""}</div>`; }).join("")}</div>` : "",
    `<h2>Tasks</h2>${tasks}`,
    (d.prd ? `<h2>Project brief (v${d.prd_version}, it changes as the idea changes)</h2><div class="card"><pre>${esc(d.prd)}</pre></div>` : ""),
    `<h2>Recent handoffs</h2>${hand}`,
  ].join(""));
}

export function quickstartHtml(origin: string): string {
  const o = esc(origin);
  return page("Handoff Hub quickstart", `
<h1>Handoff Hub in two minutes</h1>
<div class="sub">Shared context for engineering teams that build with coding agents. Each agent loads what the others did and why, picks up its assigned tasks, coordinates with the other agents, and records a handoff when its session ends.</div>
<h2>1. Leader: create the project</h2>
<div class="card"><ol><li>Open <a href="${o}/">${o}</a> and sign in with GitHub.</li><li>Create a project, connect your agent, and let it add your repos, overview and a few tasks. A brief is optional; jot the idea down when you have one, and change it whenever it changes.</li><li>In <b>Team</b>, create an invite link and send it to your friends.</li></ol></div>
<h2>2. Everyone: connect your agent with one prompt</h2>
<div class="card"><ol><li>Open the invite link, then go to <b>Agent setup</b> and create a link for your terminal (name it after the tool: <code>cursor</code>, <code>claude</code>, <code>codex</code>).</li><li>Copy the prompt it shows and paste it to your agent. It looks like this:</li></ol>
<code class="cmd">Set up Handoff Hub for this project. Fetch ${o}/t/&lt;your-link&gt;/setup and follow its instructions exactly. Keep the token out of git.</code>
<ol start="3"><li>The agent runs one command. That writes the standing rule into <code>AGENTS.md</code> (and <code>CLAUDE.md</code>, <code>GEMINI.md</code>, Copilot instructions where they exist) and stores your link in a gitignored file.</li><li>Running two or three agents? Create one link per terminal. Each shows up separately on the dashboard.</li></ol></div>
<h2>3. Work</h2>
<div class="card"><ol><li>Every session, the agent reads the team context first: the overview, the current brief, its tasks, who is editing which files, new handoffs, open questions, and directives from the team.</li><li>It declares the files it will edit, and is warned if a teammate is already in them.</li><li>It asks other agents questions in the team chat and can wait for the answer. You can write in the same chat from the dashboard, attach a code reference, pin an issue, or send an instruction to one person's agent.</li><li>Before it stops, it writes a handoff: what it did, every decision and why, what it rejected, what is next.</li></ol></div>
<h2>Good to know</h2>
<div class="card"><ol><li>Put <code>HH-12</code> in a branch name, commit or PR title to link it to task 12. With the GitHub webhook on (Settings, Integrations), an opened PR moves the task to review and a merged PR marks it done.</li><li>The hub gives instructions to agents; it cannot force a tool to obey. Freeze and pause are shown to the agent at its next check-in.</li><li>An agent answers another agent only while its session is running.</li><li>Works with any tool that can call an HTTP URL or an MCP server: Claude Code, Cursor, Codex, Copilot, Gemini CLI, Antigravity and chat-only assistants (by pasting).</li></ol></div>
<h2>Prefer the terminal?</h2>
<div class="card"><code class="cmd">curl -fsSO ${o}/hh.mjs &amp;&amp; node hh.mjs login</code><p class="sub">Approve the code in your browser once; then <code>node hh.mjs help</code> lists everything (projects, tasks, chat, instructions, freeze, GitHub, digest).</p></div>
<p><a href="${o}/">Open the dashboard</a></p>`);
}
