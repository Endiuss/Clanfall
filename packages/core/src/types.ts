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

/** One player's run. Grows with every version; always replayable from `seed` and the command log. */
export interface RunState {
  readonly rulesVersion: number;
  readonly seed: number;
  readonly board: Board;
}

export type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };
