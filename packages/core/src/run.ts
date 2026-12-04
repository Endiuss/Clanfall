import { generateBoard } from "./board.js";
import { RULES } from "./rules.js";
import type { RunState } from "./types.js";

/** A new run from a seed. Everything random in a run derives from this seed. */
export function createRun(seed: number): RunState {
  const s = seed | 0;
  return { rulesVersion: RULES.rulesVersion, seed: s, board: generateBoard(s) };
}
