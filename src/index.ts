import "node:process";
import { serve } from "@hono/node-server";
import { app } from "./app.js";

// Local dev server. On Vercel the same app runs via api/index.ts.
const port = Number(process.env.PORT ?? 8787);
serve({ fetch: app.fetch, port }, () => console.log(`handoff-hub on http://localhost:${port}`));
