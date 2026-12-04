# Intent: v0.16.0 Ghost opponents

- Version: 0.16.0
- Kind: feature
- Date: 2026-12-04
- Status: agreed
- Approver: the producer (Andrei)
- Test build: http://localhost:4300/v0.16.0/ (live once `tools/test-build.sh` has run)
- Design target: `docs/design/GAMEPLAY.md` (redesign of 2026-12-04, Battlegrounds-style auto-battler)

Status moves draft -> questions-open -> agreed -> shipped. The version folder holds three files: this intent (what
and why), `specs.md` (how) and `plan.md` (the work, derived from the two). Code starts only when the plan is `ready`.
Every change to this file after `agreed` adds a dated line to the decisions log.

## Ticket

Opponents become other players. At the end of each round's shop and omen phases the client sends the round
snapshot (board, levels, Kin, Sigils, Oaths, devotion, Thane, skills). The server picks the opponent: a ghost from
another run at the same round with Trophies and Hearths each within 1, newest first, never the player's own run,
never the same ghost twice in a run (depends on Q1). It runs the battle and returns the result, which the client
plays. If no ghost fits, a bot ghost is used (0.17.0 fills the pool; until then the local bot board is used).

## Why

Async PvP is the heart of the target genre: play any time against real builds.

## Scope

- Server: snapshot store, matcher, battle runner
- Client: opponent banner with name, clan and record

## Out of scope

- Bot pool at scale (0.17.0)
- Ranking (0.18.0)

## Acceptance criteria

1. Server and client battle hashes agree on 1000 recorded battles.
2. Matcher properties hold in tests.
3. Two-browser e2e passes.

## Tests and gates

- Tests: matchmaking rules, snapshot schema, server battle equals client battle, never own ghost, never same ghost twice
- Extra gates: two-browser e2e: player B fights player A's ghost from the same round
- Standing gates: `npm run ci:full` (unit, property, mutation, Playwright desktop + mobile + perf), wiki drift test,
  `tools/test-build.sh` link verified by e2e and sent to the producer.

## Wiki impact

- Pages: ghosts.md (new); run.md (updated)

## Assets

Opponent banner layout (procedural).

## Questions

Gaps in the logic of this intent. The lead agent asks the producer **in chat** (the project thread), each with
a proposal, and records every answer here with its date; this table is the record. Unanswered rows say `OPEN`;
no specs are agreed and no plan is made while any remain.

| # | Question (with proposal) | Answer (date) |
| --- | --- | --- |
| 1 | Matching: same round, Trophies and Hearths each within 1, newest first, never own runs, no repeats in a run? Proposal: Yes. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |
| 2 | Show the opponent's display name, clan and record (no chat)? Proposal: Yes. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |
| 3 | Bot ghosts visibly marked as 'Bot'? Proposal: Yes. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |

## Decisions log

- 2026-12-04: intent rewritten for the Battlegrounds-style redesign (the territory-war draft of 2026-12-03 is discarded);
  questions asked in chat in one batch.
- 2026-12-04: questions answered (Andrei accepted every proposal with "start implementing"); status agreed.
