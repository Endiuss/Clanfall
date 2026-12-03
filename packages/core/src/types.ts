import type { RngState } from "./rng.js";

export type PlayerId = string & { readonly __brand: "PlayerId" };
export type TileId = number & { readonly __brand: "TileId" };

export const asPlayerId = (s: string): PlayerId => s as PlayerId;
export const asTileId = (n: number): TileId => n as TileId;

export type Biome = "plains" | "forest" | "mountain" | "coast";
export type Job = "farmer" | "woodcutter" | "miner";
export const JOBS: readonly Job[] = ["farmer", "woodcutter", "miner"];

export interface Resources {
  food: number;
  wood: number;
  gold: number;
  renown: number;
}

export interface Tile {
  id: TileId;
  biome: Biome;
  owner: PlayerId | null;
  neighbors: readonly TileId[];
}

export interface Clan {
  id: PlayerId;
  resources: Resources;
  villagers: number;
  jobs: Record<Job, number>;
}

export interface MatchState {
  seed: number;
  rng: RngState;
  turn: number;
  tick: number;
  tiles: Tile[];
  clans: Clan[];
}

export type Command =
  | { type: "assign"; job: Job; count: number }
  | { type: "claim"; tile: TileId };

export type Orders = ReadonlyMap<PlayerId, readonly Command[]>;

export type CommandError =
  | "unknown-player"
  | "not-enough-villagers"
  | "invalid-count"
  | "tile-not-found"
  | "tile-owned"
  | "tile-not-adjacent"
  | "not-enough-wood";

export type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };
