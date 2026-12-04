# Intent: v0.5.0 Battle simulator v1

- Version: 0.5.0
- Kind: feature
- Date: 2026-12-04
- Status: agreed
- Approver: the producer (Andrei)
- Test build: http://localhost:4300/v0.5.0/ (live once `tools/test-build.sh` has run)
- Design target: `docs/design/GAMEPLAY.md` (redesign of 2026-12-04, Battlegrounds-style auto-battler)

Status moves draft -> questions-open -> agreed -> shipped. The version folder holds three files: this intent (what
and why), `specs.md` (how) and `plan.md` (the work, derived from the two). Code starts only when the plan is `ready`.
Every change to this file after `agreed` adds a dated line to the decisions log.

## Ticket

A battle between two settlements can be computed, without a screen, the same way on every machine. Given a
seed and two board snapshots, the simulator places the boards front to front on one battlefield, spawns one unit
per staffed Kin from each camp plus the neutral Hearthwarden from each Longhearth, and runs a fixed 20 ticks per
second for at most 60 seconds. Units walk toward the nearest enemy, attack when in range at their action speed,
healers mend the most hurt ally in range, towers shoot from their hex, Armor reduces each hit (flat, min 1,
depends on Q2). From 40 s Rising Frost drains every unit. The side with units left wins; if both sides still have units at the cap, or both are wiped on the same tick,
it is a draw. The result carries the winner, tick count, per-structure stats (damage dealt and taken, healing, kills),
the event log and a hash. `npm run battle -- --seed 7 a.json b.json` prints it.

## Why

The battle is the product. Building it headless first makes it testable, server-runnable and replayable before any rendering.

## Scope

- `packages/core/src/battle/*`: units, stats from catalog, spawn, movement on a 10-units-per-hex grid, targeting, attacks, healing, towers, Rising Frost, results, event log, hash
- Unit catalog: Spearman, Slinger, Shieldbearer, Herbwife, Watch Fire bolt, Hearthwarden
- `tools/battle.ts` CLI and JSON board fixtures in `packages/core/test/fixtures/boards/`

## Out of scope

- Rendering (0.6.0)
- Crit, Cleave, DoTs and other statuses (0.10.0)
- Adjacency buffs (0.9.0)

## Acceptance criteria

1. Same seed and boards give the same hash 1000 times and on client and Node.
2. Mirrored boards with mirrored seeds give mirrored results (fairness property).
3. Every battle ends by tick 1200; Health is never negative; dead units never act.
4. Five golden battle fixtures are committed with their hashes.

## Tests and gates

- Tests: determinism, mirror-board fairness, termination by 1200 ticks, no negative Health, event log replays to the same hash; golden battles
- Extra gates: mutation >= 90 on the battle module; adversarial review of the battle rules
- Standing gates: `npm run ci:full` (unit, property, mutation, Playwright desktop + mobile + perf), wiki drift test,
  `tools/test-build.sh` link verified by e2e and sent to the producer.

## Wiki impact

- Pages: battle.md, units.md, rising-frost.md (new)

## Assets

None.

## Questions

Gaps in the logic of this intent. The lead agent asks the producer **in chat** (the project thread), each with
a proposal, and records every answer here with its date; this table is the record. Unanswered rows say `OPEN`;
no specs are agreed and no plan is made while any remain.

| # | Question (with proposal) | Answer (date) |
| --- | --- | --- |
| 1 | Battle clock: 20 ticks per second and a 60 second cap? Proposal: Yes; long enough for big boards, short enough for mobile. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |
| 2 | Armor: flat reduction per hit with at least 1 damage, or a percentage? Proposal: Flat, minimum 1 damage; easy to read on cards. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |
| 3 | Draw (both wiped or both alive at the cap): no Trophy and no Hearth lost? Proposal: Yes. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |
| 4 | Before clans exist (0.14.0), does each Longhearth send a neutral hero, the Hearthwarden, that does not grow? Proposal: Yes, so early battles have a front-line anchor. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |
| 5 | Rising Frost from 40 s: units lose 2% max Health per second, +2% each further second? Proposal: Yes as a start. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |

## Decisions log

- 2026-12-04: intent rewritten for the Battlegrounds-style redesign (the territory-war draft of 2026-12-03 is discarded);
  questions asked in chat in one batch.
- 2026-12-04: questions answered (Andrei accepted every proposal with "start implementing"); status agreed.
