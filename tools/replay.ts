// Replay a run log and print the final state hash. Agents use it to prove determinism and to debug desyncs.
// Usage: npx tsx tools/replay.ts <log.json>
// log.json: { "seed": 42, "commands": [ { "type": "buy", "slot": 0, "tile": 23 }, { "type": "nextRound" }, ... ] }
//   (buy takes a shop slot; a full example is tools/fixtures/sample-run.json)
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { applyAll, createRun, type Command } from "@clanfall/core";

const log = JSON.parse(readFileSync(process.argv[2] ?? "", "utf8")) as { seed: number; commands?: Command[] };
const { state, rejected } = applyAll(createRun(log.seed), log.commands ?? []);
for (const r of rejected) console.log(`command ${r.index} rejected: ${r.error}`);
console.log(`seed ${state.seed}, ${log.commands?.length ?? 0} commands, round ${state.round}, silver ${state.silver}, rules v${state.rulesVersion}`);
console.log("state sha256", createHash("sha256").update(JSON.stringify(state)).digest("hex"));
