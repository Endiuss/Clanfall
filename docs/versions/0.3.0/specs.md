# Specs: v0.3.0 Hex island map

- Version: 0.3.0
- Date: 2026-12-04
- Status: draft
- Intent: intent.md (questions-open)

This document says HOW 0.3.0 is built. The intent says WHAT and WHY. Every open question in the intent is
assumed answered with its proposal; each place that would change with a different answer is marked
"(depends on Q<n>)". If the producer answers differently, this spec is revised before code starts.

Assumed answers: Q1 24 holdings and about 110 land hexes; Q2 claims are per holding, paid in wood; Q3 four
biomes (plains, forest, mountain, coast); Q4 point-symmetric mirrored island; Q5 pointy-top hexes, the camera
starts on your capital; Q6 replay compatibility with 0.1.0 and 0.2.0 is dropped; Q7 capitals are plains,
exactly 5 hexes, at maximum distance apart.

Forward compatibility with 0.4.0 (food claims, slots, contested claims, `claimPreview`) and 0.5.0 (fog over
holdings, `visibleState`) is kept by: the claim command already targets `holding: HoldingId`; the error names
are the ones 0.4.0 uses; holdings already store sorted `neighbors`; slots are derived, not stored, so 0.4.0
can add `Holding.slots` without a second migration.

---

## 1. Data model

All in `packages/core/src/types.ts`. Every number in `MatchState` is an integer (AGENTS.md rule 1). Hex
coordinates are axial `(q, r)`; the implicit cube coordinate is `s = -q - r` and is never stored.

### 1.1 Ids and types

```ts
export type PlayerId = string & { readonly __brand: "PlayerId" };
export type HexId = number & { readonly __brand: "HexId" };         // index into state.map.hexes
export type HoldingId = number & { readonly __brand: "HoldingId" }; // index into state.holdings

export const asPlayerId = (s: string): PlayerId => s as PlayerId;
export const asHexId = (n: number): HexId => n as HexId;
export const asHoldingId = (n: number): HoldingId => n as HoldingId;

export type Biome = "plains" | "forest" | "mountain" | "coast"; // unchanged (depends on Q3)
export const BIOMES: readonly Biome[] = ["plains", "forest", "mountain", "coast"];

export type Terrain = "land" | "sea";

/** One hex of the map grid. Never changes after generation. */
export interface Hex {
  readonly id: HexId;
  readonly q: number;
  readonly r: number;
  readonly terrain: Terrain;
  /** Holding this hex belongs to; null exactly when terrain is "sea". */
  readonly holding: HoldingId | null;
}

/** The unit of territory: 3 to 7 connected land hexes with one biome. */
export interface Holding {
  id: HoldingId;
  biome: Biome;
  owner: PlayerId | null;
  /** Member hexes, ascending HexId. */
  hexes: readonly HexId[];
  /** Holdings that share at least one hex edge with this one, ascending HoldingId, no duplicates, never itself. */
  neighbors: readonly HoldingId[];
}

/** The whole hex grid: a hexagon of `radius` around (0,0), land and sea. */
export interface IslandMap {
  radius: number;
  hexes: readonly Hex[];
}

export interface Clan {
  id: PlayerId;
  resources: Resources;
  villagers: number;
  jobs: Record<Job, number>;
  /** The clan's capital holding, fixed at match creation. */
  capital: HoldingId;
}

export interface MatchState {
  seed: number;
  rng: RngState;
  turn: number;
  tick: number;
  map: IslandMap;        // static after createMatch
  holdings: Holding[];   // only `owner` changes during play
  clans: Clan[];
}

export type Command =
  | { type: "assign"; job: Job; count: number }
  | { type: "claim"; holding: HoldingId }; // (depends on Q2)

export type CommandError =
  | "unknown-player"
  | "not-enough-villagers"
  | "invalid-count"
  | "holding-not-found"
  | "holding-owned"
  | "holding-not-adjacent"
  | "not-enough-wood";
```

Removed: `Tile`, `TileId`, `asTileId`, `MatchState.tiles`, errors `tile-not-found`, `tile-owned`,
`tile-not-adjacent`.

| 0.2.0 | 0.3.0 |
| --- | --- |
| `Tile` | `Holding` (owned unit) plus `Hex` (geometry) |
| `TileId` | `HoldingId` for ownership, `HexId` for geometry |
| `tile.neighbors` | `holding.neighbors` |
| `state.tiles` | `state.holdings` and `state.map.hexes` |
| `ownedTiles(state, clan)` | `ownedHoldings(state, clan)` |
| `{ type: "claim", tile }` | `{ type: "claim", holding }` |

### 1.2 Hex ordering and the mirror (depends on Q4)

`state.map.hexes` lists every hex with `hexDistance((0,0),(q,r)) <= radius`, sorted by `r` ascending, then `q`
ascending. With `radius = 7` that is `N = 1 + 3*7*8 = 169` hexes, ids 0 to 168, and the centre `(0,0)` has id
`C = (N - 1) / 2 = 84`.

Because the hexagon is point-symmetric and the order is lexicographic on `(r, q)`, the mirror of hex `i`
(the hex at `(-q, -r)`) is always `mirrorHex(i) = N - 1 - i`. The **canonical half** is `{ i : i < C }`
(rows above the centre plus the left part of the centre row). Tests rely on both facts.

Row index (no Map needed), in `packages/core/src/hex.ts`:

```ts
// R = radius. Row r (from -R to R) holds q from qMin(r) = max(-R, -r - R) to qMax(r) = min(R, -r + R).
// rowStart[r + R] = number of hexes in rows before r. Built once per radius into a module-level
// Map<number, Int32Array> cache (a pure memo, not state).
export function hexIdAt(radius: number, q: number, r: number): HexId | undefined;
```

### 1.3 Integer-only rules

- `q`, `r`, ids, counts, costs, weights and percentages are integers. Percent values are whole numbers out of
  100 and compared as `100 * part >= percent * whole`.
- `hexDistance(a, b) = (|dq| + |dr| + |dq + dr|) / 2`; the sum is always even, implement as `>> 1`.
- Pixel math (floats) exists only in the client (`apps/client/src/hex-layout.ts`), never in core.

---

## 2. Map generation algorithm

New file layout in core: `hex.ts` (pure hex math), `map.ts` (generator), `holdings.ts` (queries). Only
`nextInt` from `rng.ts` produces randomness. No `Math.random`, `Date`, floats in state, or input mutation.
All iteration orders are fixed (ascending id, fixed direction order) so the same seed gives the same island.

### 2.1 Hex math (`hex.ts`)

```ts
/** Axial directions, fixed order: E, NE, NW, W, SW, SE. Border drawing in the client depends on this order. */
export const HEX_DIRECTIONS: readonly (readonly [dq: number, dr: number])[] =
  [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
export function hexDistance(aq: number, ar: number, bq: number, br: number): number;
export function hexIdAt(radius: number, q: number, r: number): HexId | undefined;
/** In-grid neighbours in HEX_DIRECTIONS order (missing ones skipped). */
export function hexNeighbors(map: IslandMap, id: HexId): HexId[];
export function mirrorHex(map: IslandMap, id: HexId): HexId; // N - 1 - id
```

### 2.2 RULES keys (`rules.ts`) with starting values

```ts
export const RULES = {
  startingVillagers: 5,
  startingResources: { food: 30, wood: 20, gold: 0, renown: 0 },
  foodPerFarmer: 2,
  woodPerWoodcutter: 2,
  goldPerMiner: 1,
  foodPerVillager: 1,
  renownPerHolding: 1,            // renamed from renownPerTile (depends on Q2)
  claimWoodPerOwnedHolding: 10,   // renamed from claimWoodPerOwnedTile; 0.4.0 removes it (depends on Q2)
  ticksPerTurn: 12,
  // Map (mapSize is removed)
  mapRadius: 7,                   // grid hexagon; ring 7 is always sea
  mapLandRadius: 6,               // land starts as every hex within 6, minus the centre
  mapErodeMinDistance: 5,         // erosion only removes hexes at distance >= 5
  mapLandHexes: 110,              // must be even (mirror); 126 - 110 = 16 hexes eroded (depends on Q1)
  mapMaxAttempts: 64,
  holdingsPerSide: 12,            // including the capital, so 24 per island (depends on Q1)
  holdingsPerSideTolerance: 1,    // an attempt is accepted with 11 to 13 per side (22 to 26 total)
  holdingMinHexes: 3,
  holdingMaxHexes: 7,
  holdingSizeJitter: 6,           // size-plan swaps per attempt
  capitalHexes: 5,                // (depends on Q7)
  capitalMinHoldingPath: 4,       // fewest holding-graph steps between the capitals
  capitalMinNeighbors: 3,         // a capital touches at least 3 holdings
  coastShareMinPercent: 50,       // a holding is coastal when >= 50% of its hexes touch sea
  coastChancePercent: 60,         // a coastal holding becomes coast with this chance
  biomeWeights: { plains: 40, forest: 35, mountain: 25 }, // inland draw and the 40% non-coast draw
  minBiomePerSide: 1,             // each side has >= 1 non-capital holding of every biome (depends on Q3)
  slotsHexOffset: 2,              // placeholder slots, see 3.4 (same keys 0.4.0 uses)
  slotsMin: 2,
  slotsMax: 5,
} as const;
```

A rules test checks the keys are consistent: `mapLandHexes` is even; `mapLandHexes <= 3*mapLandRadius*(mapLandRadius+1)`;
`mapLandRadius < mapRadius`; per side `mapLandHexes/2 - capitalHexes` lies within
`[(holdingsPerSide-1)*holdingMinHexes, (holdingsPerSide-1)*holdingMaxHexes]`; `holdingMinHexes <= capitalHexes <= holdingMaxHexes`.

### 2.3 Entry point

```ts
export interface GeneratedMap {
  map: IslandMap;
  holdings: Holding[];                          // owner null everywhere
  capitals: readonly [HoldingId, HoldingId];    // [0] for players[0], [1] for players[1]
  rng: RngState;                                // rng after generation, becomes state.rng
  attempts: number;                             // 1..mapMaxAttempts; not stored in state (balance tool reads it)
}
export function generateMap(rng: RngState): GeneratedMap;
```

`generateMap` runs `attempt(rng)` up to `RULES.mapMaxAttempts` times, threading the rng through every
attempt (a failed attempt's consumed rng is the next attempt's input). If every attempt fails it throws
`Error("map generation failed")`; the property tests and the balance sweep (5.3) prove this never happens
for the tested seed ranges.

### 2.4 One attempt (pseudo-code)

```
attempt(rng):
  R = mapRadius; N = hex count; C = (N-1)/2
  hexes = all (q,r) with distance <= R, ordered by (r, q)

  # 1. Island shape (depends on Q1, Q4)
  land = { i : dist(i) <= mapLandRadius and i != C }           # 126 hexes; the centre is a sea crater
  while |land| > mapLandHexes:
    cand = [ i in land : i < C, dist(i) >= mapErodeMinDistance, some neighbour not in land ] ascending
    if cand empty: FAIL
    (k, rng) = nextInt(rng, |cand|)
    for j in 0..|cand|-1:                                      # first removable candidate from k, cyclic
      c = cand[(k + j) mod |cand|]
      if connected(land - {c, N-1-c}) and connected(half(land - {c, N-1-c})): remove c and N-1-c; next while
    FAIL if no candidate was removable
  coastRing = { i in land : some neighbour of i not in land }   # every neighbour outside land is sea

  # 2. Capital (depends on Q7). Grown in the canonical half only.
  H = { i in land : i < C }                                    # 55 hexes
  far = max dist(i) over H; seeds = [ i in H : dist(i) == far ] ascending
  (k, rng) = nextInt(rng, |seeds|); s = seeds[k]
  capital = grow(H, start = s, target = capitalHexes, key = (dist(x, s) asc, id asc))
  FAIL if |capital| != capitalHexes or pocketsLeft(H - capital)

  # 3. Partition the rest of the half into holdings of 3..7 connected hexes
  U = H - capital; n = holdingsPerSide - 1
  plan = n sizes: base = floor(|U| / n), the first (|U| mod n) get base + 1
  repeat holdingSizeJitter times:
    (a, rng) = nextInt(rng, n); (b, rng) = nextInt(rng, n)
    if a != b and plan[a] > holdingMinHexes and plan[b] < holdingMaxHexes: plan[a]--, plan[b]++
  shuffle plan with Fisher-Yates using nextInt
  holdingsHalf = [capital]
  while U not empty:
    minFree = min over x in U of |neighbours(x) in U|
    starts = [ x in U : |neighbours(x) in U| == minFree ] ascending
    (k, rng) = nextInt(rng, |starts|)
    target = plan.shift() ?? min(|U|, holdingMaxHexes)
    h = grow(U, start = starts[k], target,
             key = (neighbours in h desc, neighbours in U asc, id asc))   # compact, edge-hugging growth
    U = U - h
    for each connected component P of U with |P| < holdingMinHexes (ascending min id):
      if P touches h and |h| + |P| <= holdingMaxHexes: h = h + P; U = U - P
      else FAIL
    if |h| < holdingMinHexes:
      t = adjacent holding in holdingsHalf (not the capital) with the smallest size, tie lowest min id
      if t exists and |t| + |h| <= holdingMaxHexes: t = t + h
      else FAIL
    else holdingsHalf.push(h)
  FAIL unless | |holdingsHalf| - holdingsPerSide | <= holdingsPerSideTolerance

  # 4. Biomes, canonical half only (depends on Q3)
  for h in holdingsHalf ordered by min hex id:
    if h is capital: biome = plains                                    (depends on Q7)
    else if 100 * |h ∩ coastRing| >= coastShareMinPercent * |h|:
      (roll, rng) = nextInt(rng, 100)
      biome = roll < coastChancePercent ? coast : weighted(biomeWeights)
    else biome = weighted(biomeWeights)
  weighted(w): (x, rng) = nextInt(rng, sum(w)); walk plains, forest, mountain in that order subtracting weights

  # 5. Mirror (depends on Q4)
  for each half holding h: add mirror holding { hexes = { N-1-i : i in h }, biome = h.biome }

  # 6. Ids and adjacency
  sort all holdings by smallest member HexId; HoldingId = index
  hex.holding = id of its holding for land, null for sea
  holding.hexes ascending; holding.neighbors = sorted unique ids of holdings owning an edge neighbour

  # 7. Capitals
  capA = holding containing s (canonical half, top of the screen); capB = holding containing N-1-s
  capitals = [capB, capA]     # players[0] (the local player in the hot-seat client) starts at the bottom

  # 8. Fairness checks (any failure = FAIL)
  F1 land is one connected component; every hex at distance R is sea
  F2 every holding is connected and has holdingMinHexes..holdingMaxHexes hexes; capitals have capitalHexes
  F3 capB is reachable from capA over the holding graph, in >= capitalMinHoldingPath steps
  F4 each capital has >= capitalMinNeighbors neighbours
  F5 per side, for every biome b: count of non-capital holdings with biome b >= minBiomePerSide
  F6 symmetry: for every holding h, the holding of mirrorHex(h.hexes[0]) has the mirrored hex set and the same biome
  return { map, holdings, capitals, rng, attempts }
```

Helper definitions:
- `grow(pool, start, target, key)`: `h = {start}`; while `|h| < target`, take the frontier (hexes in `pool`
  adjacent to `h`, not in `h`), stop if empty, else add the frontier hex with the smallest `key`. Pure, no rng.
- `pocketsLeft(P)`: true if any connected component of `P` has fewer than `holdingMinHexes` hexes.
- `half(X)`: `{ i in X : i < C }`. Connectivity is edge-adjacency through `HEX_DIRECTIONS`.
- "Maximum distance apart" (Q7) means the capital seed is a land hex of the canonical half with the largest
  distance from the centre, so the seeds are `2 * far` apart (12 when the seed survives erosion on ring 6).

Fairness by construction: the mirror gives both clans the same shape, the same holding sizes and biomes and
the same neighbourhood around their capital. The checks above make the shared island playable (depends on Q4).

### 2.5 `createMatch` (`match.ts`)

```ts
export function createMatch(seed: number, players: readonly PlayerId[]): MatchState {
  if (players.length !== 2) throw new Error("a match has exactly two players");
  const g = generateMap(seed | 0);
  const holdings = g.holdings.map((h) => {
    const i = g.capitals.indexOf(h.id);
    return i >= 0 ? { ...h, owner: players[i]! } : h;
  });
  const clans = players.map((id, i) => ({
    id, resources: { ...RULES.startingResources }, villagers: RULES.startingVillagers,
    jobs: { farmer: RULES.startingVillagers, woodcutter: 0, miner: 0 }, capital: g.capitals[i]!,
  }));
  return { seed: seed | 0, rng: g.rng, turn: 0, tick: 0, map: g.map, holdings, clans };
}
```

No mutation of generator output (today's `capital.owner = id` mutation is removed).

---

## 3. Rules changes

### 3.1 Queries (`holdings.ts`, exported from `index.ts`)

```ts
export function ownedHoldings(state: MatchState, clan: Clan): number;              // count of owner === clan.id
export function isAdjacentToOwned(state: MatchState, player: PlayerId, h: HoldingId): boolean;
export function claimableHoldings(state: MatchState, player: PlayerId): HoldingId[]; // unowned and adjacent, ascending
export function holdingCenterHex(state: MatchState, h: HoldingId): HexId;
//   member hex with the smallest sum of hexDistance to the other members, tie lowest id (labels, markers, camera)
export function slotsFor(hexCount: number): number;
//   clamp(hexCount - RULES.slotsHexOffset, RULES.slotsMin, RULES.slotsMax); display only in 0.3.0
```

`economy.ts` keeps `produce` and `advance`; `ownedTiles` is deleted.

### 3.2 Claim on holdings (`commands.ts`) (depends on Q2)

Validation order, first failure is the error (same order as the 0.4.0 intent):

1. `holding-not-found`: `!Number.isInteger(cmd.holding) || cmd.holding < 0 || cmd.holding >= state.holdings.length`.
2. `holding-owned`: `holding.owner !== null` (any owner, self included).
3. `holding-not-adjacent`: no id in `holding.neighbors` is owned by `player`.
4. `not-enough-wood`: `clan.resources.wood < claimCost(state, clan)`.

On success: `owner = player` on a copied holdings array (only that element replaced), wood reduced by the
cost. `claimCost(state, clan) = claimCostFor(ownedHoldings(state, clan))` and
`claimCostFor(owned) = owned * RULES.claimWoodPerOwnedHolding`. A clan starting with its capital pays 10,
then 20, 30 (same numbers as 0.2.0). `assign` is unchanged.

### 3.3 Economy and turn

- Renown per tick: `ownedHoldings(state, clan) * RULES.renownPerHolding` (a 7-hex holding counts the same as a
  3-hex one).
- `resolveTurn` is unchanged: seeded coin flip, then orders in order, then `ticksPerTurn` ticks. A holding
  claimed by both players in one turn still goes to the coin-flip winner, the other gets `holding-owned`
  (0.4.0 Q3 replaces this with `claim-contested`).

### 3.4 Slots placeholder

The inspect panel shows `slotsFor(holding.hexes.length)` with the label "Building slots (used from 0.8.0)".
Nothing is stored. 0.4.0 replaces it with a stored `Holding.slots` and the capital bonus.

---

## 4. Client

Client lane files: `apps/client/index.html`, `src/main.ts`, `src/hex-layout.ts`, `src/camera.ts`,
`src/board.ts`, `src/input.ts`, `src/inspect.ts`, `src/hud.ts`, `src/debug.ts`, `src/debug-api.ts`. The art
lane owns `src/art/*` (section 7). `src/session.ts` needs no change (it is generic over `Command`).

### 4.1 Hex layout math, pointy-top (`hex-layout.ts`) (depends on Q5)

World units are CSS pixels at zoom 1.

```ts
export const HEX_SIZE = 32;                   // circumradius in world units
export const SQRT3 = Math.sqrt(3);
export const HEX_W = SQRT3 * HEX_SIZE;        // 55.43, horizontal pitch
export const HEX_H = 2 * HEX_SIZE;            // 64
export const ROW_PITCH = 1.5 * HEX_SIZE;      // 48
export function hexToWorld(q: number, r: number): { x: number; y: number } {
  return { x: HEX_W * (q + r / 2), y: ROW_PITCH * r };
}
export function worldToHex(x: number, y: number): { q: number; r: number } {
  const qf = ((SQRT3 / 3) * x - y / 3) / HEX_SIZE;
  const rf = ((2 / 3) * y) / HEX_SIZE;
  return cubeRound(qf, rf);
}
// cubeRound: sf = -qf - rf; round all three; recompute the one with the largest rounding error from the other two.
export function hexCorner(cx: number, cy: number, k: number): { x: number; y: number };
//   angle = (60 * k - 30) degrees, y down: k=0 upper right, 1 lower right, 2 bottom, 3 lower left, 4 upper left, 5 top
export function edgeCorners(direction: number): [number, number]; // [(6 - d) % 6, (7 - d) % 6]
//   E -> (0,1), NE -> (5,0), NW -> (4,5), W -> (3,4), SW -> (2,3), SE -> (1,2)
```

Unit tests (`apps/client/test/hex-layout.test.ts`): `worldToHex(hexToWorld(q, r))` round-trips for every hex
of radius 7; points 0.45 * HEX_SIZE from a centre in 12 directions map back to that hex; `edgeCorners(d)`
corners of hex A equal the opposite corners of its neighbour in direction `d` within 1e-9.

### 4.2 Rendering layers (`board.ts`)

One `world` Container on the stage holds, bottom to top:

| Layer | Content | Built |
| --- | --- | --- |
| `seaLayer` | one Sprite per sea hex, frame `tile.sea.v<n>` | once per match |
| `landLayer` | one Sprite per land hex, frame `tile.<biome>.v<n>`, `n = variantOf(hexId)` | once per match |
| `shoreLayer` | one Graphics: foam lines on every land-sea edge (`tile.shore` style) | once per match |
| `gridLayer` | one Graphics: neutral holding borders on every edge between two different holdings | once per match |
| `ownerLayer` | one Graphics: owner tint fill on owned hexes and owner borders on the outer edges of each owner's territory | on ownership change |
| `selectLayer` | one Graphics: outline of the selected holding | on selection change |
| `markerLayer` | one Sprite per capital (`ui.marker.capital`), tinted with the owner colour, at `holdingCenterHex` | once per match |

- All hex sprites (`seaLayer`, `landLayer`) use frames from one generated atlas texture, so Pixi batches them
  into one draw call. Sprite anchor 0.5, size `HEX_W + 1` by `HEX_H + 1` (half a pixel overlap hides seams).
- `variantOf(hexId) = hash32(hexId) % 3` with a fixed integer hash in `art/procedural.ts` (no `Math.random`, so
  visual baselines are stable).
- Every sprite and Graphics has `eventMode = "none"`. Hit testing is done once per tap by math (4.4), not by
  110 interactive objects.
- `buildBoard(state)` creates all static layers; called on first render, `newMatch`, and `replay`. It
  destroys the previous `world` children (`destroy({ children: true })`, textures kept) so 40 matches do not leak.
- `updateBoard(state, selected)` computes `ownersKey = state.holdings.map(h => h.owner ?? "").join("|")`
  and redraws `ownerLayer` only if the key changed since the last draw; redraws `selectLayer` only if
  `selected` changed. Camera moves never redraw anything (they only set `world.position` and `world.scale`).
- Counters for tests: `staticBuilds` (calls of `buildBoard`), `dynamicRedraws` (owner plus selection redraws).

### 4.3 Holding borders and owner tint

Edges are found by walking each land hex's six neighbours in `HEX_DIRECTIONS` order and drawing the segment
between `edgeCorners(d)`. Each shared edge is drawn once (only when `neighbourId > hexId` or the neighbour is
missing/sea).

| Element | Rule |
| --- | --- |
| Neutral holding border | 2 world px, birch `#d9d2c0`, alpha 0.55, between hexes of different holdings |
| Shore foam | 3 world px, ice `#cfe3ea`, alpha 0.8, on land-sea edges |
| Owner tint | fill each owned hex polygon with the player colour, alpha 0.28 |
| Owner border | 4 world px, player colour, alpha 1, on edges where one side is owned by the player and the other is not |
| Selected holding | 3 world px, ice `#cfe3ea`, alpha 1, on the outer edges of the selected holding, drawn above the owner border |
| Player colours | `players[0]` ember `#e07b39`, `players[1]` glacier `#4aa3d8` (ASSETS.md); replaces `0xc9a24a` / `0xb5483b` |

Line widths are in world units and scale with zoom (at zoom 0.5 a 2 px border is 1 CSS px, still visible).

### 4.4 Camera, pan, zoom and pinch (`camera.ts`, `input.ts`) (depends on Q5)

Camera state: `{ cx, cy, zoom }`, the world point at the screen centre and the scale. Applied as
`world.scale.set(zoom)`, `world.position.set(W / 2 - cx * zoom, H / 2 - cy * zoom)` where `W, H` are
`app.screen` CSS sizes.

| Setting | Value |
| --- | --- |
| `ZOOM_MIN` / `ZOOM_MAX` | 0.5 / 2.0 (ASSETS.md art direction) |
| `ZOOM_DEFAULT` | 1.0 (a hex is 55 CSS px wide, above a 44 px touch target) |
| Default centre | world position of `holdingCenterHex(myCapital)` (depends on Q5) |
| Pan clamp | `cx` within `[minX, maxX]`, `cy` within `[minY, maxY]` of the land hex centres' bounding box, padded by `HEX_SIZE` |
| Wheel factor | `clamp(Math.pow(1.0015, -deltaY), 0.8, 1.25)` per event, `deltaMode` 1 multiplies `deltaY` by 16 |
| Button step | x1.25 (`zoom-in`), /1.25 (`zoom-out`) about the screen centre |
| Drag threshold | 8 CSS px total movement before a press becomes a pan |
| Tap | pointerup, single pointer, moved < 8 CSS px, held < 500 ms |

`camera.ts` is pure (no Pixi, no DOM) and unit-tested (`apps/client/test/camera.test.ts`):

```ts
export class Camera {
  constructor(bounds: Rect, viewport: { w: number; h: number });
  cx: number; cy: number; zoom: number;
  setViewport(w: number, h: number): void;          // keeps cx, cy, re-clamps
  screenToWorld(sx: number, sy: number): { x: number; y: number };
  worldToScreen(wx: number, wy: number): { x: number; y: number };
  panBy(dsx: number, dsy: number): void;            // screen delta, cx -= dsx / zoom, then clamp
  zoomAt(sx: number, sy: number, factor: number): void; // the world point under (sx, sy) stays put unless clamped
  centerOn(wx: number, wy: number): void;
  clamp(): void;
}
```

`zoomAt`: `w = screenToWorld(sx, sy)`; `zoom = clamp(zoom * factor, ZOOM_MIN, ZOOM_MAX)`;
`cx = w.x - (sx - W/2) / zoom`; `cy = w.y - (sy - H/2) / zoom`; `clamp()`.

`input.ts` listens to DOM pointer events on `app.canvas` (`pointerdown`, `pointermove`, `pointerup`,
`pointercancel`, with `setPointerCapture`) and `wheel` (`{ passive: false }`, `preventDefault`).
- One pointer down: track it; past the drag threshold, each move calls `panBy(dx, dy)`.
- Two pointers down: pinch. On the second `pointerdown` store `startDist`, `startZoom`, `startMid`. On move:
  `zoomAt(mid, startZoom * dist / startDist / zoom)` then `panBy(mid - lastMid)`. A pinch never produces a tap.
  When one finger lifts, the remaining finger continues as a pan without a jump (reset its last position).
- Tap: `worldToHex(screenToWorld(x, y))` -> `hexIdAt` -> `hex.holding`. Land: select that holding and open the
  inspect panel. Sea or outside: deselect and close the panel.
- `index.html` keeps `touch-action: none` on body and canvas.
- `resize`: `camera.setViewport`, keep the centre; no board rebuild.

### 4.5 Inspect panel (`inspect.ts`)

DOM panel `<section id="inspect" data-testid="inspect-panel" data-holding="<id>" hidden>`. Desktop
(viewport width >= 700 px): fixed right, 280 px wide, below the HUD bar. Mobile: bottom sheet, full width, max
height 40% of the viewport, above the End turn button. The centre 50% x 40% of the screen is never covered
(the tap-safe rect used by tests, 4.7).

| Test id | Content (from the preview state) |
| --- | --- |
| `inspect-title` | `"<Biome name> holding"`, plus `" (capital)"` when it is any clan's capital |
| `inspect-biome` | `BIOME_INFO[biome].name` |
| `inspect-owner` | owner player id, or `unclaimed` |
| `inspect-hexes` | `holding.hexes.length` |
| `inspect-slots` | `slotsFor(hexes)`; label "Building slots (used from 0.8.0)" |
| `inspect-claim-cost` | `claimCost(preview, me)` (wood) |
| `inspect-claim` | button "Claim"; enabled only when `applyCommand(preview, me, claim)` succeeds |
| `inspect-claim-status` | empty when claimable, else the `CommandError` code (plain words come in 0.4.0) |
| `inspect-close` | button; closes and deselects (Escape does the same) |

Pressing `inspect-claim` calls `session.queue({ type: "claim", holding })`; on error the code is also written
to `hud-message` as today. Tapping a holding no longer claims it directly: tap selects, the button claims.

### 4.6 HUD v2 (`hud.ts`, `index.html`)

```
top bar (data-testid="hud", pointer-events none, wraps to 2 rows below 700 px):
  Turn [hud-turn] | Food [hud-food] | Wood [hud-wood] | Gold [hud-gold] | Renown [hud-renown]
  | Holdings [hud-holdings] | Next claim [hud-claim-cost] wood | Queued [hud-queued]
[hud-message] under the bar (role=status)
left bottom: jobs panel (unchanged test ids: jobs-panel, jobs-idle, job-<job>-inc|dec|count)
right side, vertically centred: [zoom-in] [zoom-out] [camera-home] buttons, 44x44 px
right bottom: [end-turn]
left bottom corner: [version]
inspect panel: see 4.5
```

`hud-holdings` is `ownedHoldings(preview, me)`. `camera-home` recentres on the capital at `ZOOM_DEFAULT`.

### 4.7 Debug API (`debug-api.ts`, `debug.ts`)

```ts
export type DebugCommand = { type: "assign"; job: Job; count: number } | { type: "claim"; holding: number };

export interface DebugStats {
  fps: number;
  frames: number;
  hexViews: number;       // sprites in seaLayer + landLayer, equals state.map.hexes.length (169)
  holdings: number;       // state.holdings.length
  staticBuilds: number;
  dynamicRedraws: number;
  renderer: string;
}

export interface ClanfallDebugApi {
  // unchanged: version, ready, me, state, preview, queued, hash, newMatch, queue, clearQueue, endTurn,
  //            advanceTurns, orderLog, replay
  /** Removed: tileCenter. */
  /** Centre of a holding's centre hex in page CSS px; visible is true when inside the tap-safe rect. Throws `no holding <n>`. */
  holdingCenter(holding: number): { x: number; y: number; visible: boolean };
  /** Centre of a hex in page CSS px. Throws `no hex <n>`. */
  hexCenter(hex: number): { x: number; y: number };
  camera(): { cx: number; cy: number; zoom: number };
  /** Set any of the fields, clamped like user input; returns the applied camera. */
  setCamera(c: { cx?: number; cy?: number; zoom?: number }): { cx: number; cy: number; zoom: number };
  /** Centre the camera on a holding, zoom unchanged. Test setup only, never used to act on the game. */
  focusHolding(holding: number): void;
  selected(): number | null;
  select(holding: number | null): void;
  /** claimableHoldings(preview, me), ascending. */
  claimable(): number[];
  stats(): DebugStats;
}
```

The tap-safe rect is the canvas rect inset by 25% horizontally and 30% vertically.

### 4.8 Performance approach (~169 sprites, 24 holdings)

- Draw once, redraw on change (4.2). Camera movement only changes two transform values.
- One atlas texture for all hex frames, so the hex layers are one batch.
- No per-frame allocation in input handlers; `render()` (HUD and panel text) only runs on state or selection
  change, never on camera move.
- No culling needed at this size; revisit at 40+ holdings.
- Budgets (7, AC 7): desktop >= 55 FPS measured while panning, p95 frame <= 25 ms; throttled phone
  (4x CPU) >= 30 FPS while panning; `dynamicRedraws` unchanged during a pan; heap growth over 40 turns < 1 MB;
  `hexViews` constant across turns.

---

## 5. Server and tools

### 5.1 `apps/server/src/matches.ts`

No logic change: it already stores `Command[]` and calls `createMatch`/`resolveTurn`. Only the doc comment
mentions holdings. `apps/server/src/http.ts` boundary parsing is unchanged (core validates command contents).
`apps/server/test/matches.test.ts` switches to `{ type: "claim", holding: claimableHoldings(state, A)[0]! }`.

### 5.2 `tools/replay.ts` (depends on Q6)

- Before replaying, scan the log: any claim command with a `tile` field and no `holding` field makes the tool
  print `log uses tile claims from before 0.3.0; replays from 0.1.0 and 0.2.0 are not supported` and exit 2.
- Summary line per clan adds `holdings` (owned count): `{ id, food, wood, gold, renown, holdings }`.
- The final line stays `state sha256 <hex>` (e2e parses it).

### 5.3 `tools/balance.ts`

- `expander` claims `claimableHoldings(s, me)[0]` when wood covers `claimCost`.
- New mode `npx tsx tools/balance.ts --maps <count>`: generates maps for seeds `0..count-1` and prints min, max
  and mean of holdings, land hexes, capital holding-path length, the attempts histogram, the share of each
  biome, and any seed that throws. Used before merge with `--maps 100000` (result pasted in the PR).

### 5.4 Fixtures

`tools/fixtures/sample-match.json` is rewritten for 0.3.0 (same seed 42, players `alice` and `bob`, 2 turns, so
`e2e/debug-api.spec.ts` still sees turn 2):

```
turn 0: alice claims claimableHoldings(state0, alice)[0]; bob assigns 2 woodcutters
turn 1: alice assigns 2 woodcutters; bob claims claimableHoldings(state1, bob)[0]
```

The ids are read from the generator once it lands and written as plain numbers. A core test
(`packages/core/test/fixtures.test.ts`) replays the fixture and asserts zero rejections, so a later generator
change that breaks the fixture fails in unit tests, not only in e2e.

---

## 6. Catalog and wiki

### 6.1 Catalog (`packages/core/src/catalog.ts`)

- `RESOURCES.wood.summary`: "Spent to claim holdings. Each claim costs more than the last."
- `RESOURCES.renown.summary`: "The clan's fame. Every owned holding adds renown each tick; the higher renown leads the match."
- `BIOME_INFO` (depends on Q3): plains "Open grassland. Every clan's capital is a plains holding.";
  forest "Birch and pine woods."; mountain "Rocky high ground."; coast "Shoreline facing the cold sea. Only
  holdings on the shore can be coast." Icons stay `tile.<biome>`.
- New:

```ts
export interface TerrainInfo { name: string; icon: string; summary: string }
export const SEA_INFO: TerrainInfo = { name: "Sea", icon: "tile.sea",
  summary: "Cold water around the island and in the crater at its heart. It cannot be claimed." };
export const HOLDING_INFO = { name: "Holding", icon: "ui.border.holding",
  summary: "A group of 3 to 7 connected hexes with one biome. Holdings are claimed and owned whole." } as const;
export const CAPITAL_INFO = { name: "Capital", icon: "ui.marker.capital",
  summary: "Each clan starts owning one plains holding of 5 hexes, at the far end of the island from its rival." } as const;
export function claimCostFor(owned: number): number { return owned * RULES.claimWoodPerOwnedHolding; }
```

Numbers in summaries that come from RULES are built with template strings from RULES, not typed in.

### 6.2 Wiki pages (`tools/wiki-content.ts`, output `docs/wiki/`)

Nav becomes: Home, Resources, Jobs, Map, Holdings, Turns, Rules. All numbers come from RULES or catalog.

| Page | Content |
| --- | --- |
| `index.md` | "Two clans share a hex island of about `2*holdingsPerSide` holdings"; adds the Holdings link and line |
| `map.md` (rewritten) | How the island is made: a hexagon of radius `mapRadius` with a sea border, `mapLandHexes` land hexes, a sea crater at the centre, a coast ring of hexes touching the sea, two mirrored halves so both clans get the same land (depends on Q4), capitals at the far ends (depends on Q7). Sections "Hexes and holdings" (link to holdings), "Biomes" table (Biome, Description, Where it appears: coast "shore holdings only", others "anywhere"), "Starting positions", "Same seed, same island". Claiming moves to holdings.md |
| `holdings.md` (new) | What a holding is (`holdingMinHexes` to `holdingMaxHexes` hexes, one biome, owned whole), adjacency (shares a hex edge), claiming rule and error names in plain words, cost table "Holdings owned / Wood to claim the next" for 1 to 8 from `claimCostFor`, coin flip on same-turn claims, renown per holding, capital rules, building slots table "Hexes / Slots" for 3 to 7 from `slotsFor` with "used from 0.8.0" |
| `resources.md` | renown row: "owned holdings (`renownPerHolding` per holding per tick)" |
| `turns.md` | step 1 "assign jobs, claim holdings"; tick step "every owned holding adds ... renown" |
| `rules.md` | generated table, now with the map keys and `biomeWeights.*` rows |
| `jobs.md` | unchanged |

`tools/test/wiki.test.ts` needs no change (it compares generated pages with disk and checks links).

---

## 7. Placeholder art (procedural, runtime)

Owned by the asset-pipeline lane in `apps/client/src/art/`. Runtime Pixi Graphics rendered once into one
RenderTexture atlas at startup (no files, nothing to pack). Frame names follow ASSETS.md naming, so the
painted atlas in 0.24.0 replaces frames by name.

### 7.1 Contract (`art/frames.ts`, landed first so the client lane can code against it)

```ts
export const TILE_VARIANTS = 3;
export type TileFrame = `tile.${"plains" | "forest" | "mountain" | "coast" | "sea"}.v${1 | 2 | 3}`;
export interface TileArt {
  texture(frame: TileFrame | "ui.marker.capital"): Texture;
}
export function createTileArt(renderer: Renderer): TileArt; // implemented in art/procedural.ts
export function hash32(n: number): number;                 // integer hash, deterministic
```

### 7.2 Generation

- Frame size: pointy-top hex, `HEX_W x HEX_H` world units rendered at resolution 2, so 111 x 128 px per frame;
  atlas 16 frames (5 x 3 tiles + marker) in a 1024 x 256 RenderTexture.
- Each frame: hex polygon filled with the base colour, then 4 to 7 detail marks placed by `hash32(variant * 977 + i)`
  inside a 0.7 * radius circle:
  - plains: short grass strokes, 2 px, detail colour
  - forest: tree triangles (8 px wide) with 2 px peat trunks
  - mountain: two peaks (triangles) with an ice snow cap on the taller one
  - coast: sand with 3 shallow wave arcs in ice at alpha 0.6
  - sea: deep water with 2 faint wave arcs
- Capital marker: a 20 px peat hall shape (rectangle plus roof triangle) with a white roof, tinted per owner by
  `sprite.tint`.

### 7.3 Palette (`art/palette.ts`), from ASSETS.md

| Key | Hex | Source |
| --- | --- | --- |
| `slate` | `#4a5560` | ASSETS base |
| `moss` | `#5d7a4a` | ASSETS base |
| `birch` | `#d9d2c0` | ASSETS base |
| `peat` | `#5a4636` | ASSETS base |
| `ice` | `#cfe3ea` | ASSETS base |
| `ember` (player 1) | `#e07b39` | ASSETS |
| `glacier` (player 2) | `#4aa3d8` | ASSETS |
| `plains` / detail | `#7a9a5c` / `#5d7a4a` | moss lightened 20% / moss |
| `forest` / detail | `#3f5a35` / `#2e4428` | moss darkened 30% / 50% |
| `mountain` / detail | `#4a5560` / `#8a939b` | slate / slate mixed 50% with birch |
| `coast` / detail | `#d9d2c0` / `#b8ad94` | birch / birch darkened 15% |
| `sea` / detail | `#2b3a45` / `#3f5a66` | slate darkened 40% / slate mixed with ice 20% |
| background | `#10141a` | unchanged page background |

`apps/client/src/main.ts` drops its `BIOME_COLOR` and `PLAYER_COLORS` constants and imports the palette.
`docs/ASSETS.md` hex tile row is corrected to the pointy-top frame size (222 x 256 at full resolution)
(depends on Q5).

---

## 8. Migration and compatibility (depends on Q6)

- Every replay hash changes: `MatchState` gains `map` and `holdings`, loses `tiles`, and `Clan` gains `capital`.
- Order logs from 0.1.0 and 0.2.0 are not replayable; `tools/replay.ts` refuses them with exit code 2 (5.2).
  No live matches exist, so there is no data migration and no compatibility shim.
- `tools/fixtures/sample-match.json` is regenerated (5.4). Visual baselines are regenerated (9.4).
- Server in-memory matches are lost on restart anyway; no change.
- `CHANGELOG.md` 0.3.0 entry says "Breaking: replays and order logs from 0.2.0 and earlier no longer replay."

---

## 9. Test plan

### 9.1 Core unit tests (`packages/core/test/`)

| File | Tests |
| --- | --- |
| `hex.test.ts` (new) | `hexIdAt` for all 169 hexes and outside -> undefined; `hexDistance` table; `hexNeighbors` order and edge cases; `mirrorHex(i) = 168 - i` and its `(q, r)` is `(-q, -r)` |
| `map.test.ts` (new) | snapshot of `asciiMap(generateMap(seed))` plus a sha256 of its JSON for seeds 1234, 42, 20261203 (AC 1); capital rules (plains, 5 hexes, seeds at max distance); centre hex is sea; ring 7 all sea; `attempts >= 1`; generator does not touch its input |
| `rules.test.ts` (new) | consistency checks of 2.2 |
| `match.test.ts` | capitals owned by players[0] (bottom) and players[1]; `clan.capital` set; exactly 2 owned holdings; reproducible; still rejects player counts other than 2 |
| `commands.test.ts` | claim success (owner, wood, input not mutated); every error with the order of 3.2 (a holding that is both owned and not adjacent returns `holding-owned`; non-integer, -1 and `holdings.length` return `holding-not-found`); exact-wood claim; cost rises per owned holding |
| `economy.test.ts` | renown equals owned holdings x `renownPerHolding` per tick, not hexes |
| `turn.test.ts` | same-turn claim of one holding goes to exactly one clan, the other gets `holding-owned` |
| `catalog.test.ts` | `claimCostFor(n) = n * 10`; `slotsFor(3..7) = 2,2,3,4,5` |
| `fixtures.test.ts` (new) | sample fixture replays with no rejections |

`asciiMap` lives in `test/helpers.ts`: one line per row `r`, indented by `|r|` spaces, each hex printed as `~~`
for sea or the two-digit holding id, then one line per holding `id biome hexes`.

### 9.2 Property tests (fast-check), `packages/core/test/map.property.test.ts` and `turn.test.ts`

Map properties run `fc.integer()` seeds, `numRuns: 200`; a sweep test runs seeds 0 to 1999 once.

1. Determinism: `generateMap(seed)` deep-equals a second call.
2. Partition: every land hex has a holding, every sea hex has none, each land hex appears in exactly one
   `holding.hexes`, and `hex.holding` agrees with membership.
3. Holding shape: each holding is edge-connected with 3 to 7 hexes; `hexes` ascending.
4. Adjacency: `neighbors` is ascending, unique, excludes itself, symmetric, and equals the set of holdings that
   own an edge-neighbour hex.
5. Land: exactly `mapLandHexes` land hexes, one connected component, centre and ring `mapRadius` are sea.
6. Holding count in `[2*(holdingsPerSide - tolerance), 2*(holdingsPerSide + tolerance)]` (depends on Q1).
7. Symmetry: `terrain(i) = terrain(168 - i)`; the holding of `168 - i` has the mirrored hex set and same biome (depends on Q4).
8. Capitals: plains, 5 hexes, distinct, mirrored, reachable with path >= 4, each with >= 3 neighbours (depends on Q7).
9. Biomes: each side has every biome at least `minBiomePerSide` times outside the capital (depends on Q3).
10. Integers: a walk over `JSON.parse(JSON.stringify(createMatch(seed)))` finds only integer numbers.
11. Coast: every coast holding has at least half its hexes on the coast ring.

Turn properties (`turn.test.ts`, claim arbitrary becomes `holding: fc.integer({ min: -1, max: 30 })`):

12. Resources stay non-negative integers, jobs never exceed villagers (kept).
13. Each clan's owned holdings form one connected group in the holding graph containing `clan.capital`.
14. A holding never changes owner once owned; owned count equals 1 + accepted claims.
15. `resolveTurn` never mutates its input (kept).

Mutation: Stryker keeps `break: 80`; `map.ts`, `hex.ts` and `holdings.ts` must each reach 80 or the lane adds tests.

### 9.3 E2E (Playwright, desktop and mobile projects)

Support changes (QA lane):
- `e2e/support/fixtures.ts`: `HUD_FIELDS` adds `holdings`; `tapTile` is replaced by
  `tapHolding(id)`: reads `holdingCenter`; if not `visible`, calls `focusHolding(id)` and reads again; then
  touch tap or mouse click. New `claimHolding(id)` = `tapHolding(id)` then `press("inspect-claim")`.
  `expectHudMatchesState` counts owned holdings and checks `holdings` and `claim-cost = owned * 10`.
- New `e2e/support/gestures.ts`: `dragBy(page, touch, from, dx, dy, steps)` (mouse down/move/up on desktop, CDP
  `Input.dispatchTouchEvent` on mobile), `wheelAt(page, x, y, deltaY)`, `pinch(page, center, fromGap, toGap, steps)`
  with two CDP touch points.

| Spec | Change |
| --- | --- |
| `smoke.spec.ts` | HUD fields incl. `hud-holdings`; `zoom-in`, `zoom-out`, `camera-home` visible; `stats().hexViews == 169`; starting HUD `{ turn 0, food 30, wood 20, gold 0, renown 0, holdings 1, claim-cost 10, queued 0 }`; same seed draws the same map (compare `state().map` and holding biomes) |
| `input.spec.ts` | tap a claimable holding opens `inspect-panel` with the right `data-holding`, biome, owner `unclaimed`, hexes, slots, claim cost 10, then `inspect-claim` queues it (wood 10, claim-cost 20, holdings 2); tap a non-adjacent holding: `inspect-claim` disabled, status `holding-not-adjacent`; tap the rival capital: status `holding-owned`, title ends with `(capital)`; tap sea closes the panel; `inspect-close` closes; job buttons (unchanged); end turn economy numbers (renown counts holdings); rotate viewport keeps taps landing |
| `camera.spec.ts` (new) | default camera: zoom 1 and centred on my capital centre hex; drag pans (camera cx/cy change by drag / zoom, no selection made); wheel up zooms in about the cursor (the world point under the cursor moves < 2 px); zoom clamps at 0.5 and 2 after many wheel steps and button presses; pan clamps at the island bounds; `camera-home` restores the default; on mobile pinch out zooms in, pinch in zooms out, both clamped; a pinch never opens the inspect panel; `dynamicRedraws` unchanged after pan and zoom (AC 5) |
| `debug-api.spec.ts` | fixture replay (unchanged flow); queue with `claimable()[0]` ok, a far holding `holding-not-adjacent`, rival capital `holding-owned`, 999 `holding-not-found`; `holdingCenter(999)` throws `no holding 999`; `setCamera` clamps |
| `playthrough.spec.ts` | 12 turns on seeds 1234 and 20261203; frontier is `claimable()`; claims through `claimHolding`; invariants use the holding graph from `clan.capital`; at end `owned == claims + 1`, `owned >= 6`; order log replays to the same hash in Node (AC 8) |
| `visual.spec.ts` | new baselines (9.4) |
| `perf.spec.ts` | see 9.5 |

### 9.4 Visual baselines (desktop and mobile, regenerated with `npm run e2e:update-snapshots`, producer reviews the PNGs)

| Name | Setup |
| --- | --- |
| `board-start.png` | seed 1234, default camera on the capital |
| `island-overview.png` | seed 1234, `setCamera({ zoom: 0.5, cx: 0, cy: 0 })`, the whole island visible |
| `inspect-open.png` | seed 1234, tap `claimable()[0]` |
| `board-turn-2.png` | seed 1234, one woodcutter, claim, end turn, claim twice, end turn |
| `claim-refused.png` | seed 1234, tap the rival capital (after `focusHolding`), panel shows `holding-owned` |

Old baselines `board-refused-*` are deleted; `board-start-*` and `board-turn-2-*` are replaced.

### 9.5 Performance (perf project)

| Test | Threshold |
| --- | --- |
| desktop pan: `measureFps(3000)` while dragging in a circle (mouse, 180 steps) | FPS >= 55, p95 frame <= 25 ms, heap after GC < 40 MB |
| throttled phone pan: Pixel 7, 4x CPU, CDP touch drag during `measureFps(4000)` | FPS >= 30 (AC 7) |
| zoom sweep: 20 wheel steps in, 20 out | `dynamicRedraws` delta 0, no long frame over 100 ms on desktop |
| memory: 40 turns | heap growth < 1 MB, DOM nodes and listeners not growing, `hexViews == 169` and `staticBuilds == 1` |
| trace: five turns with a claim through the inspect panel | trace file > 10 KB |

---

## 10. Files touched, by lane

Lanes run in parallel worktrees and never edit the same file. Contract files land first, in this order, as
the first commit of their lane: `packages/core/src/types.ts` and `hex.ts` (core-sim), `apps/client/src/art/frames.ts`
(asset-pipeline), `apps/client/src/debug-api.ts` (client-rendering). Other lanes rebase on them.

Version bump (`tools/new-feature.sh`: `VERSION`, `package.json` files, `CHANGELOG.md`) is done once by
whoever opens the version branch, before the lanes split.

### core-sim
- `packages/core/src/types.ts`, `hex.ts` (new), `map.ts` (rewrite), `holdings.ts` (new), `match.ts`,
  `commands.ts`, `economy.ts`, `turn.ts` (comment only), `rules.ts`, `catalog.ts`, `index.ts`
- `packages/core/test/helpers.ts`, `hex.test.ts` (new), `map.test.ts` (new), `map.property.test.ts` (new),
  `rules.test.ts` (new), `fixtures.test.ts` (new), `match.test.ts`, `commands.test.ts`, `economy.test.ts`,
  `turn.test.ts`, `catalog.test.ts`, `__snapshots__/map.test.ts.snap` (new)
- `apps/server/src/matches.ts` (comment), `apps/server/test/matches.test.ts`
- `tools/replay.ts`, `tools/balance.ts`, `tools/wiki-content.ts`, `tools/fixtures/sample-match.json`
- `docs/wiki/index.md`, `map.md`, `holdings.md` (new), `resources.md`, `turns.md`, `rules.md` (generated by `npm run wiki`)

### client-rendering
- `apps/client/index.html`
- `apps/client/src/main.ts`, `debug.ts`, `debug-api.ts`, `hex-layout.ts` (new), `camera.ts` (new),
  `board.ts` (new), `input.ts` (new), `inspect.ts` (new), `hud.ts` (new)
- `apps/client/test/hex-layout.test.ts` (new), `apps/client/test/camera.test.ts` (new)

### asset-pipeline
- `apps/client/src/art/frames.ts` (new), `art/procedural.ts` (new), `art/palette.ts` (new)
- `docs/ASSETS.md` (pointy-top tile size)

### QA
- `e2e/support/fixtures.ts`, `e2e/support/gestures.ts` (new)
- `e2e/smoke.spec.ts`, `input.spec.ts`, `camera.spec.ts` (new), `debug-api.spec.ts`, `playthrough.spec.ts`,
  `visual.spec.ts`, `perf.spec.ts`
- `e2e/__screenshots__/visual.spec.ts/*` (regenerated after client and art lanes merge)

Not touched: `apps/client/src/session.ts`, `apps/server/src/http.ts`, `playwright.config.ts`, `vitest.config.ts`
(already includes `apps/*/test`), harness files.

---

## 11. Risks

| Risk | Mitigation |
| --- | --- |
| Generator fails every attempt for some seed and `createMatch` throws | 64 attempts, 2,000-seed sweep in unit tests, `balance.ts --maps 100000` before merge; if any seed fails, loosen `holdingsPerSideTolerance` or erosion, never add a fallback that skips checks |
| Mirror seam: holdings never cross the centre line, so a straight seam of borders may show along row 0 | Accept for 0.3.0 (fairness first, depends on Q4); the sea crater at the centre breaks the line; revisit with painted art |
| Holding count is 22 to 26, not exactly 24 | Stated in the wiki as "about"; property test pins the range (depends on Q1) |
| Tap no longer claims directly (select, then Claim button) | Matches the 0.4.0 flow; all e2e use `claimHolding`; noted in CHANGELOG |
| Pinch on CI: Playwright has no multi-touch API | CDP `Input.dispatchTouchEvent` in `gestures.ts`, Chromium only (both projects are Chromium) |
| Visual baselines flaky with SwiftShader anti-aliasing at fractional zoom | Baselines at zoom 1 and 0.5 only; procedural art uses a fixed hash; keep `maxDiffPixelRatio: 0.01` |
| Mutation score drop from the large generator | Property tests 1 to 11 plus snapshot tests; map lane reports per-file score in the PR |
| Every replay hash and fixture breaks | Accepted (depends on Q6); replay tool refuses old logs with a clear message |
| ASSETS.md tile size assumed flat-top (256x222) | Corrected to pointy-top 222x256 in this version (depends on Q5) |
| 0.4.0 adds stored `slots` and changes claim cost | Slots are derived here (`slotsFor`), error names and command shape already match 0.4.0, so 0.4.0 changes values, not shapes |
| Lane collisions on shared contracts | Contract files land first (section 10); only their owning lane edits them |
| State size grows (169 hexes) and slows hashing or server memory | About 10 KB JSON per state; measured in the perf report; hexes could move out of state later only with a replay break |
