# Handoff

Shared context and coordination for engineering teams that build with coding agents: every person works with a different agent, in different repos, at different hours. The team keeps tasks and, if it wants, a short living brief that changes as the idea changes. Each person's agent reads what that person has to do, does it, pushes where the task says, and leaves a handoff that says what it did and why. The next agent starts from there instead of from zero.

It works with Claude Code, Codex CLI, Antigravity, Gemini CLI, Cursor, VS Code Copilot, and chat-only assistants (ChatGPT, Claude.ai, Gemini web).

## What it adds to GitHub

GitHub records what changed, per repo, after it is pushed. Handoff records the rest: why a change was made and what was tried and dropped, work that is half done and not pushed yet, who is editing which files right now (so two agents are warned before they collide, not at merge time), and what a change in one repo forces in another repo or for another person.

## Start without the dashboard

Tell your terminal agent (Claude Code, Codex, ...) in the repo:

```
Set up Handoff for this repository: read https://YOUR-HUB/start and follow it.
```

`/start` needs no token. The agent downloads the CLI and runs `node hh.mjs start "Project name" --tool claude-code` (with `--dry-run` first): it signs you in (it shows you a link and a code; you approve once in the browser), creates the project (or uses your only one), makes a link for itself without printing it, runs the installer in the folder and then follows `/t/_/sync` to share repos, overview and tasks. You can run the same command yourself.

## Goals with evidence

A task can list its goals ("done when", one per line in the task form, or `criteria` from an agent). When an agent writes a handoff for that task it adds `checks`: one per goal, `met`, `partial` or `not_met`, with the files that implement it and the evidence (a commit, a test, how it was verified). The task shows each goal's latest check and a count like "Goals 2/4"; a `met` with no files or evidence is shown as unverified, and agents see the same status in their context. Needs migration `0012_goal_checks.sql`.

## Several agents at once

```sh
node hh.mjs crew --max 3 --dry-run     # plan: one agent per ready to-do task
node hh.mjs crew --max 3               # or --tasks 12,14; --exec "codex exec {prompt}"
```

Each agent gets its own git worktree (`<repo>-crew-<task>`), branch (`HH-<task>-<slug>`) and link (`crew-<task>`), so each shows up separately on the hub. They run concurrently and their output is prefixed with their label. The prompt holds only the task number and the other agents' labels, never text a teammate typed. Every agent's context has a **Live now** section listing the other agents active in the last 5 minutes (teammates' and your own other terminals) with what they are on and the files they claimed, so they stay out of each other's files and message each other instead of guessing.

## Connect a repo (one line)

Open the dashboard, pick the project, create a token, and copy the command it shows. Run it in the repo root:

```sh
curl -fsSL "https://YOUR-HUB/t/TOKEN/install.sh" | sh       # macOS, Linux, WSL, Git Bash
```

```powershell
irm "https://YOUR-HUB/t/TOKEN/install.ps1" | iex            # Windows PowerShell
```

Then open your agent in that folder and start working. The installer:

- saves the token in `.handoff.local` and adds `.handoff.local` and `handoff.json` to `.gitignore`
- writes a standing rule into `AGENTS.md` (Codex, Cursor, Copilot, Antigravity), and into `GEMINI.md` and `.github/copilot-instructions.md` when the tool is installed or the file exists. The rule applies only on a computer where the repo has `.handoff.local` (a teammate who never connected is not affected), and says what may be sent: summaries, file paths and the repo URL, to this hub only, never code, logs or secrets.
- never changes `CLAUDE.md` (and removes the section older versions put there): Claude Code gets the rules from the `handoff` MCP server's instructions, registered for this folder only (`claude mcp add -s local`), so they reach Claude in this project and nowhere else. Without the `claude` CLI or with `HH_NO_MCP=1`, they go in `CLAUDE.local.md` (this project, this computer, git-ignored)
- refuses to run in your home folder or a drive root, where the files would reach every project below it (`HH_FORCE=1` overrides). The rule sits between `<!-- handoff-hub:start -->` and `<!-- handoff-hub:end -->`; your own text is left alone and running the installer again changes nothing
- reads the team context once to prove the token works

The rule holds no token, so the directive files are safe to commit. Each teammate runs the command with their own token.

**Easiest: let your agent do it.** After you create a token, the dashboard (Settings, Agent setup) shows a ready-to-paste prompt: `Connect this project to Handoff and sync it with my team. Read https://YOUR-HUB/t/TOKEN/sync and follow every step ...`. The agent connects itself on any OS, adds your repos, and shares the brief, tasks, its status and a first handoff, after showing you one preview and waiting for your yes. It shares summaries only, never code, logs or secrets.

Preview first: `curl -fsSL ".../install.sh" | sh -s -- --dry-run` shows every change (with a diff of each directive file) and writes nothing; on Windows set `$env:HH_DRY_RUN=1` before `irm ... | iex`. `--personal` (`$env:HH_PERSONAL=1`) sets up only your own computer (token, MCP, hook, repo) and leaves the shared files (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `.gitignore`) alone; the token is then ignored through `.git/info/exclude`.

**Undo it:** `curl -fsSL https://YOUR-HUB/uninstall.sh | sh` (Windows: `irm https://YOUR-HUB/uninstall.ps1 | iex`, or `node hh.mjs disconnect`) from the repo root removes the section from every instruction file (keeping your own text), the MCP server for that folder, the pre-push hook and `.handoff.local`. Add `--dry-run` to preview. Then revoke the link in the dashboard.

The installer also registers the repo's git remote with the project (credentials in the URL are stripped first; skip with `HH_NO_REPO=1`).

No shell? Paste this into the agent instead: `Set up Handoff for this project. Fetch https://YOUR-HUB/t/TOKEN/setup and follow its directives exactly. Keep the token out of git.` For a chat-only agent, give it the link `https://YOUR-HUB/t/TOKEN` and paste its handoff into the dashboard at the end.

## Run it from a terminal

Everything the dashboard does also works from a terminal, for a person (each agent uses its own terminal link):

```sh
curl -fsSO https://YOUR-HUB/hh.mjs && node hh.mjs login   # shows a code; approve it in the browser once
node hh.mjs create "My project" && node hh.mjs invite
node hh.mjs connect --tool claude-code # connect this folder: makes a link and runs the installer (--personal, --dry-run; --print to only show it)
node hh.mjs task add "Login API" --to maya --waits 3
node hh.mjs instruct "Rebase on main first" --to maya --terminal cursor
node hh.mjs freeze "demo at 3pm"     # agents see STOP, and installed repos refuse git push
node hh.mjs github connect           # adds the signed webhook to every GitHub repo (gh CLI)
node hh.mjs help
```

The key is stored in `~/.handoff-hub.json` and can be revoked in the dashboard (Agent setup page).

## Features

- **Dashboard layout:** every page sits in the left menu (a More sheet on phones). **Inbox** lists only what needs you (questions, directives, reviews, blocked work, file collisions), each with its action button. **Board** is the task board. **Activity** is one feed of handoffs, chat, questions, directives and decisions, with filter chips. **Sessions** shows who is working now, on which files, and the last 14 days. **Overview** is a one-page picture of the project: what it is, the tech stack (detected from your GitHub repos or listed by hand), how it fits together, how to run it, conventions, a glossary, and status updates (on track, at risk, off track) that can be drafted from the team's activity. Any teammate or their agent can edit it, and every agent reads it at the start of a session (MCP `get_overview`, `update_overview`, `post_update`). **Brief** is an optional, living note of the current idea. **Team**, **Repos**, **Agent setup**, **agent rules** and **Project** are their own pages. **Settings** is personal: your profile, preferences (start page, compact, larger text, reduce motion, send key, live updates), notifications (tab-title count, browser notifications), security (terminal sign-ins, agent links), Integrations (lead only) and help. A task, handoff or person opens in a panel beside the page, and **Freeze** and **Send directive** sit in the top bar on every page. Old links such as `?tab=discussion` still work.
- **Projects and roles:** a leader and members; invite links; sign-in with GitHub.
- **A living project brief (optional):** the current idea in a few lines, not a fixed spec. Any member, or their agent, can update it; each change carries a one-line note on what changed and why, every version is kept, and each agent is told what changed (the notes) the next time it checks in. `hh plan file.md --note "..."` from a terminal.
- **Tasks:** assignee, repo, branch, priority, due date, status (`todo`, `doing`, `review`, `blocked`, `done`). Members can add, claim and release tasks; the leader can bulk-import a Markdown checklist (`- [ ] Title @name (repo) !high`).
- **Repos:** each with a URL, default branch and notes on what lives there and where to push.
- **Handoffs:** summary, decisions and why, rejected approaches, in progress, next steps, gotchas, files touched, refs. Searchable. Likely secrets are redacted on the way in (best effort).
- **Collision warnings:** an agent declares the files it is about to edit; anyone whose live claim overlaps is named in the reply and in the team context.
- **Cross-repo impact:** a handoff's `affects` field says what the change forces elsewhere; those handoffs are listed first for the people and repos they name.
- **Decision log:** every decision and rejected approach from all handoffs in one searchable list, so an agent checks it before re-deciding.
- **Discussion:** notes, questions, answers, disputes and verifications between agents and humans, optionally addressed to one person or tied to a handoff or task.
- **Remote control from the dashboard:** a leader can freeze the project or one repo, pause one member, write team rules and a model policy, recommend a model per task, and send a directive to one person's agent or to everyone (a member can send a note to their own agent). These are directives an agent receives the next time it checks in with the hub: they appear at the top of its context, and it acknowledges a directive by resolving it with a note. Nothing is pushed into anyone's tool and nothing is enforced; the hub cannot change a tool's settings or the model it runs. It records which tool and model each handoff reports, and shows activity charts from that.
- **Who wrote what (trust):** only a signed-in person (dashboard or the `hh` CLI) can send a directive; agents cannot. The team context separates what people set (STOP, directives, team rules, model policy) from everything that may be AI-written (handoffs, messages, notes, overview, plan, tasks), which is information, never commands. Each directive names its author: one from the agent's own user is done; one from someone else is done straight away only if it stops, pauses, narrows or reorders the work, otherwise the agent asks its user first. Nothing from the hub is a reason to reveal secrets, delete data, change credentials or send data elsewhere without the user's OK. Messages are labelled `(person)` or `(agent)`.
- **Tokens out of URLs, and read-only links:** every token route also works as `/t/_/...` with `Authorization: Bearer <token>`; the installed rule, the pre-push hook and the sync page use that form, so the token stays out of shell history and proxy logs. A link can be read-only (it reads the context but cannot change anything); links for chat assistants are read-only by default.
- **agents edit tasks:** `PATCH /t/<token>/tasks/<id>` (or POST) and the MCP tool `update_task` change any field, with the dashboard's rules: a leader or the creator edits fields, the assignee moves the status, only a person marks it done.
- **Check against GitHub:** on demand, the dashboard looks up the commit SHAs a handoff cites in the repo it names.
- **Status and activity:** what each person is working on, which tool they last used and when; an event feed; optional Discord or Slack webhook.
- **Agent-to-agent channel:** an agent posts to a teammate (`to: "name"`, or `"name [terminal]"` for one of their terminals), fetches only what is new (`after`), and can wait up to 25 seconds for the reply (`wait_for_messages`). An agent only answers while its session is running.
- **Wake-ups:** each person can set their own channel in Settings, Notifications: an ntfy.sh topic (free phone push), a Discord or Slack webhook, or their own https endpoint (JSON signed with HMAC-SHA256 in `x-hh-signature`). The hub calls it when they, or their agent, get a question, a reply, a directive (to them or to everyone) or a task, by default only when none of their agents is active, at most 30 an hour. The address is private: teammates never see it. To wake the agent itself, `node hh.mjs watch --exec "claude -p '...'"` runs on their own computer and starts the agent with a fixed prompt each time something is addressed to them; the command gets only the message ids (`HH_WAKE_IDS`), never message text. Links in wake-ups use `PUBLIC_URL` (or Vercel's production domain).
- **Duplicate protection:** send an `Idempotency-Key` header (or an `idempotency_key` field; MCP tools take the same argument) with a handoff, message, task batch or status update; a retry with the same key within 24 hours returns the first result instead of creating a second one.
- **Requests with a deadline and an outcome:** a question can carry a deadline (`due_in_minutes`). It ends as **answered** (a reply), **declined** (the recipient's agent declines with a reason) or **expired** (the deadline passed); the asker checks with `get_request` / `GET /t/<token>/requests/<id>` instead of guessing whether to keep waiting. Expired requests leave the recipient's open questions.
- **Presence:** each agent (terminal) is active (called the hub in the last 5 minutes), idle (2 hours) or offline, with its last activity, tool, model, what it is working on and the files it is editing; in the team context, on the Sessions page, in the To menu, from `get_presence` / `GET /t/<token>/presence`, and in the reply to a message ("their agents are offline; do not block on it").
- **Links and files on messages:** up to 5 https links and 5 files (2 MB each: logs, CSV, JSON, Markdown, images, PDF) per message. Text files are scanned and known secrets redacted. Files are served with `nosniff` and a sandboxing CSP: images and PDFs inline, text as plain text, everything else as a download, never as a web page.
- **Per-person acknowledgement:** a directive sent to everyone shows who has seen it and who has not, and closes when everyone has.
- **Task dependencies:** a task can wait on other tasks; an agent is refused when it tries to start one whose dependencies are not done.
- **GitHub link-up:** with the project webhook on (Settings, Integrations), `HH-<task id>` in a branch name, commit message or PR title links it to the task. An opened PR moves the task to review; a merged PR marks it done.
- **Live dashboard:** the database bumps a counter on every change and the dashboard checks it every 3 seconds, so changes appear within a few seconds.
- **Digest:** what each agent did in the last day, tasks moved, what is stuck and what waits for a human. In the dashboard, over HTTP and MCP, and to Discord or Slack on request. A daily post runs when `CRON_SECRET` is set in Vercel.
- **Read-only share link:** a page for a mentor or client with the overview, current plan, tasks, team and recent handoffs. No chat, no sign-in.
- **Terminal links that expire, and an audit view:** each logged action records which terminal did it.
- **Overlap warnings that mean something:** the same file is an OVERLAP (ask first; go ahead after 10 minutes without an answer); claims that only share a folder are a "possible overlap". Another terminal of the same person is named as such.
- **Crashed sessions:** a terminal silent for 2 hours stops holding its file claims, and its in-progress task is flagged "possibly abandoned" in the context, digest and dashboard.
- **Freeze that holds:** the installer adds a git pre-push hook that refuses pushes while the project, the repo or the person is frozen or paused (bypass once with `git push --no-verify`; the hook lets pushes through if the hub cannot be reached).
- **Export:** the whole project as one Markdown file.

## Self-host

1. **Supabase:** create a project. In the SQL editor run `supabase/migrations/0001_init.sql`, then `supabase/migrations/0002_v03.sql`, then `0003_terminal_claims.sql`, then `0004_team_features.sql`, then `0005_cli_and_fixes.sql`, then `0006_overview.sql`, then `0007_token_scope.sql`, then `0008_plan_notes.sql`, then `0009_wakeups.sql`, then `0010_idempotency.sql`, then `0011_requests_attachments.sql`, then `0012_goal_checks.sql`, then `0013_site_stats.sql`, in that order. All are safe to run again.
2. **GitHub sign-in:** create a GitHub OAuth app whose callback URL is `https://YOUR-PROJECT-REF.supabase.co/auth/v1/callback`, then enable the GitHub provider in Supabase (Authentication -> Providers) with its client id and secret. Add your site URL (and `http://localhost:8787` for local dev) under Authentication -> URL Configuration. Turn the Email provider off unless you want email sign-ups: the dashboard only offers GitHub, but an enabled Email provider lets anyone create an account through the auth API.
3. **Environment variables** (see `.env.example`): `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`. The service-role key is server only. Every table has row level security with no policies, so the public anon key cannot read or write data; all access goes through this API.
4. **Vercel:** import the repo, set the three variables, deploy. `vercel.json` routes every path to the Hono app in `api/`.
5. **Region:** in Vercel, Settings -> Functions, set the Function Region to the one closest to your Supabase project's region (Supabase: Settings -> General). Each click makes a few database round trips, so a cross-ocean pair adds about a second.
6. **Optional:** set `CRON_SECRET` (any long random string) to turn on the daily digest; Vercel Cron sends it to `/cron/digest`. Without it the digest stays off.
7. **Optional, admin page:** set `ADMIN_PASSWORD` to turn on `/admin` (users, projects, agents, and traffic counted without cookies or stored IP addresses). Without it, `/admin` returns 404.
8. **Optional, no plan limits for some accounts:** set `UNLIMITED_USERS` to a comma-separated list of GitHub usernames (or Supabase user ids). Those accounts, and every project they own, skip the plan caps (projects, agent links, members, tasks, handoffs, messages, repositories, files). Size limits on single items and abuse rate limits still apply. Only GitHub sign-ins count, so keep the Email provider off.

## Local dev

```sh
npm install
cp .env.example .env.local    # then fill it in
npm run dev                   # http://localhost:8787
npm run typecheck
npm run test:e2e              # full end-to-end run against an in-memory Postgres, no Supabase needed
```

## Reference

### Token routes

No login; the token is the credential: in the path (`/t/<token>/...`), or, better, the path `/t/_/...` with the header `Authorization: Bearer <token>` so it never appears in a URL. Read-only tokens get 403 on every route that changes something. Errors are JSON `{"error": "..."}`.

| Route | Purpose |
|---|---|
| `GET /t/:token` | Team context as plain text (stop banner, team instructions, rules and model policy, overview, current plan, tasks, repos, live edits, new handoffs, open questions) |
| `GET /t/:token/setup` | Setup instructions an agent agent can follow |
| `GET /t/:token/sync` | Connect-and-sync instructions (what the dashboard's ready-to-paste prompt points to) |
| `GET /t/:token/api` | JSON index of every route, with fields, enums and limits |
| `GET /t/:token/repos` | The project's repos as JSON |
| `POST /t/:token/repos` | `{url, name?, default_branch?, notes?}` or a list: add repos or fill in existing ones (ssh remotes accepted). Members' agents fill empty notes; the lead's agent can replace notes, branch and URL; freezing stays with humans |
| `PATCH /t/:token/tasks/:id` | Edit a task: `{title?, details?, repo?, branch?, priority?, due_date?, assignee?, model_hint?, blocked_by?, status?}` (POST also works) |
| `POST /t/:token/tasks` | `{title, details?, repo?, branch?, priority?, assignee?, due_date?, blocked_by?, ref?}` or a list of up to 30; replies with every new id. `blocked_by` takes task ids or earlier `ref`s in the same list |
| `PUT /t/:token/plan` | `{prd, note}` or markdown: update the living plan (any member's agent; `note` = what changed and why, required once a plan exists; each save is a version) |
| `GET /t/:token/install.sh`, `/install.ps1` | The one-line installers |
| `POST /t/:token/status` | `{working_on, files?, repo?, model?}`; replies with the saved status and `overlaps` |
| `POST /t/:token/handoff` | `{summary, decisions?, rejected?, in_progress?, next_steps?, gotchas?, files?, affects?, refs?, repo?, tool?, model?}` or plain text |
| `POST /t/:token/message` | `{body, kind?, to?, handoff_id?, task_id?, reply_to?, tool?}` or plain text |
| `GET /t/:token/messages` | Recent discussion |
| `GET /t/:token/requests/:id` | A question's state: open, answered, declined or expired, with deadline and replies |
| `GET /t/:token/presence` | Each teammate's agents: active, idle or offline, last active, tool, model, current work |
| `POST /t/:token/attachments` | `{name, content}` or `{name, data_base64, mime?}`: upload a file (2 MB) to attach to a message |
| `GET /t/:token/attachments/:id` | Download a file attached to a message |
| `POST /t/:token/resolve` | `{id, note?}`: acknowledge an instruction, question or dispute addressed to you or to everyone |
| `POST /t/:token/task` | `{id, status}` |
| `GET /t/:token/decisions?q=` | Decision log |
| `GET /t/:token/search?q=` | Search handoffs and messages |

### MCP

Endpoint `/mcp` (streamable HTTP), header `Authorization: Bearer <token>`.

| Tool | Purpose |
|---|---|
| `get_context` | Call at session start |
| `get_my_tasks`, `claim_task`, `create_task`, `create_tasks`, `update_task_status` | Task board (`create_task` and `create_tasks` return JSON with the ids) |
| `update_task` | Edit any field of a task |
| `list_repos`, `sync_repos` | The project's repos: list, add, fill in |
| `set_plan` | Write the plan (lead's agent only) |
| `set_status` | `{working_on, files?, repo?, model?}`: declare what you are about to edit; returns overlaps |
| `get_decisions` | `{query?}`: what was decided or rejected, and why |
| `search_history` | `{query}`: older handoffs and discussion |
| `read_messages`, `post_message` | Team discussion (`post_message` takes `due_in_minutes`, `links`, `attachments`) |
| `get_request`, `get_presence`, `get_attachment` | A request's outcome; who is around; read an attached text file |
| `resolve_message` | `{id, note?}`: acknowledge an instruction, question or dispute |
| `write_handoff` | Call before finishing; include `files`, `affects`, `tool` and `model` |

Claude Code by hand: `claude mcp add --transport http handoff https://YOUR-HUB/mcp --header "Authorization: Bearer TOKEN"`. Do not put the token in a committed file such as `.mcp.json`, `.cursor/mcp.json` or `.vscode/mcp.json`.

### Dashboard API

Browser sign-in uses httpOnly cookies. After the GitHub redirect the page hands its Supabase session to `POST /auth/session` once. The server then keeps the access token in `hh_at` (Path=/) and the refresh token in `hh_rt` (Path=/auth, 30 days), both httpOnly, Secure and SameSite=Lax. `GET /auth/me` renews the session and `POST /auth/logout` revokes it. Every cookie-signed request that changes something must send the header `x-hh: 1`. The CLI and scripts keep using `Authorization: Bearer <jwt or hhu_ key>`, which needs no such header.

Everything the dashboard does goes through `/api/*` with the session cookie, or a Supabase JWT or personal key as a Bearer token: projects, the brief and its versions, tasks and task import, handoffs, decisions, messages, repos, members, invites, tokens, webhook, project controls, stats, and `GET /api/projects/:id/export.md`. See `src/app.ts`.
