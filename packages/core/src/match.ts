import { generateMap } from "./map.js";
import { RULES } from "./rules.js";
import { asTileId, type Clan, type MatchState, type PlayerId } from "./types.js";

export function createMatch(seed: number, players: readonly PlayerId[]): MatchState {
  if (players.length !== 2) throw new Error("a match has exactly two players");
  const size = RULES.mapSize;
  const [tiles, rng] = generateMap(size, seed | 0);
  // Opposite corners as capitals.
  const capitals = [asTileId(0), asTileId(size * size - 1)];
  const clans: Clan[] = players.map((id, i) => {
    const capital = tiles[capitals[i]!]!;
    capital.owner = id;
    capital.biome = "plains";
    return {
      id,
      resources: { ...RULES.startingResources },
      villagers: RULES.startingVillagers,
      jobs: { farmer: RULES.startingVillagers, woodcutter: 0, miner: 0 },
    };
  });
  return { seed: seed | 0, rng, turn: 0, tick: 0, tiles, clans };
}
