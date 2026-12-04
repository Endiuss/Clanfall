// Contract of `window.__game`, the debug API that e2e tests and agents use to drive and inspect the game.
// Types only: the e2e project imports this file, so it must not pull in Pixi or the DOM.
import type { BattleSide, Command, CommandError, RunState, StructureKind } from "@clanfall/core";
import type { RunLog } from "./session.ts";

export type { RunLog };

/** What the inspect panel shows for one hex. Plain data, also returned by the debug API. */
export interface InspectInfo {
  id: number;
  /** Uid of the structure on this hex, or null. */
  uid: number | null;
  title: string;
  type: string;
  feature: string;
  colonized: string;
  structure: string;
  /** "kin / cap" for a structure that holds Kin, else "none". */
  kin: string;
  coords: string;
  text: string;
  /** What the structure here gives its neighbours and the treasury, with the settlement as it stands (0.9.0). */
  gives: string[];
  /** What its units get, and from whom. */
  gets: string[];
  /** Buttons the panel offers for this hex. */
  actions: ("colonize" | "staff" | "unstaff" | "sell")[];
}

export type BattlePhase = "idle" | "preview" | "playing" | "paused" | "done";

/** The battle screen as the debug API reports it. */
export interface BattleModeState {
  phase: BattlePhase;
  tick: number;
  speed: 1 | 2 | 4;
  numbers: boolean;
  /** Set once the simulation has ended. */
  result: { winner: "a" | "b" | "draw"; ticks: number; hash: string } | null;
  /** Living unit sprites. */
  units: number;
  /** The battlefield's on-screen box: every row must stay inside the canvas (no pan in battle). */
  field: { left: number; top: number; right: number; bottom: number };
  /** Battle effects drawn now and kept in their pools for reuse. */
  fx: { live: number; pooled: number };
}

export interface DebugStats {
  /** Pixi ticker FPS, smoothed. */
  fps: number;
  /** Frames rendered since the page loaded. */
  frames: number;
  /** Hex views on the board. */
  boardChildren: number;
  /** Structure tokens on the board. */
  structureTokens: number;
  /** Living unit sprites on the battlefield. */
  battleUnits: number;
  renderer: string;
}

export interface DebugCamera {
  /** Screen position (CSS px, canvas-relative) of the world origin, the Longhearth's centre. */
  x: number;
  y: number;
  zoom: number;
}

export interface ClanfallDebugApi {
  readonly version: string;
  /** True once the first frame is drawn and the HUD is filled. */
  readonly ready: boolean;
  /** Current run state (deep copy). */
  state(): RunState;
  /** sha256 of `JSON.stringify(state())`, the same hash `tools/replay.ts` prints. */
  hash(): Promise<string>;
  /** The command log of this run, in `tools/replay.ts` format. */
  log(): RunLog;
  /** Apply one command as the UI would (refusals show in the HUD). */
  command(cmd: Command): { ok: true } | { ok: false; error: CommandError };
  /** Simulate a battle in the browser (headless until the viewer in 0.6.0). Same result as `tools/battle.ts`. */
  battle(seed: number, a: BattleSide | RunLog, b: BattleSide | RunLog): { winner: "a" | "b" | "draw"; ticks: number; hash: string };
  /** The battle screen: phase, tick, speed, numbers on or off, and the result once it has ended. */
  battleView(): BattleModeState;
  /** Open the battle screen (preview) for any two sides, e.g. a big army for perf tests. */
  previewBattle(seed: number, a: BattleSide | RunLog, b: BattleSide | RunLog): void;
  /** The first run seed at or after `from` whose opening shop offers every kind listed (repeats count). Tests use it to pick a fair seed instead of rigging the shop. */
  seedOffering(kinds: StructureKind[], from?: number): number;
  /** Play this round's shop phase with the simple bot's policy, through `command` (tests reach late rounds fast). Returns the commands applied. */
  autoShop(): Command[];
  /** The battle the Fight button opens now: seed, both sides and the core's result. */
  pendingFight(): { seed: number; winner: "a" | "b" | "draw"; hash: string };
  /** Start a fresh run from a seed. */
  newRun(seed: number): void;
  /** Start a new run from `log.seed` and apply every command in it. Returns the final state hash. */
  replay(log: RunLog): Promise<string>;
  /** Centre of a hex in page CSS pixels, for real mouse clicks and touch taps on the canvas. */
  hexCenter(id: number): { x: number; y: number };
  /** Select a hex (opens the inspect panel) or clear the selection with null. */
  select(id: number | null): void;
  selected(): number | null;
  /** What the inspect panel shows, or null when it is closed. */
  inspect(): InspectInfo | null;
  camera(): DebugCamera;
  setCamera(c: Partial<DebugCamera>): void;
  /** Reset the camera to fit the settlement. */
  fit(): void;
  stats(): DebugStats;
  /** The drag preview on screen now: the hex under the pointer and one line per affected hex, or null (0.9.0). */
  preview(): DragPreview | null;
  /** Side a's units and towers as the Fight button's battle deploys them, with each one's base before effects. */
  fightUnits(): FightUnit[];
}

/** One hex's line in a drag preview: the numbers and the label drawn on it. */
export interface DragPreviewLine {
  tile: number;
  uid: number;
  placed: boolean;
  bonus: Record<"hp" | "damage" | "armor" | "crit" | "regen" | "mending", number>;
  silver: number;
  insight: number;
  text: string;
}

export interface DragPreview {
  tile: number;
  lines: DragPreviewLine[];
}

/** A deployed unit (or a tower, kind "tower") with its stats and its base stats before effects. */
export interface FightUnit {
  source: number | "hearth";
  kind: string;
  level: number;
  hp: number;
  damage: number;
  armor: number;
  heal: number;
  crit: number;
  regen: number;
  base: { hp: number; damage: number; armor: number; heal: number };
}

declare global {
  interface Window {
    __game?: ClanfallDebugApi;
  }
}
