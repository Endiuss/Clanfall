import { applyCommand } from "./commands.js";
import { advance } from "./economy.js";
import { RULES } from "./rules.js";
import { nextInt } from "./rng.js";
import type { CommandError, MatchState, Orders, PlayerId } from "./types.js";

export interface Rejection {
  player: PlayerId;
  index: number;
  error: CommandError;
}

export interface TurnOutcome {
  state: MatchState;
  rejected: Rejection[];
}

/**
 * Resolve one asynchronous turn. Both players submit orders blind; the server
 * resolves them together. Who acts first is a seeded coin flip each turn, so
 * contested claims are fair and replayable. Invalid commands are skipped and
 * reported, never thrown.
 */
export function resolveTurn(state: MatchState, orders: Orders): TurnOutcome {
  const ids = state.clans.map((c) => c.id);
  const [flip, rng] = nextInt(state.rng, ids.length);
  const order = [...ids.slice(flip), ...ids.slice(0, flip)];

  let s: MatchState = { ...state, rng };
  const rejected: Rejection[] = [];
  for (const player of order) {
    (orders.get(player) ?? []).forEach((cmd, index) => {
      const r = applyCommand(s, player, cmd);
      if (r.ok) s = r.value;
      else rejected.push({ player, index, error: r.error });
    });
  }
  s = advance(s, RULES.ticksPerTurn);
  return { state: { ...s, turn: s.turn + 1 }, rejected };
}
