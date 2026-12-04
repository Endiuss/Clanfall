# Intent: v0.11.0 Seasons and Hollowkin raids

- Version: 0.11.0
- Kind: feature
- Date: 2026-12-04
- Status: agreed
- Approver: the producer (Andrei)
- Test build: http://localhost:4300/v0.11.0/ (live once `tools/test-build.sh` has run)
- Design target: `docs/design/GAMEPLAY.md` (redesign of 2026-12-04, Battlegrounds-style auto-battler)

Status moves draft -> questions-open -> agreed -> shipped. The version folder holds three files: this intent (what
and why), `specs.md` (how) and `plan.md` (the work, derived from the two). Code starts only when the plan is `ready`.
Every change to this file after `agreed` adds a dated line to the decisions log.

## Ticket

Runs gain rhythm. Rounds group into seasons of four: Thaw, Bloom, Harvest, Frostmoon, then the cycle repeats
with Frostmoon odds and stronger raids (depends on Q3). Each season raises the shop's rarity odds. The first round
of each season is a Hollowkin raid: a hand-made neutral board of Hollowkin creatures for that season and step. A
raid never costs a Hearth or gives a Trophy, and pays 1 Silver per kill. At each season change the player levels
the Longhearth (more income) until it reaches level 3; after that a season change brings no level-up (Q5). Clan
skills join this choice in 0.14.0.

## Why

Seasons pace power spikes and the raids give a safe check of the board before PvP.

## Scope

- Core: season clock, raid board catalog, kill rewards, Longhearth level-up
- Client: season banner, raid intro, level-up dialog, season tint

## Out of scope

- Clan skills (0.14.0)

## Acceptance criteria

1. Season odds apply from the first round of the new season.
2. Each raid board is beatable by the reference board in tests.
3. Raids never change Trophies or Hearths (property).

## Tests and gates

- Tests: season schedule, odds switch, raid boards load and are beatable by a reference board, raid never costs a Hearth
- Extra gates: balance: reference bot clears Thaw and Bloom raids on 95% of seeds
- Standing gates: `npm run ci:full` (unit, property, mutation, Playwright desktop + mobile + perf), wiki drift test,
  `tools/test-build.sh` link verified by e2e and sent to the producer.

## Wiki impact

- Pages: seasons.md, hollowkin.md, raids/*.md (new)

## Assets

Season tints for the board, Hollowkin creature marks (`unit.hollowkin.<id>`).

## Questions

Gaps in the logic of this intent. The lead agent asks the producer **in chat** (the project thread), each with
a proposal, and records every answer here with its date; this table is the record. Unanswered rows say `OPEN`;
no specs are agreed and no plan is made while any remain.

| # | Question (with proposal) | Answer (date) |
| --- | --- | --- |
| 1 | Season names Thaw, Bloom, Harvest, Frostmoon, four rounds each? Proposal: Yes. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |
| 2 | Raid reward: 1 Silver per Hollowkin killed? Proposal: Yes. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |
| 3 | After Frostmoon: repeat the four seasons with Frostmoon odds and harder raids, or one final 'Long Night' season? Proposal: Repeat; most runs end within four seasons anyway. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |
| 4 | Season change before clans exist: the only level-up is the Longhearth (max level 3)? Proposal: Yes. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |
| 5 | A season change with the Longhearth already at level 3 (raised in review of PR #1)? Proposal: no level-up. | "Do what happens in Northgard" (2026-12-04, Andrei): as there, the upgrade reward stops at the cap: no level-up and no dialog; clan skills fill this choice from 0.14.0. |

## Decisions log

- 2026-12-04: intent rewritten for the Battlegrounds-style redesign (the territory-war draft of 2026-12-03 is discarded);
  questions asked in chat in one batch.
- 2026-12-04: questions answered (Andrei accepted every proposal with "start implementing"); status agreed.
- 2026-12-04: Q5 (level cap at a season change) asked after review of PR #1 and answered; ticket updated.
