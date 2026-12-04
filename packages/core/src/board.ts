import { hexDistance, hexesInRadius, hexNeighbors, type Hex } from "./hex.js";
import { nextInt, type RngState } from "./rng.js";
import { RULES } from "./rules.js";
import { FEATURES, SPECIAL_TILE_TYPES, type Board, type BoardTile, type Feature, type TileType } from "./types.js";

const ORIGIN: Hex = { q: 0, r: 0 };
// Board generation has its own stream so later systems (shop, battle) never shift the board of a seed.
const BOARD_STREAM = 0x5eed_b0a2;

function rollType(rng: RngState, total: number): [TileType, RngState] {
  const [roll, next] = nextInt(rng, total);
  const w = RULES.board.tileWeights;
  if (roll < w.meadow) return ["meadow", next];
  if (roll < w.meadow + w.loam) return ["loam", next];
  if (roll < w.meadow + w.loam + w.scree) return ["scree", next];
  return ["thicket", next];
}

/**
 * The player's settlement board for a run seed: a radius-4 hex board, tile types by weight, a few Grove and Crag
 * features outside the start area, the Longhearth on the centre hex and every hex within the start radius colonized.
 * The start ring always holds at least one Loam, Scree or Thicket hex.
 */
export function generateBoard(seed: number): Board {
  const { radius, startRadius, featurePercent, tileWeights } = RULES.board;
  const typeTotal = tileWeights.meadow + tileWeights.loam + tileWeights.scree + tileWeights.thicket;
  let rng: RngState = (seed ^ BOARD_STREAM) | 0;
  const tiles: BoardTile[] = hexesInRadius(radius).map((h, id) => {
    const dist = hexDistance(h, ORIGIN);
    let type: TileType = "meadow";
    let feature: Feature | null = null;
    if (dist > startRadius) {
      const [f, r1] = nextInt(rng, 100);
      rng = r1;
      if (f < featurePercent) {
        const [k, r2] = nextInt(rng, FEATURES.length);
        rng = r2;
        feature = FEATURES[k]!;
      }
    }
    if (dist > 0) [type, rng] = rollType(rng, typeTotal);
    return { id, q: h.q, r: h.r, type, feature, colonized: dist <= startRadius };
  });

  const ring = tiles.filter((t) => hexDistance(t, ORIGIN) === 1);
  if (!ring.some((t) => SPECIAL_TILE_TYPES.includes(t.type))) {
    const [pick, r1] = nextInt(rng, ring.length);
    const [kind] = nextInt(r1, SPECIAL_TILE_TYPES.length);
    const target = ring[pick]!;
    tiles[target.id] = { ...target, type: SPECIAL_TILE_TYPES[kind]! };
  }
  const hearth = tiles.findIndex((t) => t.q === 0 && t.r === 0);
  return { radius, tiles, hearth };
}

export function tileAt(board: Board, q: number, r: number): BoardTile | undefined {
  return board.tiles.find((t) => t.q === q && t.r === r);
}

/** Ids of the tiles that touch `id` on the board (fewer than six at the edge). */
export function boardNeighbors(board: Board, id: number): number[] {
  const t = board.tiles[id];
  if (!t) return [];
  return hexNeighbors(t).flatMap((h) => {
    const n = tileAt(board, h.q, h.r);
    return n ? [n.id] : [];
  });
}
