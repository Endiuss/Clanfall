# Intent: v0.0.0 Initial setup

- Version: 0.0.0
- Kind: feature
- Date: 2026-12-03
- Status: shipped
- Approver: the producer (Andrei)

Written retroactively on 2026-12-03, when the intent rule was introduced.

## Ticket

Start the game: an npm-workspaces monorepo with a deterministic simulation (`@clanfall/core`: seeded RNG,
6x6 square map, farmer/woodcutter/miner jobs, food upkeep, renown per owned tile, wood-cost territory
claims, simultaneous turn resolution with a seeded first mover), a PixiJS v8 client showing the board and
HUD, and a Node server stub that brokers turns. Unit and property tests cover the rules; the order log
replays to the same state. The agent harness created alongside is recorded in harness 1.0.0.

## Wiki impact

- Wiki impact: none, because the wiki did not exist yet (created in 0.2.0).

## Open questions

| # | Question | Answer (date) |
| --- | --- | --- |

None were asked: the version predates the intent rule.

## Decisions log

- 2026-12-03: shipped; intent written afterwards.
