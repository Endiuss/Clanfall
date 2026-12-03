import { createMatch, resolveTurn, type Command, type MatchState, type PlayerId, type Rejection } from "@clanfall/core";

export interface MatchRecord {
  id: string;
  players: readonly [PlayerId, PlayerId];
  state: MatchState;
  pending: Map<PlayerId, readonly Command[]>;
  history: { turn: number; orders: [PlayerId, readonly Command[]][]; rejected: Rejection[] }[];
}

export type SubmitResult =
  | { status: "waiting" }
  | { status: "resolved"; turn: number; rejected: Rejection[] }
  | { status: "error"; error: "no-match" | "not-in-match" | "already-submitted" };

/**
 * Async PVP turn broker. Each player submits orders for the current turn whenever
 * they like; the turn resolves once both are in. Storage is in-memory for 0.0.0;
 * the persistence agent replaces it behind this interface (see docs/PLAN.md).
 * The server stores the order log so any match can be replayed from its seed.
 */
export class MatchService {
  private readonly matches = new Map<string, MatchRecord>();
  private nextId = 1;

  constructor(private readonly seedSource: () => number) {}

  create(players: readonly [PlayerId, PlayerId]): MatchRecord {
    const id = `m${this.nextId++}`;
    const record: MatchRecord = { id, players, state: createMatch(this.seedSource(), players), pending: new Map(), history: [] };
    this.matches.set(id, record);
    return record;
  }

  get(id: string): MatchRecord | undefined {
    return this.matches.get(id);
  }

  submit(id: string, player: PlayerId, commands: readonly Command[]): SubmitResult {
    const m = this.matches.get(id);
    if (!m) return { status: "error", error: "no-match" };
    if (!m.players.includes(player)) return { status: "error", error: "not-in-match" };
    if (m.pending.has(player)) return { status: "error", error: "already-submitted" };
    m.pending.set(player, commands);
    if (m.pending.size < m.players.length) return { status: "waiting" };

    const { state, rejected } = resolveTurn(m.state, m.pending);
    m.history.push({ turn: m.state.turn, orders: [...m.pending], rejected });
    m.state = state;
    m.pending = new Map();
    return { status: "resolved", turn: state.turn, rejected };
  }
}
