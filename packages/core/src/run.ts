import { generateBoard } from "./board.js";
import { RULES } from "./rules.js";
import { restock, shopSeed } from "./shop.js";
import type { RunState } from "./types.js";

/** A new run from a seed. Everything random in a run derives from this seed. Round 1 income is already paid. */
export function createRun(seed: number): RunState {
  const s = seed | 0;
  return restock({
    rulesVersion: RULES.rulesVersion,
    seed: s,
    board: generateBoard(s),
    round: 1,
    silver: RULES.hearth.silver[0],
    insight: RULES.hearth.insight[0],
    hearthLevel: 1,
    kinFree: RULES.economy.startKin,
    kinBought: 0,
    structures: [],
    nextUid: 1,
    shop: { offers: [], locked: false, rerolls: 0 },
    shopRng: shopSeed(s),
    phase: "shop",
    trophies: 0,
    hearths: RULES.run.hearths,
    lastStandUsed: false,
    history: [],
    points: [],
  });
}
