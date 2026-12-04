# Specs: v0.0.0 Initial setup

- Version: 0.0.0
- Date: 2026-12-04
- Status: shipped
- Intent: intent.md

Built in one step by the setup agent before the intent rule existed.

## 1. Data model
`MatchState { seed, rng, turn, tick, tiles[36], clans[2] }`; `Tile { id, biome, owner, neighbors }`; `Clan { id, resources {food, wood, gold, renown}, villagers, jobs {farmer, woodcutter, miner} }`. Integers only.

## 2. Rules and algorithms
mulberry32 RNG (`rng.ts`); 6x6 square map, 4-neighbour adjacency, random biome per tile; capitals at opposite corners, forced to plains. Commands `assign` and `claim`; claim needs an owned neighbour and `owned * claimWoodPerOwnedTile` wood. Turn: seeded coin flip picks who acts first, commands applied in order (invalid ones rejected), then `ticksPerTurn` economy ticks (food upkeep, starvation stops woodcutters and miners, renown per owned tile). Numbers in `rules.ts`.

## 3. Client
PixiJS v8 board of 36 squares, HUD, tap to claim, end turn.

## 4. Server, tools and data
In-memory turn broker; `tools/replay.ts` (seed + order log -> hash), `tools/balance.ts` (bot sweeps).

## 7. Test plan
Vitest unit + fast-check properties (replay equality, non-negative integer resources, jobs <= villagers, connected territory); Stryker 94.8%.
