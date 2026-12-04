// Writes the board fixtures for the battle tests and the golden battle table.
// Run after an intended battle rule change: npx tsx tools/battle-fixtures.ts, then review the diff.
import { mkdirSync, writeFileSync } from "node:fs";
import { applyAll, battle, createRun, sideOf, type Command, type StructureKind } from "@clanfall/core";

const DIR = "packages/core/test/fixtures";
const ringOf = (seed: number) => {
  const s = createRun(seed);
  return s.board.tiles.filter((t) => t.colonized && t.id !== s.board.hearth).sort((x, y) => x.r - y.r || x.q - y.q).map((t) => t.id);
};

/** Build orders: [kind, Kin to staff]; Kin beyond the 2 free ones are bought, rounds advanced for Silver as needed. */
const RECIPES: Record<string, { seed: number; build: [StructureKind, number][] }> = {
  bare: { seed: 101, build: [] },
  spears: { seed: 102, build: [["spear-camp", 2]] },
  shields: { seed: 103, build: [["shieldwall-camp", 2], ["spear-camp", 1]] },
  healers: { seed: 104, build: [["spear-camp", 2], ["herb-hut", 1]] },
  towers: { seed: 105, build: [["watch-fire", 0], ["watch-fire", 0], ["spear-camp", 1]] },
  mixed: { seed: 106, build: [["spear-camp", 2], ["sling-camp", 2], ["herb-hut", 1], ["watch-fire", 0], ["field", 0]] },
};

/** Commands that build a recipe through the shop: reroll (or wait a round) until the wanted structure is offered. */
export function commandsFor(seed: number, build: [StructureKind, number][]): Command[] {
  const ring = ringOf(seed);
  const cmds: Command[] = [];
  let state = createRun(seed);
  const run = (c: Command): boolean => {
    const out = applyAll(state, [c]);
    if (out.rejected.length) return false;
    cmds.push(c);
    state = out.state;
    return true;
  };
  const must = (c: Command) => {
    for (let guard = 0; !run(c); guard++) {
      if (guard > 50) throw new Error(`${seed}: ${c.type} keeps being refused`);
      run({ type: "nextRound" });
    }
  };
  build.forEach(([kind, kin], i) => {
    for (let guard = 0; ; guard++) {
      if (guard > 200) throw new Error(`${seed}: ${kind} never offered`);
      const slot = state.shop.offers.indexOf(kind);
      if (slot >= 0 && run({ type: "buy", slot, tile: ring[i]! })) break;
      if (slot < 0 && run({ type: "reroll" })) continue;
      run({ type: "nextRound" });
    }
    const uid = state.nextUid - 1;
    for (let k = 0; k < kin; k++) {
      if (state.kinFree === 0) must({ type: "buyKin" });
      must({ type: "staff", uid });
    }
  });
  return cmds;
}

if (process.argv[1]?.endsWith("battle-fixtures.ts")) main();

function main(): void {
  mkdirSync(`${DIR}/boards`, { recursive: true });
  const sides: Record<string, ReturnType<typeof sideOf>> = {};
  for (const [name, r] of Object.entries(RECIPES)) {
    const commands = commandsFor(r.seed, r.build);
    writeFileSync(`${DIR}/boards/${name}.json`, JSON.stringify({ seed: r.seed, commands }, null, 1) + "\n");
    sides[name] = sideOf(applyAll(createRun(r.seed), commands).state);
  }

  const GOLDEN: [number, string, string][] = [[7, "mixed", "spears"], [8, "shields", "spears"], [9, "healers", "towers"], [10, "mixed", "mixed"], [11, "towers", "bare"]];
  const table = GOLDEN.map(([seed, a, b]) => {
    const r = battle(seed, sides[a]!, sides[b]!);
    return { seed, a, b, winner: r.winner, ticks: r.ticks, hash: r.hash };
  });
  writeFileSync(`${DIR}/battles.json`, JSON.stringify(table, null, 1) + "\n");
  console.log(table);
}
