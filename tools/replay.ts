// Replay a run log and print the final state hash. Agents use it to prove determinism and to debug desyncs.
// Usage: npx tsx tools/replay.ts <log.json>
// log.json: { "seed": 42, "commands": [ ... ] }   (commands arrive with structures in 0.4.0)
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { createRun } from "@clanfall/core";

const log = JSON.parse(readFileSync(process.argv[2] ?? "", "utf8")) as { seed: number; commands?: unknown[] };
const state = createRun(log.seed);
console.log(`seed ${state.seed}, ${log.commands?.length ?? 0} commands, rules v${state.rulesVersion}`);
console.log("state sha256", createHash("sha256").update(JSON.stringify(state)).digest("hex"));
