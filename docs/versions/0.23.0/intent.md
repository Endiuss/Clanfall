# Intent: v0.23.0 Clans five and six

- Version: 0.23.0
- Kind: feature
- Date: 2026-12-04
- Status: agreed
- Approver: the producer (Andrei)
- Test build: http://localhost:4300/v0.23.0/ (live once `tools/test-build.sh` has run)
- Design target: `docs/design/GAMEPLAY.md` (redesign of 2026-12-04, Battlegrounds-style auto-battler)

Status moves draft -> questions-open -> agreed -> shipped. The version folder holds three files: this intent (what
and why), `specs.md` (how) and `plan.md` (the work, derived from the two). Code starts only when the plan is `ready`.
Every change to this file after `agreed` adds a dated line to the decisions log.

## Ticket

Two more clans. Ashriders: a Thane on horseback, Beast and fast melee, rewards Thicket hexes. Frostkin: a Thane
who spreads Chill, slow armored lines and towers, rewards Crag and Scree. Each gets three skills, two unique
structures and a starting patron.

## Why

Replay variety for launch.

## Scope

- Catalog: 2 clans, 6 skills, 4 structures

## Out of scope

- Nothing beyond the scope above.

## Acceptance criteria

1. Balance gate green for six clans.
2. Each clan finishes a bot run in e2e.

## Tests and gates

- Tests: clan tests as in 0.14.0
- Extra gates: balance lab thresholds for all six clans
- Standing gates: `npm run ci:full` (unit, property, mutation, Playwright desktop + mobile + perf), wiki drift test,
  `tools/test-build.sh` link verified by e2e and sent to the producer.

## Wiki impact

- Pages: clans/*.md (2 new); structures/*.md (4 new)

## Assets

Procedural crests and tokens.

## Questions

Gaps in the logic of this intent. The lead agent asks the producer **in chat** (the project thread), each with
a proposal, and records every answer here with its date; this table is the record. Unanswered rows say `OPEN`;
no specs are agreed and no plan is made while any remain.

| # | Question (with proposal) | Answer (date) |
| --- | --- | --- |
| 1 | Clan 5 and 6 identities: Ashriders (fast Beast riders, Thicket) and Frostkin (Chill control, Crag and Scree)? Proposal: Yes. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |

## Decisions log

- 2026-12-04: intent rewritten for the Battlegrounds-style redesign (the territory-war draft of 2026-12-03 is discarded);
  questions asked in chat in one batch.
- 2026-12-04: questions answered (Andrei accepted every proposal with "start implementing"); status agreed.
