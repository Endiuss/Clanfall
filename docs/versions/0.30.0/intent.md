# Intent: v0.30.0 Closed beta

- Version: 0.30.0
- Kind: feature
- Date: 2026-12-04
- Status: agreed
- Approver: the producer (Andrei)
- Test build: http://localhost:4300/v0.30.0/ (live once `tools/test-build.sh` has run)
- Design target: `docs/design/GAMEPLAY.md` (redesign of 2026-12-04, Battlegrounds-style auto-battler)

Status moves draft -> questions-open -> agreed -> shipped. The version folder holds three files: this intent (what
and why), `specs.md` (how) and `plan.md` (the work, derived from the two). Code starts only when the plan is `ready`.
Every change to this file after `agreed` adds a dated line to the decisions log.

## Ticket

A closed beta with invited players on production-like hosting: crash reporting, display-name moderation,
account bans with ghost purge, invite codes, in-game feedback, and a beta exit report (retention, run length,
balance, crashes) that decides launch readiness.

## Why

Real players before launch.

## Scope

- Ops: hosting, monitoring, crash reporting
- Server: invites, bans, moderation

## Out of scope

- Nothing beyond the scope above.

## Acceptance criteria

1. Beta runs for the agreed period with the exit report written.

## Tests and gates

- Tests: abuse tests, ban tests
- Extra gates: security review; beta exit metrics
- Standing gates: `npm run ci:full` (unit, property, mutation, Playwright desktop + mobile + perf), wiki drift test,
  `tools/test-build.sh` link verified by e2e and sent to the producer.

## Wiki impact

- Pages: beta.md (new)

## Assets

None.

## Questions

Gaps in the logic of this intent. The lead agent asks the producer **in chat** (the project thread), each with
a proposal, and records every answer here with its date; this table is the record. Unanswered rows say `OPEN`;
no specs are agreed and no plan is made while any remain.

| # | Question (with proposal) | Answer (date) |
| --- | --- | --- |
| 1 | Beta size and invites: about 200 players by invite code? Proposal: Yes. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |
| 2 | Hosting: static client on Cloudflare Pages, server on Fly.io with managed Postgres? Proposal: Yes. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |

## Decisions log

- 2026-12-04: intent rewritten for the Battlegrounds-style redesign (the territory-war draft of 2026-12-03 is discarded);
  questions asked in chat in one batch.
- 2026-12-04: questions answered (Andrei accepted every proposal with "start implementing"); status agreed.
