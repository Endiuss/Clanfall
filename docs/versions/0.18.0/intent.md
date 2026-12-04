# Intent: v0.18.0 Ranked and Free Play

- Version: 0.18.0
- Kind: feature
- Date: 2026-12-04
- Status: agreed
- Approver: the producer (Andrei)
- Test build: http://localhost:4300/v0.18.0/ (live once `tools/test-build.sh` has run)
- Design target: `docs/design/GAMEPLAY.md` (redesign of 2026-12-04, Battlegrounds-style auto-battler)

Status moves draft -> questions-open -> agreed -> shipped. The version folder holds three files: this intent (what
and why), `specs.md` (how) and `plan.md` (the work, derived from the two). Code starts only when the plan is `ready`.
Every change to this file after `agreed` adds a dated line to the decisions log.

## Ticket

Players get a reason to play many runs. Ranked runs change a rating at the end of the run based on final
Trophies and the average rating of the ghosts faced; Free Play runs do not. Ghosts are matched within the same
mode. A leaderboard shows the top 100 and the player's own place; a profile shows rating history.

## Why

Long-term goal for repeat players.

## Scope

- Server: rating, leaderboard, modes
- Client: mode pick, leaderboard, rank badge

## Out of scope

- Seasons of the ladder and rewards (after 1.0.0)

## Acceptance criteria

1. Rating math tests and properties (zero-sum not required, bounded change).
2. Ghost pools never mix modes.
3. Load test passes.

## Tests and gates

- Tests: rating math, leaderboard ordering, mode isolation of ghosts
- Extra gates: server load test: 200 concurrent runs
- Standing gates: `npm run ci:full` (unit, property, mutation, Playwright desktop + mobile + perf), wiki drift test,
  `tools/test-build.sh` link verified by e2e and sent to the producer.

## Wiki impact

- Pages: ranked.md (new)

## Assets

Procedural rank badges (`ui.rank.<tier>`).

## Questions

Gaps in the logic of this intent. The lead agent asks the producer **in chat** (the project thread), each with
a proposal, and records every answer here with its date; this table is the record. Unanswered rows say `OPEN`;
no specs are agreed and no plan is made while any remain.

| # | Question (with proposal) | Answer (date) |
| --- | --- | --- |
| 1 | Rating: an Elo-style change from final Trophies against the average ghost rating, bounded to +-40 per run? Proposal: Yes. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |
| 2 | Rank tiers with names (for example Thrall to Jarl), or only a number? Proposal: Number plus five named tiers of our own. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |

## Decisions log

- 2026-12-04: intent rewritten for the Battlegrounds-style redesign (the territory-war draft of 2026-12-03 is discarded);
  questions asked in chat in one batch.
- 2026-12-04: questions answered (Andrei accepted every proposal with "start implementing"); status agreed.
