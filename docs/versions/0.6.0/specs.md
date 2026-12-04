# Specs: v0.6.0 Battle viewer

- Version: 0.6.0
- Date: 2026-12-04
- Status: agreed
- Intent: intent.md

All three intent questions are answered (proposals accepted, 2026-12-04).

## 1. Data model

- Core: `TRAINING_LOG` (the "mixed" fixture build) and `trainingSide()`; `battleSeed(runSeed, round)` (unsigned
  32-bit, fixed per run and round).
- Client battle state (`BattleModeState` in `debug-api.ts`): phase (`idle`, `preview`, `playing`, `paused`, `done`),
  tick, speed (1, 2, 4), numbers on/off, result `{ winner, ticks, hash }`, living unit sprites.

## 2. Rules and algorithms

- The viewer drives `createBattle(seed, a, b)` from 0.5.0: each display frame runs `ticksFor(acc, ms, 20, speed)` ticks
  (fraction carried, at most 40 per frame so a stalled tab does not freeze), renders positions and the tick's events.
  It never decides anything: the result shown is `sim.result()`.
- State machine `nextPhase(phase, action)` (`battle-phase.ts`): preview -> start -> playing <-> paused; skip or end
  from preview/playing/paused -> done; exit from anywhere -> idle.
- Skip runs the remaining ticks synchronously, so results show on the next frame.
- Best structure: the own source with the highest damage dealt + healing (if above 0).

## 3. Client

- HUD **Fight** button: hides the settlement (board, tray, inspect, sell zone, HUD buttons) and opens the preview of
  both boards (Q3): own board blue at the bottom, opponent red at the top, structures as faded tokens, units as
  side-coloured discs with an initial and a health bar.
- Battle bar: clock, **Fight!** (preview only), Pause/Resume, 1x / 2x / 4x (1x for the first battle of each run, then the
  player's last choice for the rest of that run, kept in localStorage, Q1), Skip, Numbers (floating numbers; default on with a fine pointer, off on touch, remembered, Q2).
- Effects: shot lines for ranged hits and tower bolts, green ring for heals, floating numbers (at most 40 at once),
  dead units fade out.
- Results panel: Victory / Defeat / Draw, battle length, per own structure dealt, taken, healed, kills, best starred;
  **Back to settlement** returns to the board unchanged.
- Debug: `?battle=<n>` opens golden battle n from the core fixtures; API `battleView()`, `previewBattle(seed, a, b)`,
  `stats.battleUnits`.
- Touch: every control acts on release and the following synthetic click is ignored on all controls (a tap on
  Fight! would otherwise also hit the Pause button that replaces it).

## 4. Server, tools and data

None.

## 5. Catalog and wiki

- `battle.md` gains "Watching a battle"; `round.md` points to Fight.

## 6. Assets

Procedural discs, bars and lines; painted units in 0.24.0.

## 7. Test plan

- Unit: transition table and properties of `nextPhase`; `ticksFor` rates, carry and cap; training board equals the
  fixture; battle seed range and uniqueness.
- e2e (desktop + mobile): Fight -> preview -> Fight! -> 4x -> results -> Back; every golden battle rendered ends with
  the core winner, ticks and hash; pause, resume, skip within a frame, best row; speed and numbers remembered.
- Visual: battle preview and results baselines.
- Perf: 44 units at 4x: desktop >= 55 FPS, throttled phone (4x CPU) >= 30 FPS.

## 8. Files touched, by lane

One lane: `apps/client`, `packages/core/src/battle/training.ts`, `e2e`, `docs/wiki`.

## 9. Risks

- Units overlap when they share a target; acceptable until art and separation (0.24.0).
