// Run one battle headless and print the result. Each side is a run log ({ seed, commands }, the format
// tools/replay.ts reads) or a battle side ({ board, structures }).
// Usage: npm run battle -- --seed 7 a.json b.json [--events]
import { readFileSync } from "node:fs";
import { applyAll, battle, createRun, sideOf, type BattleSide, type Command } from "@clanfall/core";

const args = process.argv.slice(2);
const flag = (name: string) => {
  const i = args.indexOf(name);
  return i < 0 ? undefined : args.splice(i, name === "--events" ? 1 : 2)[1] ?? "";
};
const seedArg = flag("--seed");
const events = flag("--events") !== undefined;
const [fa, fb] = args;
if (!fa || !fb) {
  console.error("usage: npm run battle -- --seed <n> <a.json> <b.json> [--events]");
  process.exit(2);
}

function load(file: string): BattleSide {
  const j = JSON.parse(readFileSync(file, "utf8")) as { seed?: number; commands?: Command[] } & Partial<BattleSide>;
  if (j.board && j.structures) return { board: j.board, structures: j.structures };
  const out = applyAll(createRun(j.seed ?? 0), j.commands ?? []);
  for (const r of out.rejected) console.log(`${file}: command ${r.index} rejected: ${r.error}`);
  return sideOf(out.state);
}

const seed = Number.parseInt(seedArg ?? "0", 10);
const r = battle(seed, load(fa), load(fb));
console.log(`seed ${seed}: winner ${r.winner} after ${r.ticks} ticks (${(r.ticks / 20).toFixed(2)} s), survivors a ${r.survivors.a}, b ${r.survivors.b}`);
for (const s of r.stats) {
  console.log(`  ${s.side} ${String(s.source).padEnd(6)} dealt ${s.damageDealt}, taken ${s.damageTaken}, healed ${s.healing}, kills ${s.kills}`);
}
if (events) for (const e of r.events) console.log(JSON.stringify(e));
console.log("battle hash", r.hash);
