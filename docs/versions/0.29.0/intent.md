# Intent: v0.29.0 Profiles and sharing

- Version: 0.29.0
- Kind: feature
- Date: 2026-12-04
- Status: agreed
- Approver: the producer (Andrei)
- Test build: http://localhost:4300/v0.29.0/ (live once `tools/test-build.sh` has run)
- Design target: `docs/design/GAMEPLAY.md` (redesign of 2026-12-04, Battlegrounds-style auto-battler)

Status moves draft -> questions-open -> agreed -> shipped. The version folder holds three files: this intent (what
and why), `specs.md` (how) and `plan.md` (the work, derived from the two). Code starts only when the plan is `ready`.
Every change to this file after `agreed` adds a dated line to the decisions log.

## Ticket

Players can keep and show their progress. A guest account can be upgraded with an email magic link. Profiles
show runs, best results and clan stats. Any battle replay can be shared by link (read-only). A daily challenge
gives everyone the same seed and clan for one run.

## Why

Retention and word of mouth.

## Scope

- Server: email login, share links, daily seed
- Client: profile, share, daily entry

## Out of scope

- Friends lists and chat

## Acceptance criteria

1. Upgrade keeps all runs.
2. Shared replays open without an account.

## Tests and gates

- Tests: account upgrade tests, replay link tests
- Extra gates: security review of account upgrade
- Standing gates: `npm run ci:full` (unit, property, mutation, Playwright desktop + mobile + perf), wiki drift test,
  `tools/test-build.sh` link verified by e2e and sent to the producer.

## Wiki impact

- Pages: profiles.md, daily-challenge.md (new)

## Assets

Profile frames.

## Questions

Gaps in the logic of this intent. The lead agent asks the producer **in chat** (the project thread), each with
a proposal, and records every answer here with its date; this table is the record. Unanswered rows say `OPEN`;
no specs are agreed and no plan is made while any remain.

| # | Question (with proposal) | Answer (date) |
| --- | --- | --- |
| 1 | Shared replay links public to anyone with the link? Proposal: Yes, read-only. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |

## Decisions log

- 2026-12-04: intent rewritten for the Battlegrounds-style redesign (the territory-war draft of 2026-12-03 is discarded);
  questions asked in chat in one batch.
- 2026-12-04: questions answered (Andrei accepted every proposal with "start implementing"); status agreed.
