# Intent: v0.8.0 A complete run against bots

- Version: 0.8.0
- Kind: feature
- Date: 2026-12-04
- Status: agreed
- Approver: the producer (Andrei)
- Test build: http://localhost:4300/v0.8.0/ (live once `tools/test-build.sh` has run)
- Design target: `docs/design/GAMEPLAY.md` (redesign of 2026-12-04, Battlegrounds-style auto-battler)

Status moves draft -> questions-open -> agreed -> shipped. The version folder holds three files: this intent (what
and why), `specs.md` (how) and `plan.md` (the work, derived from the two). Code starts only when the plan is `ready`.
Every change to this file after `agreed` adds a dated line to the decisions log.

## Ticket

The game becomes a full run. A new run starts at round 1 with the Longhearth and Silver. Each round is shop
then Fight against an opponent board built by a simple local bot playing the same rules from its own seed for
that round. A win adds a Trophy, a loss removes a Hearth, a draw changes nothing. Reaching 9 Trophies wins the
run; losing the last of 4 Hearths triggers the Last Stand battle (depends on Q1, Q2). The end screen shows the
record, rounds played and the best structure, with New run. The run (seed and command log) is saved in
localStorage after every command, so a reload resumes it.

## Why

This is the first version that plays like the target game end to end; everything after deepens it.

## Scope

- Core: run state machine, opponent bot (`bots/simple.ts`), round counter, end conditions
- Client: HUD record (Trophies, Hearths, round), Last Stand banner, end screen, resume on reload

## Out of scope

- Seasons and Hollowkin raids (0.11.0)
- Online ghosts (0.16.0)

## Acceptance criteria

1. A full run reaches an end screen in e2e on desktop and mobile for two seeds, one win and one loss.
2. Replaying a saved run from seed and command log gives the same state hash.
3. Bots never issue an invalid command (property over 1000 runs).

## Tests and gates

- Tests: run state machine (win, loss, Last Stand, draw), bot legality (only valid commands), full-run e2e on two seeds
- Extra gates: e2e full run to the end screen on desktop and mobile; replay of a full run from seed + command log gives the same hash
- Standing gates: `npm run ci:full` (unit, property, mutation, Playwright desktop + mobile + perf), wiki drift test,
  `tools/test-build.sh` link verified by e2e and sent to the producer.

## Wiki impact

- Pages: run.md (new, holds Trophies and Hearths); round.md, battle.md, index.md

## Assets

Procedural Trophy and Hearth icons, end screen layout.

## Questions

Gaps in the logic of this intent. The lead agent asks the producer **in chat** (the project thread), each with
a proposal, and records every answer here with its date; this table is the record. Unanswered rows say `OPEN`;
no specs are agreed and no plan is made while any remain.

| # | Question (with proposal) | Answer (date) |
| --- | --- | --- |
| 1 | Run length: win at 9 Trophies, 4 Hearths, then one Last Stand battle? Proposal: Yes. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |
| 2 | Last Stand: winning it gives 1 Hearth back (once per run), losing ends the run? Proposal: Yes. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |
| 3 | Resume a run after reload from localStorage (until accounts in 0.15.0)? Proposal: Yes. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |

## Decisions log

- 2026-12-04: intent rewritten for the Battlegrounds-style redesign (the territory-war draft of 2026-12-03 is discarded);
  questions asked in chat in one batch.
- 2026-12-04: questions answered (Andrei accepted every proposal with "start implementing"); status agreed.
- 2026-12-04: Trophies and Hearths documented on run.md instead of a separate page; specs agreed, plan done.
