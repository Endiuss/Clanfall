# Intent: v0.21.0 Content wave 1: rare sites and monsters

- Version: 0.21.0
- Kind: feature
- Date: 2026-12-04
- Status: agreed
- Approver: the producer (Andrei)
- Test build: http://localhost:4300/v0.21.0/ (live once `tools/test-build.sh` has run)
- Design target: `docs/design/GAMEPLAY.md` (redesign of 2026-12-04, Battlegrounds-style auto-battler)

Status moves draft -> questions-open -> agreed -> shipped. The version folder holds three files: this intent (what
and why), `specs.md` (how) and `plan.md` (the work, derived from the two). Code starts only when the plan is `ready`.
Every change to this file after `agreed` adds a dated line to the decisions log.

## Ticket

The shop's upper rarities fill up. New Rare, Epic and Legendary structures: Arcane sites that send one or two
big monsters (for example a Barrow Mound sending Barrow-wights, a Wyrm Roost sending a wyrm), Sacred structures
with battle timers (a Storm Bell, a Weirwood), and hubs with strong conditions (tile or feature). All names and
numbers original; each is checked against the knowledge base list for accidental copies.

## Why

Late-run power and variety.

## Scope

- Catalog: 16 structures and their units
- Raids: Harvest and Frostmoon boards use them

## Out of scope

- Omen expansion (0.22.0)

## Acceptance criteria

1. Every structure has an effect test, golden battle and wiki page.
2. Balance gate green.

## Tests and gates

- Tests: effect test per structure, golden battles for each monster
- Extra gates: balance lab thresholds
- Standing gates: `npm run ci:full` (unit, property, mutation, Playwright desktop + mobile + perf), wiki drift test,
  `tools/test-build.sh` link verified by e2e and sent to the producer.

## Wiki impact

- Pages: structures/*.md (16 new); units.md (monsters)

## Assets

Procedural placeholders; final art in 0.24.0 and 0.25.0.

## Questions

Gaps in the logic of this intent. The lead agent asks the producer **in chat** (the project thread), each with
a proposal, and records every answer here with its date; this table is the record. Unanswered rows say `OPEN`;
no specs are agreed and no plan is made while any remain.

| # | Question (with proposal) | Answer (date) |
| --- | --- | --- |
| 1 | Wave size 16 (6 Rare, 6 Epic, 4 Legendary), each run seeing all rarities by Frostmoon? Proposal: Yes. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |

## Decisions log

- 2026-12-04: intent rewritten for the Battlegrounds-style redesign (the territory-war draft of 2026-12-03 is discarded);
  questions asked in chat in one batch.
- 2026-12-04: questions answered (Andrei accepted every proposal with "start implementing"); status agreed.
