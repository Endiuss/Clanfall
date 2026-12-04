# Intent: v0.27.0 Analytics and live tuning

- Version: 0.27.0
- Kind: feature
- Date: 2026-12-04
- Status: agreed
- Approver: the producer (Andrei)
- Test build: http://localhost:4300/v0.27.0/ (live once `tools/test-build.sh` has run)
- Design target: `docs/design/GAMEPLAY.md` (redesign of 2026-12-04, Battlegrounds-style auto-battler)

Status moves draft -> questions-open -> agreed -> shipped. The version folder holds three files: this intent (what
and why), `specs.md` (how) and `plan.md` (the work, derived from the two). Code starts only when the plan is `ready`.
Every change to this file after `agreed` adds a dated line to the decisions log.

## Ticket

The team can see how the game is played and tune it without a client release. Events (run start and end, round,
purchases, picks, battle results) go to an analytics store with no personal data. A dashboard shows funnels and
live win rates. Rule values can be overridden remotely by rulesVersion; a run keeps the rulesVersion it started with.

## Why

Live tuning after launch.

## Scope

- Server: event intake or PostHog
- Tools: dashboard
- Core: rules override loading

## Out of scope

- Nothing beyond the scope above.

## Acceptance criteria

1. Schema tests and the no-PII test pass.
2. An override changes new runs only.

## Tests and gates

- Tests: event schema tests, no personal data in events, override replay test
- Extra gates: privacy review
- Standing gates: `npm run ci:full` (unit, property, mutation, Playwright desktop + mobile + perf), wiki drift test,
  `tools/test-build.sh` link verified by e2e and sent to the producer.

## Wiki impact

- Pages: patch-notes.md (updated by tooling)

## Assets

None.

## Questions

Gaps in the logic of this intent. The lead agent asks the producer **in chat** (the project thread), each with
a proposal, and records every answer here with its date; this table is the record. Unanswered rows say `OPEN`;
no specs are agreed and no plan is made while any remain.

| # | Question (with proposal) | Answer (date) |
| --- | --- | --- |
| 1 | Analytics: hosted PostHog with a consent prompt, or self-hosted? Proposal: Hosted PostHog EU, consent prompt, no personal data. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |

## Decisions log

- 2026-12-04: intent rewritten for the Battlegrounds-style redesign (the territory-war draft of 2026-12-03 is discarded);
  questions asked in chat in one batch.
- 2026-12-04: questions answered (Andrei accepted every proposal with "start implementing"); status agreed.
