import { nextInt, type RngState } from "./rng.js";
import { asTileId, type Biome, type Tile, type TileId } from "./types.js";

const BIOMES: readonly Biome[] = ["plains", "forest", "mountain", "coast"];

/** Square grid, 4-neighbour adjacency. Generated only from the rng, so a seed fixes the map. */
export function generateMap(size: number, rng: RngState): [Tile[], RngState] {
  const tiles: Tile[] = [];
  let r = rng;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const [b, next] = nextInt(r, BIOMES.length);
      r = next;
      const neighbors: TileId[] = [];
      if (x > 0) neighbors.push(asTileId(y * size + x - 1));
      if (x < size - 1) neighbors.push(asTileId(y * size + x + 1));
      if (y > 0) neighbors.push(asTileId((y - 1) * size + x));
      if (y < size - 1) neighbors.push(asTileId((y + 1) * size + x));
      tiles.push({ id: asTileId(y * size + x), biome: BIOMES[b] ?? "plains", owner: null, neighbors });
    }
  }
  return [tiles, r];
}
