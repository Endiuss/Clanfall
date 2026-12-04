# Intent: v0.3.0 Settlement board

- Version: 0.3.0
- Kind: feature
- Date: 2026-12-04
- Status: agreed
- Approver: the producer (Andrei)
- Test build: http://localhost:4300/v0.3.0/ (live once `tools/test-build.sh` has run)
- Design target: `docs/design/GAMEPLAY.md` (redesign of 2026-12-04, Battlegrounds-style auto-battler)

Status moves draft -> questions-open -> agreed -> shipped. The version folder holds three files: this intent (what
and why), `specs.md` (how) and `plan.md` (the work, derived from the two). Code starts only when the plan is `ready`.
Every change to this file after `agreed` adds a dated line to the decisions log.

## Ticket

The game stops being the square-grid job prototype and becomes the player's own settlement board, the
stage for everything that follows. On a new run the seed generates a pointy-top hex board of radius 4 (61 hexes,
depends on Q1). Every hex has a tile type (Meadow, Loam, Scree, Thicket) and some hexes hold a terrain feature
(Grove or Crag) that can never be built on. The Longhearth placeholder stands on the centre hex; it and its 6
neighbours are colonized (drawn with a bright border), all other hexes are uncolonized (dimmed). The start ring
always contains at least one Loam, Scree or Thicket hex. The edge facing the enemy (the "front") is marked.
The player can pan (drag), zoom (wheel, pinch) and tap a hex to open an inspect panel showing tile type, feature,
colonized state and what stands there. The old jobs, resources, biomes, the turn button and their HUD fields are
removed from core, client and wiki; the HUD keeps the version label and a seed field.

## Why

Every later system (placement, adjacency, battle spawn points) needs the board. Carries over the hex, pan/zoom and inspect work that the old 0.3.0 planned.

## Scope

- `packages/core`: axial hex coordinates, `generateBoard(seed)`, tile and feature types, colonized set, Longhearth hex; prototype `jobs`, `economy`, `turn` modules and their commands removed
- Client: board renderer (Pixi), pan, zoom with clamps, tap-to-inspect panel, front edge marker, HUD v2 (version, seed)
- `window.__game`: `board` (tiles, features, colonized), `inspect(q, r)`, `camera` state
- Catalog: tiles and features with names and text; wiki regenerated

## Out of scope

- Structures, Kin, Silver (0.4.0)
- Battle (0.5.0)
- Art beyond procedural shapes (0.24.0)

## Acceptance criteria

1. Same seed gives the same board on client and in a core test; 1000 seeds all meet the generator properties.
2. Pan, zoom and inspect work with mouse and with touch (Pixel 7 e2e); zoom stays between the clamps.
3. No prototype job, resource or biome remains in code, UI, debug API or wiki.
4. The wiki has board and tile pages generated from the catalog; the drift test passes.

## Tests and gates

- Tests: board generator properties (connected start, one special start hex, feature hexes never colonized, same seed same board), axial math, seed snapshots
- Extra gates: e2e pan/zoom/inspect on mouse and touch; 60 FPS desktop on the board
- Standing gates: `npm run ci:full` (unit, property, mutation, Playwright desktop + mobile + perf), wiki drift test,
  `tools/test-build.sh` link verified by e2e and sent to the producer.

## Wiki impact

- Pages: board.md (new); tiles.md (new); jobs.md, biomes.md, resources.md (removed); rules.md, index.md (updated)

## Assets

Procedural only: one flat-shaded hex per tile type, Grove and Crag glyphs, colonized border, front edge band (`tile.<type>`, `feature.<name>`).

## Questions

Gaps in the logic of this intent. The lead agent asks the producer **in chat** (the project thread), each with
a proposal, and records every answer here with its date; this table is the record. Unanswered rows say `OPEN`;
no specs are agreed and no plan is made while any remain.

| # | Question (with proposal) | Answer (date) |
| --- | --- | --- |
| 1 | Board size: radius 4 (61 hexes, 7 colonized at start) or smaller radius 3 (37 hexes) for phones? Proposal: Radius 4; the camera zooms to fit the colonized area. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |
| 2 | Orientation: pointy-top hexes with the front edge always at the top of the screen on phone and desktop? Proposal: Yes, same orientation everywhere so layouts read the same. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |
| 3 | Retire the prototype economy (jobs, resources, biomes, turn button) completely in this version? Proposal: Yes; nothing of it fits the new loop, and keeping it doubles the wiki and tests. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |
| 4 | Tile mix per board: about 55% Meadow, 15% Loam, 15% Scree, 10% Thicket and 5% features (Grove, Crag)? Proposal: Yes as a starting value; tuned later as a patch. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |

## Decisions log

- 2026-12-04: intent rewritten for the Battlegrounds-style redesign (the territory-war draft of 2026-12-03 is discarded);
  questions asked in chat in one batch.
- 2026-12-04: questions answered (Andrei accepted every proposal with "start implementing"); status agreed.
