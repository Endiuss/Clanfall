// The simple bot: a greedy player of the same rules, used as the opponent until ghosts arrive (0.16.0).
// It only ever issues commands the rules accept: every step is checked with applyShopCommand before it is kept.
import { boardNeighbors } from "../board.js";
import { applyShopCommand, kinPrice, mergeTarget, structureAt, type Command } from "../commands.js";
import { nextInt } from "../rng.js";
import { createRun } from "../run.js";
import { rerollPrice } from "../shop.js";
import { STRUCTURES, priceOf } from "../structures.js";
import type { RunState } from "../types.js";

/** Seed of the bot met in a round of a run: its own run, different every round. */
export function botSeed(runSeed: number, round: number): number {
  const [x] = nextInt((runSeed ^ Math.imul(round + 1, 0x2c1b3c6d)) | 0, 0x7fffffff);
  return x;
}

/** Empty colonized hexes, front first (lowest r), then left to right. */
function freeTiles(state: RunState): number[] {
  return state.board.tiles
    .filter((t) => t.colonized && !t.feature && t.id !== state.board.hearth && !structureAt(state, t.id))
    .sort((a, b) => a.r - b.r || a.q - b.q)
    .map((t) => t.id);
}

/** One shop phase of greedy play: merge, build (fighters to the front, support to the back), staff, grow. */
export function botTurn(start: RunState): { state: RunState; commands: Command[] } {
  let state = start;
  const commands: Command[] = [];
  const tryCmd = (cmd: Command): boolean => {
    const r = applyShopCommand(state, cmd);
    if (!r.ok) return false;
    state = r.value;
    commands.push(cmd);
    return true;
  };
  let rerolled = false;
  for (let guard = 0; guard < 40; guard++) {
    let acted = false;
    // 1. Buy: merges first, then anything with room for it; fighters take the front hexes, support the back ones.
    const slots = state.shop.offers.map((k, slot) => ({ k, slot })).filter((o) => o.k !== null && priceOf(o.k) <= state.silver);
    slots.sort((a, b) => Number(!!mergeTarget(state, b.k!)) - Number(!!mergeTarget(state, a.k!)) || a.slot - b.slot);
    for (const { k, slot } of slots) {
      if (mergeTarget(state, k!)) { acted = tryCmd({ type: "buy", slot }); break; }
      const free = freeTiles(state);
      if (free.length === 0) continue;
      const tile = STRUCTURES[k!].role === "support" ? free[free.length - 1]! : free[0]!;
      acted = tryCmd({ type: "buy", slot, tile });
      break;
    }
    if (acted) continue;
    // 2. Staff camps that have room.
    const camp = state.structures.find((s) => s.kin < STRUCTURES[s.kind].kinCap && STRUCTURES[s.kind].role === "camp");
    if (camp && state.kinFree > 0 && tryCmd({ type: "staff", uid: camp.uid })) continue;
    // 3. No room left: colonize toward the front.
    if (freeTiles(state).length === 0 && state.kinFree > 0) {
      const grow = state.board.tiles
        .filter((t) => !t.colonized && !t.feature && boardNeighbors(state.board, t.id).some((n) => state.board.tiles[n]!.colonized))
        .sort((a, b) => a.r - b.r || a.q - b.q)[0];
      if (grow && tryCmd({ type: "colonize", tile: grow.id })) continue;
    }
    // 4. Buy Kin for a camp with room.
    if (camp && state.kinFree === 0 && state.silver >= kinPrice(state.kinBought) && tryCmd({ type: "buyKin" })) continue;
    // 5. One reroll a round when there is Silver to spend after it.
    if (!rerolled && state.silver >= rerollPrice(state.shop.rerolls) + 3) {
      rerolled = true;
      if (tryCmd({ type: "reroll" })) continue;
    }
    break;
  }
  return { state, commands };
}

/** The bot's own run played for `rounds` shop phases (no battles): the board it brings to round `rounds`. */
export function botRun(seed: number, rounds: number): RunState {
  let state = createRun(seed);
  for (let r = 1; r <= rounds; r++) {
    state = botTurn(state).state;
    if (r < rounds) {
      const next = applyShopCommand(state, { type: "nextRound" });
      if (next.ok) state = next.value;
    }
  }
  return state;
}
