#!/usr/bin/env node
// Prints which agents did what: the delegation log the guard hook writes (reports/agents.log).
//   node scripts/agent-log.mjs [--since 2026-12-04T10:00] [--session <id>]
import { existsSync, readFileSync } from "node:fs";

const args = process.argv.slice(2);
const opt = (k) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : undefined; };
const file = "reports/agents.log";
if (!existsSync(file)) { console.log("no delegations logged yet (reports/agents.log)"); process.exit(0); }
const rows = readFileSync(file, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l))
  .filter((r) => (!opt("since") || r.time >= opt("since")) && (!opt("session") || r.session === opt("session")));
for (const r of rows) {
  console.log(`${r.time}  ${r.decision === "allow" ? "ran    " : "REFUSED"}  ${r.caller} -> ${r.agent}  ${r.description ?? ""}`);
}
const used = {};
for (const r of rows.filter((r) => r.decision === "allow")) used[r.agent] = (used[r.agent] ?? 0) + 1;
console.log(`\n${rows.length} delegations; by agent: ${Object.entries(used).map(([a, n]) => `${a} ${n}`).join(", ") || "none"}; refused: ${rows.filter((r) => r.decision !== "allow").length}`);
