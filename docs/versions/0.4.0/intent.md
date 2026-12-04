# Intent: v0.4.0 Structures, Kin and Silver

- Version: 0.4.0
- Kind: feature
- Date: 2026-12-04
- Status: agreed
- Approver: the producer (Andrei)
- Test build: http://localhost:4300/v0.4.0/ (live once `tools/test-build.sh` has run)
- Design target: `docs/design/GAMEPLAY.md` (redesign of 2026-12-04, Battlegrounds-style auto-battler)

Status moves draft -> questions-open -> agreed -> shipped. The version folder holds three files: this intent (what
and why), `specs.md` (how) and `plan.md` (the work, derived from the two). Code starts only when the plan is `ready`.
Every change to this file after `agreed` adds a dated line to the decisions log.

## Ticket

The player can build a settlement. Each round the Longhearth pays Silver and Insight (10 Silver and 4
Insight at level 1, depends on Q4). A build list shows the 8 Commons (Spear Camp, Sling Camp, Shieldwall Camp,
Herb Hut, Field, Woodshed, Quarry, Watch Fire) at their fixed price; the random shop replaces it in 0.7.0. The
player drags a structure onto an empty colonized hex, moves any structure to another empty colonized hex, or
drops it on the sell zone for a partial refund and its Kin back. Kin are bought for Silver and either colonize an
uncolonized hex next to the settlement or staff a camp (max 3 per camp). "Next round" pays income again. Every
structure card shows name, rarity, price, tags and its rules text; effects other than income are shown but not
active until 0.9.0.

## Why

Placement and the Kin economy are the core decisions of every round; they must feel right before randomness is added.

## Scope

- Catalog: 8 Common structures (rarity, price, tags, role, units sent, effect text), Longhearth income table
- Commands: `place`, `move`, `sell`, `buyKin`, `colonize`, `staff`, `unstaff`, `nextRound`, each with a refusal reason
- Client: build list tray, drag and drop on hexes (mouse and touch), sell zone, Kin counter, Silver and Insight in the HUD
- Run state persists in memory only (reload restarts)

## Out of scope

- Random shop, rerolls, merging (0.7.0)
- Active adjacency effects (0.9.0)
- Battle (0.5.0, 0.6.0)

## Acceptance criteria

1. Every command refuses invalid input with a reason shown in the HUD, and core tests cover each refusal.
2. Property tests: Silver and Insight never negative; Kin in pool + Kin placed is constant except when bought; never two structures on one hex.
3. Drag and drop works with mouse and touch in e2e; the playthrough e2e builds a 6-structure settlement.
4. Wiki has a generated page per structure plus Kin and currency pages.

## Tests and gates

- Tests: command validation table (place, move, sell, buyKin, colonize, staff), property: Silver never negative, Kin conserved, one structure per hex
- Extra gates: blast-radius review of the command layer
- Standing gates: `npm run ci:full` (unit, property, mutation, Playwright desktop + mobile + perf), wiki drift test,
  `tools/test-build.sh` link verified by e2e and sent to the producer.

## Wiki impact

- Pages: structures/*.md (8 new); kin.md, currencies.md, round.md (new); index.md, rules.md (updated)

## Assets

Procedural round tokens per structure with a letter mark and tag icons (`structure.<id>`, `icon.tag.<tag>`).

## Questions

Gaps in the logic of this intent. The lead agent asks the producer **in chat** (the project thread), each with
a proposal, and records every answer here with its date; this table is the record. Unanswered rows say `OPEN`;
no specs are agreed and no plan is made while any remain.

| # | Question (with proposal) | Answer (date) |
| --- | --- | --- |
| 1 | Kin price: 3 Silver, then +2 for every Kin already bought this run, any number per round? Proposal: Yes; the rising price is the brake, no per-round cap. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |
| 2 | Selling: refund half the price (rounded down, by level paid) and return every Kin inside? Proposal: Yes. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |
| 3 | Undo: allow undo of the last buy or move until the next action? Proposal: No undo; moves are free and selling is the way back. Keeps the command log simple. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |
| 4 | Longhearth income 10 / 12 / 14 Silver and 4 / 5 / 6 Insight at levels 1 / 2 / 3, unspent currency carries over? Proposal: Yes. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |

## Decisions log

- 2026-12-04: intent rewritten for the Battlegrounds-style redesign (the territory-war draft of 2026-12-03 is discarded);
  questions asked in chat in one batch.
- 2026-12-04: questions answered (Andrei accepted every proposal with "start implementing"); status agreed.
