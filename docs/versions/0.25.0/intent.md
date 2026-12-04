# Intent: v0.25.0 Art pass 2: units, effects, sound

- Version: 0.25.0
- Kind: feature
- Date: 2026-12-04
- Status: agreed
- Approver: the producer (Andrei)
- Test build: http://localhost:4300/v0.25.0/ (live once `tools/test-build.sh` has run)
- Design target: `docs/design/GAMEPLAY.md` (redesign of 2026-12-04, Battlegrounds-style auto-battler)

Status moves draft -> questions-open -> agreed -> shipped. The version folder holds three files: this intent (what
and why), `specs.md` (how) and `plan.md` (the work, derived from the two). Code starts only when the plan is `ready`.
Every change to this file after `agreed` adds a dated line to the decisions log.

## Ticket

Battles come alive: every unit, monster and Thane animated with idle, walk, attack, hit and death (in Spine once its
licence is confirmed; until then with code-driven tweens, which the Spine runtime replaces as a drop-in, Q1);
VFX for crits, Cleave, Burn, Poison, Chill, healing and Rising Frost; sound effects and two music tracks
(settlement, battle), mutable.

## Why

Battles are what players watch every round.

## Scope

- Animation layer with code-driven tweens; Spine runtime integration once the licence is confirmed (Q1)
- Audio system with settings

## Out of scope

- Nothing beyond the scope above.

## Acceptance criteria

1. Perf budget met.
2. Every unit has the five animations.
3. Audio can be muted and remembers the choice.

## Tests and gates

- Tests: Spine load test, animation state tests
- Extra gates: perf: 60 FPS desktop, 30 FPS throttled mobile with 60 animated units
- Standing gates: `npm run ci:full` (unit, property, mutation, Playwright desktop + mobile + perf), wiki drift test,
  `tools/test-build.sh` link verified by e2e and sent to the producer.

## Wiki impact

- Pages: units.md (art)

## Assets

Spine rigs, VFX sheets, audio.

## Questions

Gaps in the logic of this intent. The lead agent asks the producer **in chat** (the project thread), each with
a proposal, and records every answer here with its date; this table is the record. Unanswered rows say `OPEN`;
no specs are agreed and no plan is made while any remain.

| # | Question (with proposal) | Answer (date) |
| --- | --- | --- |
| 1 | Can you confirm the Spine licence (Essential or Professional) before this version? Proposal: Needed by 0.25.0. | Not confirmed yet (2026-12-04). Until Andrei confirms the Spine licence, units animate with code-driven tweens; the Spine runtime is a drop-in later. |
| 2 | Music and sound: licensed library packs or generated audio? Proposal: Licensed library packs with provenance. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |

## Decisions log

- 2026-12-04: intent rewritten for the Battlegrounds-style redesign (the territory-war draft of 2026-12-03 is discarded);
  questions asked in chat in one batch.
- 2026-12-04: questions answered (Andrei accepted every proposal with "start implementing"); status agreed.
- 2026-12-04: ticket and scope aligned with the Q1 answer: tweens until the Spine licence is confirmed (review of PR #1).
