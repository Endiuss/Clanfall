# Intent: v0.19.0 Run integrity

- Version: 0.19.0
- Kind: feature
- Date: 2026-12-04
- Status: agreed
- Approver: the producer (Andrei)
- Test build: http://localhost:4300/v0.19.0/ (live once `tools/test-build.sh` has run)
- Design target: `docs/design/GAMEPLAY.md` (redesign of 2026-12-04, Battlegrounds-style auto-battler)

Status moves draft -> questions-open -> agreed -> shipped. The version folder holds three files: this intent (what
and why), `specs.md` (how) and `plan.md` (the work, derived from the two). Code starts only when the plan is `ready`.
Every change to this file after `agreed` adds a dated line to the decisions log.

## Ticket

Ghosts can be trusted. The server replays each round's commands from the run seed and accepts the snapshot
only if it matches. A mismatching run is quarantined: it continues for the player but never becomes a ghost and
is flagged for review (depends on Q1). Rate limits stop scripted run farming; an admin report lists flagged runs.

## Why

Cheated ghosts would ruin everyone's runs.

## Scope

- Server: verifier, quarantine, rate limits, admin report

## Out of scope

- Account bans and moderation UI (0.30.0)

## Acceptance criteria

1. Every tampering test case is rejected.
2. Honest runs are never rejected over 10k bot runs.
3. Rate limits tested.

## Tests and gates

- Tests: tampered snapshot rejected, tampered log rejected, replay equality, rate limit tests
- Extra gates: security review; adversarial review of the integrity rules
- Standing gates: `npm run ci:full` (unit, property, mutation, Playwright desktop + mobile + perf), wiki drift test,
  `tools/test-build.sh` link verified by e2e and sent to the producer.

## Wiki impact

- Pages: fair-play.md (new)

## Assets

None.

## Questions

Gaps in the logic of this intent. The lead agent asks the producer **in chat** (the project thread), each with
a proposal, and records every answer here with its date; this table is the record. Unanswered rows say `OPEN`;
no specs are agreed and no plan is made while any remain.

| # | Question (with proposal) | Answer (date) |
| --- | --- | --- |
| 1 | A run whose snapshot fails verification keeps going for the player but never becomes a ghost, and is flagged? Proposal: Yes; no automatic bans. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |
| 2 | Rate limit: at most 20 runs started per account per hour? Proposal: Yes. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |

## Decisions log

- 2026-12-04: intent rewritten for the Battlegrounds-style redesign (the territory-war draft of 2026-12-03 is discarded);
  questions asked in chat in one batch.
- 2026-12-04: questions answered (Andrei accepted every proposal with "start implementing"); status agreed.
