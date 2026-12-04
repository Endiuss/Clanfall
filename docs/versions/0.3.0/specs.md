# Specs: v0.3.0 Settlement board

- Version: 0.3.0
- Date: 2026-12-04
- Status: agreed
- Intent: intent.md

## 1. Data model

- `packages/core/src/hex.ts`: axial `Hex { q, r }`, pointy-top, front = negative r. `HEX_DIRECTIONS`, `hexDistance`,
  `hexNeighbors`, `hexesInRadius(radius)` (rows by r ascending, then q ascending), `hexCount(radius) = 1 + 3r(r+1)`.
- `types.ts`: `TileType = meadow | loam | scree | thicket`, `Feature = grove | crag`,
  `BoardTile { id, q, r, type, feature, colonized }`, `Board { radius, tiles, hearth }`, `RunState { rulesVersion, seed, board }`.
- Tile `id` = index in `Board.tiles` = position in `hexesInRadius(radius)`.

## 2. Rules and algorithms

- `RULES.board = { radius: 4, startRadius: 1, tileWeights: { meadow 55, loam 15, scree 15, thicket 10 }, featurePercent: 5 }`,
  `RULES.rulesVersion = 3`.
- `generateBoard(seed)`: own rng stream `seed ^ 0x5eedb0a2`. For each hex in order: outside the start radius roll
  `nextInt(100) < featurePercent` for a feature, then pick Grove or Crag with `nextInt(2)`; every hex except the centre
  rolls its type with `nextInt(95)` against the cumulative weights. Colonized = distance <= startRadius. If no ring hex
  is Loam, Scree or Thicket, one ring hex (`nextInt(6)`) becomes one of them (`nextInt(3)`). The centre is Meadow.
- `createRun(seed)` = `{ rulesVersion, seed: seed | 0, board: generateBoard(seed) }`.
- Removed: `map.ts`, `match.ts`, `turn.ts`, `commands.ts`, `economy.ts`, jobs, resources, biomes; server match broker.

## 3. Client

- `board-view.ts`: hex size 40 world units; one `Graphics` per hex (61) created once and redrawn in place; tile colour
  per type, glyphs for Loam (furrows), Scree (stones), Thicket (bushes), Grove (trees), Crag (rock); uncolonized at
  40% alpha; colonized hexes get a birch border; the Longhearth is a hall glyph; selection = gold outline; FRONT band
  above row r = -4.
- `camera.ts`: world container position and scale; zoom clamped to [0.4, 3]; pan keeps the world origin on screen;
  drag pans after 6 px of movement; wheel zooms by 1.0015^-deltaY at the cursor; two-finger pinch zooms at the midpoint;
  a press that moves <= 6 px is a tap.
- Initial fit: colonized area plus 2 rings, at most zoom 1.4, below a 44 px HUD. Refit on resize.
- Inspect panel (`inspect-panel`, `inspect-title|type|feature|colonized|structure|coords|text`, `inspect-close`);
  tapping the selected hex again closes it. HUD: `hud-seed`, `version`.
- Debug API: `state, hash, log, newRun, replay, hexCenter, select, selected, inspect, camera, setCamera, fit, stats`.

## 4. Server, tools and data

- Server keeps `GET /health` (now with `rulesVersion`) and `POST /analytics`; the match broker is removed.
- `tools/replay.ts` reads `{ seed, commands }`; fixture `tools/fixtures/sample-run.json`. `tools/balance.ts` removed
  (the balance lab returns in 0.20.0).

## 5. Catalog and wiki

- `TILE_INFO` (name, icon, summary, weight from RULES), `FEATURE_INFO`, `LONGHEARTH_INFO`.
- Wiki: `index.md`, `board.md`, `tiles.md`, `rules.md`; `jobs.md`, `map.md`, `resources.md`, `turns.md` removed.

## 6. Assets

Procedural only, drawn in code (`tile.<type>`, `feature.<name>`, `structure.longhearth` icon keys reserved).

## 7. Test plan

- Unit/property: hex math (count, order, metric), board (pure, 1000-seed colonization and special-ring properties,
  weights within 1% over 2000 boards, golden board for seed 1234, neighbours), run, catalog, server http.
- e2e: smoke (boot, version, 61 hexes), input (inspect open/close, any hex, drag pan, wheel/pinch zoom with clamps,
  taps after zoom, rotation refit), debug API (replay vs Node), playthrough (tour of two seeds, replay hash), visual
  (start, inspect, zoomed out), perf (desktop FPS, throttled phone FPS while panning, memory over 300 ops, trace).
- Mutation: core >= 90%.

## 8. Files touched, by lane

One lane (the board touches core, client, wiki and e2e together).

## 9. Risks

Board generation feeds every later version: changing the stream or order changes every seed's board. Golden snapshot guards it.
