// Prints a sample run log for tools/fixtures/sample-run.json. Usage: npx tsx tools/fixture-gen.ts > tools/fixtures/sample-run.json
import { boardNeighbors, createRun, type Command } from "@clanfall/core";

const s = createRun(4242);
const ring = s.board.tiles.filter((t) => t.colonized && t.id !== s.board.hearth).map((t) => t.id);
const frontier = s.board.tiles.filter((t) => !t.colonized && !t.feature && boardNeighbors(s.board, t.id).some((n) => s.board.tiles[n]!.colonized)).map((t) => t.id);
const commands: Command[] = [
  { type: "buy", kind: "spear-camp", tile: ring[0]! },
  { type: "staff", uid: 1 },
  { type: "buy", kind: "field", tile: ring[1]! },
  { type: "nextRound" },
  { type: "buyKin" },
  { type: "colonize", tile: frontier[0]! },
  { type: "move", uid: 2, tile: frontier[0]! },
  { type: "sell", uid: 1 },
  { type: "nextRound" },
];
console.log(JSON.stringify({ seed: 4242, commands }, null, 1));
