// Contract of `window.__game`, the debug API that e2e tests and agents use to drive and inspect the game.
// Types only: the e2e project imports this file, so it must not pull in Pixi or the DOM.
import type { CommandError, Job, MatchState, Rejection } from "@clanfall/core";
import type { OrderLog } from "./session.ts";

export type { OrderLog };

/** A command as plain JSON (tile ids unbranded), so tests can pass it through `page.evaluate`. */
export type DebugCommand = { type: "assign"; job: Job; count: number } | { type: "claim"; tile: number };

export interface DebugStats {
  /** Pixi ticker FPS, smoothed. */
  fps: number;
  /** Frames rendered since the page loaded. */
  frames: number;
  /** Display objects on the board. */
  boardChildren: number;
  renderer: string;
}

export interface ClanfallDebugApi {
  readonly version: string;
  /** True once the first frame is drawn and the HUD is filled. */
  readonly ready: boolean;
  /** Player id of the local user (first player of the match). */
  me(): string;
  /** Confirmed match state (deep copy). */
  state(): MatchState;
  /** State with this turn's queued orders applied, as the HUD shows it (deep copy). */
  preview(): MatchState;
  queued(): DebugCommand[];
  /** sha256 of `JSON.stringify(state())`, the same hash `tools/replay.ts` prints. */
  hash(): Promise<string>;
  /** Start a fresh match. Players default to ["you", "rival"]; the first is the local user. */
  newMatch(seed: number, players?: [string, string]): void;
  /** Queue an order for the local user, exactly as a tap would. */
  queue(cmd: DebugCommand): { ok: true } | { ok: false; error: CommandError };
  clearQueue(): void;
  /** Resolve the turn with the queued orders; the rival plays `rivalOrders` (default: pass). */
  endTurn(rivalOrders?: DebugCommand[]): { turn: number; rejected: Rejection[] };
  /** End `n` turns, the local user passing unless orders are queued. Returns the new turn number. */
  advanceTurns(n: number): number;
  /** Every turn resolved in this match, in `tools/replay.ts` format. */
  orderLog(): OrderLog;
  /** Start a new match from `log.seed` and resolve every turn in it. Returns the final state hash. */
  replay(log: OrderLog): Promise<string>;
  /** Centre of a tile in page CSS pixels, for real mouse clicks and touch taps on the canvas. */
  tileCenter(tile: number): { x: number; y: number };
  stats(): DebugStats;
}

declare global {
  interface Window {
    __game?: ClanfallDebugApi;
  }
}
