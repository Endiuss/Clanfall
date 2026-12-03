import {
  applyCommand, asPlayerId, createMatch, resolveTurn,
  type Command, type CommandError, type MatchState, type PlayerId, type Result, type TurnOutcome,
} from "@clanfall/core";

/** Same shape `tools/replay.ts` reads, so a match played in the browser can be replayed in Node. */
export interface OrderLog {
  seed: number;
  players: [string, string];
  turns: Record<string, Command[]>[];
}

/**
 * One hot-seat match in the browser: the confirmed state, this turn's queued orders and the order log.
 * The first player is the local user; the rival passes unless orders are given (debug API, tests).
 */
export class Session {
  state: MatchState;
  queued: Command[] = [];
  readonly players: readonly [PlayerId, PlayerId];
  readonly log: OrderLog;

  constructor(seed: number, players: readonly [string, string] = ["you", "rival"]) {
    this.players = [asPlayerId(players[0]), asPlayerId(players[1])];
    this.state = createMatch(seed, this.players);
    this.log = { seed: this.state.seed, players: [players[0], players[1]], turns: [] };
  }

  get me(): PlayerId {
    return this.players[0];
  }

  /** Confirmed state with the queued orders applied, as the player sees it before ending the turn. */
  preview(): MatchState {
    return this.queued.reduce((s, c) => {
      const r = applyCommand(s, this.me, c);
      return r.ok ? r.value : s;
    }, this.state);
  }

  /** Queue an order if it is valid on top of the orders already queued. */
  queue(cmd: Command): Result<MatchState, CommandError> {
    const r = applyCommand(this.preview(), this.me, cmd);
    if (!r.ok) return r;
    const last = this.queued.at(-1);
    // Repeated +/- taps on one job collapse into one order. Only the last order is merged, so the
    // orders before it, which were validated in sequence, stay valid.
    if (cmd.type === "assign" && last?.type === "assign" && last.job === cmd.job) this.queued[this.queued.length - 1] = cmd;
    else this.queued.push(cmd);
    return r;
  }

  endTurn(rivalOrders: readonly Command[] = []): TurnOutcome {
    const [me, rival] = this.players;
    const out = resolveTurn(this.state, new Map([[me, this.queued], [rival, rivalOrders]]));
    this.log.turns.push({ [me]: [...this.queued], [rival]: [...rivalOrders] });
    this.state = out.state;
    this.queued = [];
    return out;
  }
}
