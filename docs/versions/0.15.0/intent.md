# Intent: v0.15.0 Accounts, saved runs and replays

- Version: 0.15.0
- Kind: feature
- Date: 2026-12-04
- Status: agreed
- Approver: the producer (Andrei)
- Test build: http://localhost:4300/v0.15.0/ (live once `tools/test-build.sh` has run)
- Design target: `docs/design/GAMEPLAY.md` (redesign of 2026-12-04, Battlegrounds-style auto-battler)

Status moves draft -> questions-open -> agreed -> shipped. The version folder holds three files: this intent (what
and why), `specs.md` (how) and `plan.md` (the work, derived from the two). Code starts only when the plan is `ready`.
Every change to this file after `agreed` adds a dated line to the decisions log.

## Ticket

Runs live on the server. On first visit the client gets a guest account (device token). Every command of a
run is sent to the server, which stores seed and command log; reload or another browser with the account link
resumes the run. The run history lists past runs, and every battle can be replayed. Postgres (Docker locally)
with forward-only migrations; every run records the rulesVersion it started with and keeps those rules to the end.

## Why

Ghost PvP needs stored runs; replays build trust in the simulator.

## Scope

- Server: accounts, runs, commands, replays API, Postgres
- Client: sync, history, replay viewer entry

## Out of scope

- Opponents from other players (0.16.0)
- Email login (0.29.0)

## Acceptance criteria

1. A run continues after a server restart.
2. Replays hash equal to the original battles.
3. Migrations run forward from an empty database in CI.

## Tests and gates

- Tests: API contract tests, migration tests, replay equality across server restart
- Extra gates: adversarial review of persistence; no PII in logs (test)
- Standing gates: `npm run ci:full` (unit, property, mutation, Playwright desktop + mobile + perf), wiki drift test,
  `tools/test-build.sh` link verified by e2e and sent to the producer.

## Wiki impact

- Pages: replays.md, accounts.md (new)

## Assets

None.

## Questions

Gaps in the logic of this intent. The lead agent asks the producer **in chat** (the project thread), each with
a proposal, and records every answer here with its date; this table is the record. Unanswered rows say `OPEN`;
no specs are agreed and no plan is made while any remain.

| # | Question (with proposal) | Answer (date) |
| --- | --- | --- |
| 1 | Guest accounts with a device token and a copyable account link, email login later (0.29.0)? Proposal: Yes. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |
| 2 | Keep run history and replays for 90 days, ghosts for 30 days? Proposal: Yes. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |
| 3 | Offline play: when the server is down, let the run continue locally and sync later? Proposal: No; show 'reconnecting' and pause, which keeps anti-cheat simple. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |

## Decisions log

- 2026-12-04: intent rewritten for the Battlegrounds-style redesign (the territory-war draft of 2026-12-03 is discarded);
  questions asked in chat in one batch.
- 2026-12-04: questions answered (Andrei accepted every proposal with "start implementing"); status agreed.
