export type TileType = "meadow" | "loam" | "scree" | "thicket";
export const TILE_TYPES: readonly TileType[] = ["meadow", "loam", "scree", "thicket"];
/** Tile types that make a start area interesting; every start ring holds at least one. */
export const SPECIAL_TILE_TYPES: readonly TileType[] = ["loam", "scree", "thicket"];

export type Feature = "grove" | "crag";
export const FEATURES: readonly Feature[] = ["grove", "crag"];

export interface BoardTile {
  /** Index in `Board.tiles`; tiles are ordered front row first. */
  readonly id: number;
  readonly q: number;
  readonly r: number;
  readonly type: TileType;
  /** Terrain feature: never built on, counts as Terrain for neighbours. */
  readonly feature: Feature | null;
  readonly colonized: boolean;
}

export interface Board {
  readonly radius: number;
  readonly tiles: readonly BoardTile[];
  /** Tile id of the Longhearth (the centre hex). */
  readonly hearth: number;
}

import type { StructureKind } from "./structures.js";

/** A structure standing on the board. `uid` is unique within the run. */
export interface Structure {
  readonly uid: number;
  readonly kind: StructureKind;
  readonly tile: number;
  /** 1 to 3; copies merge into levels from 0.7.0. */
  readonly level: number;
  /** Kin staffing or working it. */
  readonly kin: number;
  /** Rounds it has stood on the board (growth effects, 0.9.0); absent means 0. */
  readonly age?: number;
}

/** One player's run. Grows with every version; always replayable from `seed` and the command log. */
export interface RunState {
  readonly rulesVersion: number;
  readonly seed: number;
  readonly board: Board;
  readonly round: number;
  readonly silver: number;
  readonly insight: number;
  readonly hearthLevel: number;
  /** Kin not staffing or working anything. */
  readonly kinFree: number;
  /** Kin bought this run (sets the next Kin price). */
  readonly kinBought: number;
  readonly structures: readonly Structure[];
  readonly nextUid: number;
  readonly shop: Shop;
  /** The shop's own random stream, advanced by every draw. */
  readonly shopRng: number;
  /** shop: building and fighting; last-stand: no Hearths left, the next battle decides; won and lost: the run is over. */
  readonly phase: RunPhase;
  readonly trophies: number;
  readonly hearths: number;
  /** The Last Stand gives a Hearth back once per run. */
  readonly lastStandUsed: boolean;
  /** Every battle fought, in order. */
  readonly history: readonly BattleRecord[];
  /** Damage dealt plus healing by each structure over the run, by uid (for the end screen's best structure). */
  readonly points: readonly { readonly uid: number; readonly points: number }[];
}

export type RunPhase = "shop" | "last-stand" | "won" | "lost";

export interface BattleRecord {
  readonly round: number;
  readonly result: "win" | "loss" | "draw";
  readonly lastStand: boolean;
  /** The battle's hash, so a replay can be checked battle by battle. */
  readonly hash: string;
}

/** This round's offers. A bought offer leaves its slot empty (null) until the shop is redrawn. */
export interface Shop {
  readonly offers: readonly (StructureKind | null)[];
  /** Keep these offers through the next round start (once). */
  readonly locked: boolean;
  /** Rerolls bought this round (sets the next reroll price). */
  readonly rerolls: number;
}

export type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };
