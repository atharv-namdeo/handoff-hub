// End-to-end tests: starts a local stand-in for Supabase (real Postgres in memory, with the migrations applied),
// starts the server against it, and runs the suites. No Supabase project or network needed.  npm run test:e2e
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import net from "node:net";

const here = (f) => fileURLToPath(new URL(f, import.meta.url));
const root = here("../../");
const SHIM = 8801, APP = 8798;
const kids = [];
const start = (args, env = {}) => { const k = spawn(process.execPath, args, { cwd: root, env: { ...process.env, ...env }, stdio: ["ignore", "ignore", "inherit"] }); kids.push(k); return k; };
const up = (port, ms = 30000) => new Promise((res, rej) => {
  const t0 = Date.now();
  const tryOnce = () => { const s = net.connect(port, "127.0.0.1"); s.once("connect", () => { s.destroy(); res(); }); s.once("error", () => Date.now() - t0 > ms ? rej(new Error("port " + port + " did not open")) : setTimeout(tryOnce, 250)); };
  tryOnce();
});
const run = (file) => new Promise((res) => spawn(process.execPath, [here(file)], { stdio: "inherit", env: { ...process.env, BASE: "http://localhost:" + APP } }).once("exit", (c) => res(c ?? 1)));

let code = 1;
try {
  start([here("shim.mjs")], { SHIM_PORT: String(SHIM) });
  await up(SHIM);
  start([here("../../node_modules/tsx/dist/cli.mjs"), "src/index.ts"], { PORT: String(APP), SUPABASE_URL: "http://localhost:" + SHIM, SUPABASE_ANON_KEY: "anon", SUPABASE_SERVICE_ROLE_KEY: "service", HH_TEST_WAKE_PREFIX: "http://127.0.0.1:8803/", ADMIN_PASSWORD: "test-admin-pass", UNLIMITED_USERS: "vipuser, Someone-Else" });
  await up(APP);
  code = 0;
  for (const f of ["team.mjs", "talk.mjs", "feat.mjs", "fix.mjs", "overview.mjs", "session.mjs", "sync.mjs", "trust.mjs", "wake.mjs", "idem.mjs", "agents.mjs", "terminal.mjs", "scope.mjs", "profile.mjs", "goals.mjs", "security.mjs", "admin.mjs", "disputes.mjs", "plan.mjs"]) { console.log("\n== " + f); if (await run(f)) code = 1; }
} catch (e) { console.error(e.message); }
for (const k of kids) k.kill();
process.exit(code);
