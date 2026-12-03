# Intent: v0.3.0 Hex island map

- Version: 0.3.0
- Kind: feature
- Date: 2026-12-03
- Status: questions-open
- Approver: the producer (Andrei)
- Test build: http://localhost:4300/v0.3.0/ (live once `tools/test-build.sh` has run)

Status moves draft -> questions-open -> agreed -> shipped. With `specs.md` (how) and `plan.md` (the work, derived
from the two). Code starts only when the plan is `ready`.
Every change to this file after `agreed` adds a dated line to the decisions log.

## Ticket

Replace the 6x6 square grid with a hex island split into **holdings**, the unit of territory from
`docs/design/GAMEPLAY.md`. After this version a player opens a match and sees an island of hexes surrounded
by sea, grouped into outlined holdings (each with one biome), two capitals at opposite ends, and can pan
(drag), zoom (mouse wheel, pinch) and tap/click a holding to inspect it.

How it works:
- The map generator (`packages/core/src/map.ts`) builds the island only from the seeded RNG: an axial hex
  grid, a coast ring, holdings of 3 to 7 connected hexes, one biome per holding, and two capital holdings.
- Holdings, not single hexes, are owned and claimed. Adjacency is between holdings that share a hex edge.
- The client renders the island with procedural placeholder art in the final palette (`docs/ASSETS.md`),
  draws holding borders and owner tint, and shows an inspect panel: biome, owner, hex count, building
  slots (shown, not usable until 0.8.0) and the claim cost.
- Claiming keeps today's rule and resource (wood, rising per owned holding) until 0.4.0 changes it.
- Biome production effects, fog and food claim costs are later versions; this version is map and camera.

## Why

Holdings with slots are the base of every later system (claims, buildings, fog, armies). A readable,
pannable island on mobile is the first step toward the Northgard-like look.

## Scope

- Core: hex map types (`Hex`, `Holding`), seeded generator, holding adjacency, capitals, `claim` on holdings,
  state migration of every system that used `tiles` (economy renown per holding, commands, turn, replay tool, balance tool).
- Client: hex rendering, holding borders, owner tint, pan/zoom with mouse, wheel and pinch, inspect panel,
  HUD layout v2, debug API (`window.__game`) updated for holdings.
- Catalog and wiki: biome list, holdings page, map page rewritten.
- Placeholder art: procedural hex tiles per biome (`tools/assets/procedural.ts` or runtime Graphics).

## Out of scope

- Biome effects on production (0.6.0+), building slots in use (0.8.0), food claim cost (0.4.0), fog (0.5.0),
  painted art (0.24.0), more than two players.

## Acceptance criteria

1. The same seed always produces the same island (snapshot test on 3 seeds).
2. Every land hex belongs to exactly one holding; every holding is connected and has 3 to 7 hexes.
3. Both capitals are reachable from each other over land holdings, and the map passes the fairness rule in Q4.
4. Claiming a holding works as claiming a tile did (adjacent, unowned, wood cost per owned holding).
5. Pan, wheel zoom and pinch zoom work on desktop and on the mobile e2e profile; zoom is clamped.
6. Tapping a holding opens the inspect panel with biome, owner, hexes, slots and claim cost.
7. 60 FPS on desktop and >= 30 FPS on the throttled mobile profile while panning the full island.
8. The full-match e2e playthrough is updated to holdings and its order log replays to the same hash.

## Tests and gates

- Tests: map property tests (connected holdings, partition of land, reachability, fairness, determinism),
  claim behaviour on holdings, renown per owned holding, e2e pan/zoom/inspect on mouse and touch, new visual baselines.
- Extra gates: blast-radius review of the core map change (every consumer of `tiles`), perf e2e at the map size from Q1.

## Wiki impact

- Pages: `map.md` rewritten for hexes and holdings, new `holdings.md`, biomes table updated, `turns.md` (claims on holdings), `rules.md` (new map rules).

## Assets

Procedural hex tiles for each biome in the final palette, sea, coast edge, holding border, capital marker.

## Questions

Gaps in the logic of this intent. The lead agent asks the producer **in chat** (the project thread), each with
a proposal, and records every answer here with its date; this table is the record. Unanswered rows say `OPEN`;
no specs are agreed and no plan is made while any remain.

| # | Question (with proposal) | Answer (date) |
| --- | --- | --- |
| 1 | Island size: about how many holdings per match? Proposal: 24 holdings (~110 land hexes), readable on a phone at default zoom. | OPEN |
| 2 | Claims in 0.3.0: claim whole holdings now (with today's wood cost), or keep per-hex claims until 0.4.0? Proposal: whole holdings now. | OPEN |
| 3 | Biomes: add marsh and tundra now (6 biomes, no effects yet), or keep the 4 current biomes until biomes get effects? Proposal: keep 4 now. | OPEN |
| 4 | Fairness: mirror the island (point-symmetric, both clans get identical surroundings) or fully random with a fairness check? Proposal: mirrored. | OPEN |
| 5 | Hex orientation and default camera: pointy-top or flat-top hexes; start zoomed on your capital or showing the whole island? Proposal: pointy-top, start on your capital. | OPEN |
| 6 | Breaking old matches: the new map changes every replay hash. OK to drop replay compatibility with 0.1.0 and 0.2.0 (no live matches exist)? Proposal: yes. | OPEN |
| 7 | Capital holdings: always plains and always 5 hexes, at maximum distance apart? Proposal: yes. | OPEN |
| 8 | Tapping the map: today a tap on a tile claims it. With holdings and an inspect panel, should a tap select the holding and claiming become a Claim button in the panel? Proposal: yes (tap selects, button claims), as 0.4.0 also assumes. | OPEN |
| 9 | Exact holding count: the mirrored generator lands on 22 to 26 holdings per island depending on the seed, not always exactly 24. Proposal: accept 22 to 26. | OPEN |

## Decisions log

- 2026-12-03: intent created from the 0.3.0 roadmap row; questions 1 to 7 sent to the producer.
- 2026-12-04: questions 8 and 9 added from the specs draft and asked in chat.
- 2026-12-04: ON HOLD. The producer says the game concept is Northgard Battlegrounds (https://northgardbattlegrounds.wiki.fextralife.com/How_a_Match_Works), not this territory design; questions withdrawn until the roadmap is redesigned from that knowledge base.
