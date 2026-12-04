# Intent: v0.7.0 Shop, rerolls, lock and merging

- Version: 0.7.0
- Kind: feature
- Date: 2026-12-04
- Status: agreed
- Approver: the producer (Andrei)
- Test build: http://localhost:4300/v0.7.0/ (live once `tools/test-build.sh` has run)
- Design target: `docs/design/GAMEPLAY.md` (redesign of 2026-12-04, Battlegrounds-style auto-battler)

Status moves draft -> questions-open -> agreed -> shipped. The version folder holds three files: this intent (what
and why), `specs.md` (how) and `plan.md` (the work, derived from the two). Code starts only when the plan is `ready`.
Every change to this file after `agreed` adds a dated line to the decisions log.

## Ticket

The fixed build list becomes a shop. Each round the shop shows 4 offers drawn from the run's shop stream with
odds by season and rarity (Thaw 80/20/0/0/0 at first, depends on Q2 and GAMEPLAY). Reroll redraws all unlocked
offers at 1, 2, 4, 8, 12 Silver, then 12 each, resetting every round. Lock keeps the current offers into the next
round. Buying a structure the player already owns merges it: 2 copies make level 2, 3 copies level 3; the merged
structure keeps the hex of the higher copy and pools its Kin. Units sent and effect values scale with level.

## Why

Randomness plus merging gives each run its shape and makes copies worth chasing.

## Scope

- Core: shop stream from the run seed, odds table, reroll ladder, lock, merge rules, level scaling in catalog (`a/b/c`)
- Client: shop tray with 4 cards, reroll and lock buttons with prices, merge animation, level pips on tokens

## Out of scope

- Rarer content (only Commons and Uncommons exist until 0.21.0)
- Tag-weighted odds from omens (0.12.0)

## Acceptance criteria

1. Observed rarity frequencies over 100k seeded draws are within 1% of the table.
2. Reroll costs follow the ladder and reset at round start; a locked shop survives exactly one round start.
3. Three copies always become one level-3 structure; property tests cover all merge orders.

## Tests and gates

- Tests: odds distribution test over 100k draws, reroll ladder, lock carries over, merge property (copies -> level), seeded shop stream replay
- Extra gates: balance smoke: a random bot finishes 100 sandbox rounds without errors
- Standing gates: `npm run ci:full` (unit, property, mutation, Playwright desktop + mobile + perf), wiki drift test,
  `tools/test-build.sh` link verified by e2e and sent to the producer.

## Wiki impact

- Pages: shop.md (new, holds rarity and merging); structure pages (level tables); structures, round, board, currencies, units

## Assets

Procedural rarity frames and level pips (`ui.frame.<rarity>`, `ui.pip.level`).

## Questions

Gaps in the logic of this intent. The lead agent asks the producer **in chat** (the project thread), each with
a proposal, and records every answer here with its date; this table is the record. Unanswered rows say `OPEN`;
no specs are agreed and no plan is made while any remain.

| # | Question (with proposal) | Answer (date) |
| --- | --- | --- |
| 1 | Shop size: 4 offers per round? Proposal: Yes; fits a phone screen. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |
| 2 | Reroll ladder 1, 2, 4, 8, 12 then 12 Silver each, reset every round? Proposal: Yes. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |
| 3 | Offer pool: weighted draws with no depletion, or a finite number of copies per run? Proposal: Weighted, no depletion; simpler and fair in a single-player run. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |
| 4 | Buying a copy of a structure already at level 3: blocked, or placed as a new level-1 structure? Proposal: Placed as a new level-1 structure. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |

## Decisions log

- 2026-12-04: intent rewritten for the Battlegrounds-style redesign (the territory-war draft of 2026-12-03 is discarded);
  questions asked in chat in one batch.
- 2026-12-04: questions answered (Andrei accepted every proposal with "start implementing"); status agreed.
- 2026-12-04: rarity and merging documented on shop.md instead of separate pages (one place for the shop rules); specs agreed, plan done.
- 2026-12-04: review of PR #1 found merged camps sent no more units (only stronger ones), short of "units sent scale
  with level". Producer decision ("read the initial game knowledge from Northgard"): as a Northgard building upgrade adds
  a worker slot, a camp's Kin cap grows by one per level (3 / 4 / 5), so a merged camp can send more units; unit stats
  keep scaling with level. Ships in 0.10.0 (rules change and new golden battles).
