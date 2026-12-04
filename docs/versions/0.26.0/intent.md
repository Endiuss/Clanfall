# Intent: v0.26.0 Onboarding

- Version: 0.26.0
- Kind: feature
- Date: 2026-12-04
- Status: agreed
- Approver: the producer (Andrei)
- Test build: http://localhost:4300/v0.26.0/ (live once `tools/test-build.sh` has run)
- Design target: `docs/design/GAMEPLAY.md` (redesign of 2026-12-04, Battlegrounds-style auto-battler)

Status moves draft -> questions-open -> agreed -> shipped. The version folder holds three files: this intent (what
and why), `specs.md` (how) and `plan.md` (the work, derived from the two). Code starts only when the plan is `ready`.
Every change to this file after `agreed` adds a dated line to the decisions log.

## Ticket

New players learn the game by playing it. A tutorial run of three scripted rounds teaches buying, placing,
adjacency, Kin, omens and watching a battle against fixed boards, then hands over to a normal run. Contextual
tips appear the first time each system shows up. A glossary in game links to the wiki page of any term.

## Why

Retention of first-time players.

## Scope

- Client: tutorial script engine, tips, glossary

## Out of scope

- Nothing beyond the scope above.

## Acceptance criteria

1. Tutorial completes in e2e on mobile.
2. Every tip can be dismissed and stays dismissed.

## Tests and gates

- Tests: tutorial script tests
- Extra gates: tutorial completion e2e on mobile
- Standing gates: `npm run ci:full` (unit, property, mutation, Playwright desktop + mobile + perf), wiki drift test,
  `tools/test-build.sh` link verified by e2e and sent to the producer.

## Wiki impact

- Pages: how-to-play.md (rewritten)

## Assets

Pointer and highlight sprites.

## Questions

Gaps in the logic of this intent. The lead agent asks the producer **in chat** (the project thread), each with
a proposal, and records every answer here with its date; this table is the record. Unanswered rows say `OPEN`;
no specs are agreed and no plan is made while any remain.

| # | Question (with proposal) | Answer (date) |
| --- | --- | --- |
| 1 | Tutorial: three scripted rounds, skippable, offered on first launch? Proposal: Yes. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |

## Decisions log

- 2026-12-04: intent rewritten for the Battlegrounds-style redesign (the territory-war draft of 2026-12-03 is discarded);
  questions asked in chat in one batch.
- 2026-12-04: questions answered (Andrei accepted every proposal with "start implementing"); status agreed.
