# Intent: v0.20.0 Balance lab

- Version: 0.20.0
- Kind: feature
- Date: 2026-12-04
- Status: agreed
- Approver: the producer (Andrei)
- Test build: http://localhost:4300/v0.20.0/ (live once `tools/test-build.sh` has run)
- Design target: `docs/design/GAMEPLAY.md` (redesign of 2026-12-04, Battlegrounds-style auto-battler)

Status moves draft -> questions-open -> agreed -> shipped. The version folder holds three files: this intent (what
and why), `specs.md` (how) and `plan.md` (the work, derived from the two). Code starts only when the plan is `ready`.
Every change to this file after `agreed` adds a dated line to the decisions log.

## Ticket

Balance becomes measurable. `npm run balance` plays N seeded runs per clan with the bot strategies against the
ghost pool and writes a report: run win rate per clan, pick and win rate per patron, structure and omen, average
round reached, outliers. Thresholds (depends on Q1) fail the gate. The report is linked from each content PR.

## Why

Auto-battlers live on tuning; every content change needs numbers.

## Scope

- Tools: sweep runner, report generator, thresholds config

## Out of scope

- Live telemetry (0.27.0)

## Acceptance criteria

1. Same seeds give the same report.
2. Gate fails on a deliberately broken structure fixture.

## Tests and gates

- Tests: sweep determinism, report schema
- Extra gates: the balance thresholds below become standing gates for 0.21.0 onward
- Standing gates: `npm run ci:full` (unit, property, mutation, Playwright desktop + mobile + perf), wiki drift test,
  `tools/test-build.sh` link verified by e2e and sent to the producer.

## Wiki impact

- Pages: patch-notes.md (new, generated from CHANGELOG Tune lines)

## Assets

None.

## Questions

Gaps in the logic of this intent. The lead agent asks the producer **in chat** (the project thread), each with
a proposal, and records every answer here with its date; this table is the record. Unanswered rows say `OPEN`;
no specs are agreed and no plan is made while any remain.

| # | Question (with proposal) | Answer (date) |
| --- | --- | --- |
| 1 | Balance thresholds: each clan 45 to 55% run win rate; no structure in more than 60% of winning boards; no omen above 65% win rate when bought? Proposal: Yes as the first gate. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |

## Decisions log

- 2026-12-04: intent rewritten for the Battlegrounds-style redesign (the territory-war draft of 2026-12-03 is discarded);
  questions asked in chat in one batch.
- 2026-12-04: questions answered (Andrei accepted every proposal with "start implementing"); status agreed.
