# Handoff Hub

Async handoff log for teams using different AI coding tools. Each AI calls `get_context` at session start and `write_handoff` at the end, so the next person's AI knows what was done and why.

- MCP endpoint: `/mcp?token=<member token>` (tools: get_context, write_handoff, get_my_tasks, update_task_status)
- Plain-text brief for web AIs: `/t/<token>`; paste-back: `POST /t/<token>/handoff`
- Dashboard: `/`

## Run locally
```
npm install
npm run seed -- Alice Bob
npm run dev
```
