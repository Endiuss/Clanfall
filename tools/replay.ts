// Replay a match log and print the final state hash. Agents use it to prove determinism and to debug desyncs.
// Usage: npx tsx tools/replay.ts <log.json>
// log.json: { "seed": 42, "players": ["a","b"], "turns": [ { "a": [cmd...], "b": [cmd...] }, ... ] }
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { asPlayerId, createMatch, resolveTurn, type Command, type PlayerId } from "@clanfall/core";

const log = JSON.parse(readFileSync(process.argv[2] ?? "", "utf8")) as { seed: number; players: [string, string]; turns: Record<string, Command[]>[] };
const players = log.players.map(asPlayerId) as [PlayerId, PlayerId];
let state = createMatch(log.seed, players);
for (const [i, t] of log.turns.entries()) {
  const out = resolveTurn(state, new Map(players.map((p) => [p, t[p] ?? []])));
  for (const r of out.rejected) console.log(`turn ${i}: ${r.player} command ${r.index} rejected: ${r.error}`);
  state = out.state;
}
console.log(JSON.stringify(state.clans.map((c) => ({ id: c.id, ...c.resources })), null, 1));
console.log("state sha256", createHash("sha256").update(JSON.stringify(state)).digest("hex"));
