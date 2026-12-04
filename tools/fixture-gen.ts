// Prints a sample run log for tools/fixtures/sample-run.json. Usage: npx tsx tools/fixture-gen.ts > tools/fixtures/sample-run.json
import { applyAll, boardNeighbors, createRun, type Command } from "@clanfall/core";

const s = createRun(4242);
const ring = s.board.tiles.filter((t) => t.colonized && t.id !== s.board.hearth).map((t) => t.id);
const frontier = s.board.tiles.filter((t) => !t.colonized && !t.feature && boardNeighbors(s.board, t.id).some((n) => s.board.tiles[n]!.colonized)).map((t) => t.id);
// Buys whatever the seeded shop offers in slots 0 and 1, rerolls once, locks, and plays two rounds.
const commands: Command[] = [
  { type: "buy", slot: 0, tile: ring[0]! },
  { type: "buy", slot: 1, tile: ring[1]! },
  { type: "reroll" },
  { type: "lock" },
  { type: "nextRound" },
  { type: "buyKin" },
  { type: "colonize", tile: frontier[0]! },
  { type: "move", uid: 2, tile: frontier[0]! },
  { type: "sell", uid: 1 },
  { type: "nextRound" },
];
const out = applyAll(s, commands);
if (out.rejected.length) throw new Error(`sample run has refused commands: ${JSON.stringify(out.rejected)}`);
console.log(JSON.stringify({ seed: 4242, commands }, null, 1));
