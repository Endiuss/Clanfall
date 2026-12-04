# Intent: v0.9.0 Tags and the effect DSL

- Version: 0.9.0
- Kind: feature
- Date: 2026-12-04
- Status: shipped
- Approver: the producer (Andrei)
- Test build: http://localhost:4300/v0.9.0/ (live once `tools/test-build.sh` has run)
- Design target: `docs/design/GAMEPLAY.md` (redesign of 2026-12-04, Battlegrounds-style auto-battler)

Status moves draft -> questions-open -> agreed -> shipped. The version folder holds three files: this intent (what
and why), `specs.md` (how) and `plan.md` (the work, derived from the two). Code starts only when the plan is `ready`.
Every change to this file after `agreed` adds a dated line to the decisions log.

## Ticket

Structures now matter by where they stand. Each structure's effects are data in the catalog using a small set
of shapes: give (neighbours with a tag get X), collect (this gets X per neighbouring tag), count (per tag in the
settlement, per empty colonized hex, per Silver held), tile (only or doubled on a tile type or next to a feature),
timer (every N seconds in battle), round (at round start) and trigger (on hit, crit, death, struck). Effects
resolve into each unit's battle stats and each round's income before the battle. The inspect panel shows the
computed value ("+20 Health to 3 neighbours"), and while dragging a structure every hex previews what it would
give and get. Rules text on cards and in the wiki is generated from the same data, never written by hand.
Uncommons join the shop.

## Why

Adjacency and tags are the core puzzle of the genre.

## Scope

- Core: effect types, resolver, stat pipeline into battle, income pipeline
- Catalog: effects for 14 structures (GAMEPLAY.md table)
- Client: inspect values, drag preview overlays, tag chips on cards

## Out of scope

- Status-effect stats such as Burn or Crit as live combat rules (0.10.0) beyond what the effects grant as numbers

## Acceptance criteria

1. Every effect shape has unit tests and a wiki example generated from data.
2. Effect resolution gives the same result for any order of structures (property).
3. Drag preview numbers equal the values the battle uses (e2e reads both via the debug API).

## Tests and gates

- Tests: one test per effect shape, property: effects are order-independent and integer, effect text generated from data
- Extra gates: adversarial review of the DSL; mutation >= 90 on effects
- Standing gates: `npm run ci:full` (unit, property, mutation, Playwright desktop + mobile + perf), wiki drift test,
  `tools/test-build.sh` link verified by e2e and sent to the producer.

## Wiki impact

- Pages: tags.md, effects.md (new); structures/*.md (14, generated effect text)

## Assets

Procedural tag icons (`icon.tag.<tag>`), neighbour highlight ring.

## Questions

Gaps in the logic of this intent. The lead agent asks the producer **in chat** (the project thread), each with
a proposal, and records every answer here with its date; this table is the record. Unanswered rows say `OPEN`;
no specs are agreed and no plan is made while any remain.

| # | Question (with proposal) | Answer (date) |
| --- | --- | --- |
| 1 | Rules text on cards and wiki generated from the effect data only, never hand-written? Proposal: Yes, so the game and wiki can never disagree. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |
| 2 | While dragging, preview the buffs given and received on every hex? Proposal: Yes, on the hex under the finger plus its neighbours. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |
| 3 | Stacking: the same buff from two sources adds up, and percentage buffs add before they multiply? Proposal: Yes. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |

## Decisions log

- 2026-12-04: intent rewritten for the Battlegrounds-style redesign (the territory-war draft of 2026-12-03 is discarded);
  questions asked in chat in one batch.
- 2026-12-04: questions answered (Andrei accepted every proposal with "start implementing"); status agreed.
- 2026-12-04: shipped: specs agreed and plan done. Timer and trigger shapes move to 0.10.0 with statuses, because they need combat events. Shieldwall's Armor moves to the flat Armor scale (+2/4/6).
