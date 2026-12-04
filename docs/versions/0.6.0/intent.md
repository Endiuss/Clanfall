# Intent: v0.6.0 Battle viewer and results

- Version: 0.6.0
- Kind: feature
- Date: 2026-12-04
- Status: agreed
- Approver: the producer (Andrei)
- Test build: http://localhost:4300/v0.6.0/ (live once `tools/test-build.sh` has run)
- Design target: `docs/design/GAMEPLAY.md` (redesign of 2026-12-04, Battlegrounds-style auto-battler)

Status moves draft -> questions-open -> agreed -> shipped. The version folder holds three files: this intent (what
and why), `specs.md` (how) and `plan.md` (the work, derived from the two). Code starts only when the plan is `ready`.
Every change to this file after `agreed` adds a dated line to the decisions log.

## Ticket

The player can watch a battle. Pressing Fight builds the player's board snapshot, picks the training board
(a fixed sample settlement), runs the core simulator and plays its event stream: both boards appear front to
front, units walk out of their structures, health bars drop, ranged shots fly, healers glow, dead units fade.
Controls: 1x, 2x, 4x, pause and skip. At the end a results screen shows the winner and, per own structure, damage
dealt, damage taken, healing and kills, with the best structure highlighted. "Back to settlement" returns to the
board. The viewer only renders events; it never decides outcomes.

## Why

Seeing why a battle was won or lost is what teaches the adjacency puzzle.

## Scope

- Client: battlefield scene, camera fit, unit sprites, health bars, projectiles, speed controls, results screen
- Debug: `?battle=<fixture>` plays a golden battle; `__game.battle` exposes tick, speed and result

## Out of scope

- Real opponents (0.8.0 bots, 0.16.0 ghosts)
- Status effect visuals (0.10.0)

## Acceptance criteria

1. The rendered battle ends with the same winner and hash as the core result for every golden fixture.
2. Speed controls and skip work on mouse and touch; skip shows results within one frame.
3. Performance budget met in the perf e2e project.

## Tests and gates

- Tests: viewer state machine unit tests, replay of golden battles in the client hashes equal to core
- Extra gates: e2e: fight, speed change, skip, results on desktop and mobile; perf 60 FPS desktop / 30 mobile with 40 units
- Standing gates: `npm run ci:full` (unit, property, mutation, Playwright desktop + mobile + perf), wiki drift test,
  `tools/test-build.sh` link verified by e2e and sent to the producer.

## Wiki impact

- Pages: battle.md (screen and results section)

## Assets

Procedural: team-coloured unit discs with role glyphs (`unit.<id>`), projectile dot, hit flash.

## Questions

Gaps in the logic of this intent. The lead agent asks the producer **in chat** (the project thread), each with
a proposal, and records every answer here with its date; this table is the record. Unanswered rows say `OPEN`;
no specs are agreed and no plan is made while any remain.

| # | Question (with proposal) | Answer (date) |
| --- | --- | --- |
| 1 | Default speed 1x for the first battle of a run, then remember the player's last choice? Proposal: Yes. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |
| 2 | Floating damage numbers: on for desktop, off for phones, with a setting? Proposal: Yes. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |
| 3 | Show the opponent's board before the fight with a Fight button, rather than starting at once? Proposal: Yes; the player sees what they face, then taps Fight. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |

## Decisions log

- 2026-12-04: intent rewritten for the Battlegrounds-style redesign (the territory-war draft of 2026-12-03 is discarded);
  questions asked in chat in one batch.
- 2026-12-04: questions answered (Andrei accepted every proposal with "start implementing"); status agreed.
