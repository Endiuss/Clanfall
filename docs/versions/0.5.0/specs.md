# Specs: v0.5.0 Battle simulator v1

- Version: 0.5.0
- Date: 2026-12-04
- Status: agreed
- Intent: intent.md

All five intent questions are answered (proposals accepted, 2026-12-04). Every number is in `RULES.battle`.

## 1. Data model

- `BattleSide { board, structures }`; `sideOf(runState)` takes it from a run.
- `Unit { id, side, local, kind, source, level, maxHp, hp, x, y, cooldown }`; `source` is a structure uid or `"hearth"`.
  `local` is the unit's order within its own side and breaks every tie, so both sides are treated alike.
- `BattleResult { seed, winner: "a" | "b" | "draw", ticks, survivors, units, stats, events, hash }`. Events: `hit`,
  `bolt`, `heal`, `frost`, `death`, each with its tick. `stats` per source: damage dealt and taken, healing, kills.
- Unit catalog `battle/units.ts`: Spearman, Slinger, Shieldbearer, Herbwife, Hearthwarden (names, sender, summary);
  numbers in `RULES.battle.units` (Health, Damage, Armor, range, speed, attack interval, heal).
- Tower numbers in `RULES.battle.towers["watch-fire"]`.

## 2. Rules and algorithms

- Field: 1 hex = 100 battle units (finer than the 10 in GAMEPLAY.md, so a step per tick is a whole number). Side a's
  hex (q, r) sits at x = 50(2q + r), y = (radius + gap) * 87 + 87r; side b is the point mirror (-x, -y). Fronts face
  each other with a gap of 2 hexes (Q1 clock: 20 ticks/s, cap 1200 ticks).
- Deploy: the Hearthwarden at the Longhearth (Q4), then each camp in uid order sends one unit per Kin, spread
  sideways by 30 units; level 2 / 3 multiplies Health and Damage. Watch Fires become towers at their hex.
- Tick: decide every action from the tick's start state, then apply all at once (moves, then damage and healing
  summed per unit). Units: cooldown counts down; nearest enemy by squared distance (ties: lower local index); attack
  when within range and ready, else step toward it (integer step, truncated toward zero, aimed 2 units inside range so the exact `dist2 <= range^2` test always passes on arrival). Herbwives: mend the
  most hurt ally in range (largest missing Health, then nearer, then lower local) when ready; else walk toward the most
  hurt ally anywhere, or toward the enemy when nobody is hurt. Towers: shoot the nearest enemy in range when ready.
- Armor: `max(1, damage x level - armor)` (Q2). Towers the same with their damage.
- Rising Frost (Q5): from tick 800 (40 s), every 20 ticks, each unit takes `max(1, floor(maxHp * pct / 100))`
  with pct = 2 + 2 x seconds since 40; ignores Armor; nobody is credited.
- Kills go to the last non-frost hit in decision order (units by id, then towers).
- End: when a side has no living unit or at tick 1200. Winner the side with units; both or neither: draw (Q3).
- `createBattle(seed, a, b)` returns a stepper (`units`, `towers`, `tick`, `done`, `step()`, `result()`); `battle` runs it
  to the end. The result lists every unit's final Health and position, so the hash covers movement too.
- Hash: 64-bit FNV-1a (two lanes) of the JSON result body, synchronous and identical in Node and the browser.

## 3. Client

- No battle screen yet (0.6.0). The debug API gains `battle(seed, a, b)` returning `{ winner, ticks, hash }`, so e2e
  proves the browser computes the same battle as Node.

## 4. Server, tools and data

- `tools/battle.ts` (`npm run battle -- --seed 7 a.json b.json [--events]`): sides are run logs or `{ board, structures }`.
- `tools/battle-fixtures.ts` writes `packages/core/test/fixtures/boards/*.json` (six settlements) and
  `packages/core/test/fixtures/battles.json` (five golden battles).

## 5. Catalog and wiki

- New pages `battle.md`, `units.md`, `rising-frost.md`; nav and index link them; rules page lists `battle.*`.

## 6. Assets

None.

## 7. Test plan

- Unit: isqrt; mirror placement; bare vs bare draw; army beats bare with credited stats; Armor floor 1 on every hit;
  Herbwives only heal and never overheal; tower cadence; frost start, cadence and first bite; level scaling; empty camps.
- Property: determinism (1000 runs, same hash); fairness (swap sides mirrors winner, ticks, survivors); termination,
  Health bounds, dead units never act; the event log replays to every unit's final Health.
- Golden: five fixtures with winner, ticks and hash.
- e2e: the browser's `battle` hash equals `tools/battle.ts` for every golden fixture.
- Mutation: the battle module is in the Stryker scope; target 90 (intent), reached 97.7 (2026-12-04); global break
  threshold stays 80.

## 8. Files touched, by lane

One lane: `packages/core/src/battle/*`, `packages/core/src/rules.ts`, `packages/core/test`, `tools/battle*.ts`,
`apps/client/src/debug*.ts`, `e2e`, `docs/wiki`, root `package.json` (battle script).

## 9. Risks

- Units overlap (no separation in v1); fine headless, revisit with the viewer in 0.6.0.
- Event logs grow with army size; capped by 1200 ticks.
