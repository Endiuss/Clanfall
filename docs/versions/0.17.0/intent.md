# Intent: v0.17.0 Bot ghost pool

- Version: 0.17.0
- Kind: feature
- Date: 2026-12-04
- Status: agreed
- Approver: the producer (Andrei)
- Test build: http://localhost:4300/v0.17.0/ (live once `tools/test-build.sh` has run)
- Design target: `docs/design/GAMEPLAY.md` (redesign of 2026-12-04, Battlegrounds-style auto-battler)

Status moves draft -> questions-open -> agreed -> shipped. The version folder holds three files: this intent (what
and why), `specs.md` (how) and `plan.md` (the work, derived from the two). Code starts only when the plan is `ready`.
Every change to this file after `agreed` adds a dated line to the decisions log.

## Ticket

The game is fun with zero other players online. Three bot strategies (aggressive Levy, economy into big
sites, patron-focused) play seeded runs on the server's rules and their snapshots enter the ghost pool, marked as
bots. A nightly job keeps every round and record bracket stocked, drops ghosts older than 30 days or from an old
rulesVersion, and an admin tool purges ghosts by run or account.

## Why

Cold start: async PvP must never wait for players.

## Scope

- Tools: bot strategies, pool filler job, purge tool
- Server: bot flag, bracket coverage endpoint

## Out of scope

- Bot difficulty tuning beyond coverage (0.20.0)

## Acceptance criteria

1. Coverage report meets the gate.
2. Bots never issue invalid commands.
3. Purge removes ghosts from matching immediately.

## Tests and gates

- Tests: bot legality, pool coverage per bracket, purge tool tests
- Extra gates: pool coverage report: every round 1 to 18 and record bracket has at least 50 ghosts
- Standing gates: `npm run ci:full` (unit, property, mutation, Playwright desktop + mobile + perf), wiki drift test,
  `tools/test-build.sh` link verified by e2e and sent to the producer.

## Wiki impact

- Pages: ghosts.md (bot section)

## Assets

None.

## Questions

Gaps in the logic of this intent. The lead agent asks the producer **in chat** (the project thread), each with
a proposal, and records every answer here with its date; this table is the record. Unanswered rows say `OPEN`;
no specs are agreed and no plan is made while any remain.

| # | Question (with proposal) | Answer (date) |
| --- | --- | --- |
| 1 | Use bot ghosts only when no human ghost from the last 24 hours fits? Proposal: Yes. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |
| 2 | Three bot strategies at launch (Levy rush, economy, patron focus)? Proposal: Yes. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |

## Decisions log

- 2026-12-04: intent rewritten for the Battlegrounds-style redesign (the territory-war draft of 2026-12-03 is discarded);
  questions asked in chat in one batch.
- 2026-12-04: questions answered (Andrei accepted every proposal with "start implementing"); status agreed.
