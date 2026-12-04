# Intent: v1.0.0 Launch

- Version: 1.0.0
- Kind: feature
- Date: 2026-12-04
- Status: agreed
- Approver: the producer (Andrei)
- Test build: http://localhost:4300/v1.0.0/ (live once `tools/test-build.sh` has run)
- Design target: `docs/design/GAMEPLAY.md` (redesign of 2026-12-04, Battlegrounds-style auto-battler)

Status moves draft -> questions-open -> agreed -> shipped. The version folder holds three files: this intent (what
and why), `specs.md` (how) and `plan.md` (the work, derived from the two). Code starts only when the plan is `ready`.
Every change to this file after `agreed` adds a dated line to the decisions log.

## Ticket

Clanfall launches publicly on the web with its wiki published, production infrastructure, a support runbook
and store or portal pages.

## Why

Launch.

## Scope

- Release checklist, infra, store pages

## Out of scope

- Nothing beyond the scope above.

## Acceptance criteria

1. Release checklist complete and signed off by the producer.

## Tests and gates

- Tests: release checklist
- Extra gates: everything above plus the beta exit report
- Standing gates: `npm run ci:full` (unit, property, mutation, Playwright desktop + mobile + perf), wiki drift test,
  `tools/test-build.sh` link verified by e2e and sent to the producer.

## Wiki impact

- Pages: whole wiki published

## Assets

Store and key art.

## Questions

Gaps in the logic of this intent. The lead agent asks the producer **in chat** (the project thread), each with
a proposal, and records every answer here with its date; this table is the record. Unanswered rows say `OPEN`;
no specs are agreed and no plan is made while any remain.

| # | Question (with proposal) | Answer (date) |
| --- | --- | --- |
| 1 | Where does it launch: own website, itch.io, web portals (Poki, CrazyGames), later Steam? Proposal: Own site plus itch.io first. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |
| 2 | Business model: free, one-time price, or free with cosmetics? Proposal: Free with cosmetics only, never power; decide before 0.24.0 so art plans for it. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |

## Decisions log

- 2026-12-04: intent rewritten for the Battlegrounds-style redesign (the territory-war draft of 2026-12-03 is discarded);
  questions asked in chat in one batch.
- 2026-12-04: questions answered (Andrei accepted every proposal with "start implementing"); status agreed.
