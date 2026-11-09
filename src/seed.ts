import { db, newToken } from "./db.js";

const names = process.argv.slice(2);
if (!names.length) { console.log("usage: npm run seed -- Alice Bob Carol   (first name becomes leader)"); process.exit(1); }
const pid = Number(db.prepare("INSERT INTO projects (name, prd) VALUES (?,?)").run("My Project", "Write the PRD here (dashboard editing comes next).").lastInsertRowid);
const base = process.env.BASE_URL ?? "http://localhost:8787";
names.forEach((n, i) => {
  const token = newToken();
  db.prepare("INSERT INTO members (project_id,name,token,role) VALUES (?,?,?,?)").run(pid, n, token, i === 0 ? "leader" : "member");
  console.log(`\n${n}${i === 0 ? " (leader)" : ""}\n  MCP:         ${base}/mcp?token=${token}\n  Web AI link: ${base}/t/${token}\n  Dashboard token: ${token}`);
});
