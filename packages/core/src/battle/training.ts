// The training opponent: a fixed sample settlement every player fights until bots (0.8.0) and ghosts (0.16.0).
// Same build as the "mixed" board fixture; a test keeps them equal.
import { applyAll } from "../commands.js";
import { createRun } from "../run.js";
import type { Command } from "../commands.js";
import { sideOf, type BattleSide } from "./battle.js";

export const TRAINING_LOG: { readonly seed: number; readonly commands: readonly Command[] } = {
  seed: 106,
  commands: [
    { type: "buy", slot: 2, tile: 21 },
    { type: "staff", uid: 1 },
    { type: "staff", uid: 1 },
    { type: "reroll" },
    { type: "buy", slot: 2, tile: 22 },
    { type: "buyKin" },
    { type: "staff", uid: 2 },
    { type: "nextRound" },
    { type: "buyKin" },
    { type: "staff", uid: 2 },
    { type: "reroll" },
    { type: "reroll" },
    { type: "nextRound" },
    { type: "reroll" },
    { type: "reroll" },
    { type: "buy", slot: 2, tile: 29 },
    { type: "nextRound" },
    { type: "buyKin" },
    { type: "staff", uid: 3 },
    { type: "buy", slot: 0, tile: 31 },
    { type: "reroll" },
    { type: "reroll" },
    { type: "buy", slot: 1, tile: 38 },
  ],
};

export function trainingSide(): BattleSide {
  return sideOf(applyAll(createRun(TRAINING_LOG.seed), TRAINING_LOG.commands).state);
}

/** The seed of a run's battle in a round: fixed by the run seed and round, so a battle can be replayed. */
export function battleSeed(runSeed: number, round: number): number {
  return (Math.imul(runSeed ^ 0x6a7f3c1d, 31) + Math.imul(round, 0x9e3779b1)) >>> 0;
}
