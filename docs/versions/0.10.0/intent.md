# Intent: v0.10.0 Combat stats and status effects

- Version: 0.10.0
- Kind: feature
- Date: 2026-12-04
- Status: agreed
- Approver: the producer (Andrei)
- Test build: http://localhost:4300/v0.10.0/ (live once `tools/test-build.sh` has run)
- Design target: `docs/design/GAMEPLAY.md` (redesign of 2026-12-04, Battlegrounds-style auto-battler)

Status moves draft -> questions-open -> agreed -> shipped. The version folder holds three files: this intent (what
and why), `specs.md` (how) and `plan.md` (the work, derived from the two). Code starts only when the plan is `ready`.
Every change to this file after `agreed` adds a dated line to the decisions log.

## Ticket

Battles gain depth. The simulator supports Crit (seeded chance, double damage), Cleave (50% splash within 2
battle hexes), Burn (stacks dealt each second, Armor applies, loses a stack per second), Poison (stacks, ignores
Armor, reduced by healing received), Chill (3% slow per stack, max 60%, decays), Regen, Mending, Thorns, Ward,
Haste and Rise (stand up once at half Health). Effects and omens can grant all of them. The viewer shows status
icons over units and tints for Burn, Poison and Chill.

## Why

Status effects create the counters (Cleave vs swarms, Poison vs Armor) that make builds differ.

## Scope

- Core: status model and resolution order per tick
- Client: icons, tints, results screen lists status damage

## Out of scope

- New content using them (waves in 0.21.0, 0.22.0)

## Acceptance criteria

1. Each status has a rules-table test and a golden battle.
2. Resolution order per tick is documented in specs and fixed by tests.
3. The viewer shows every active status on desktop and mobile.

## Tests and gates

- Tests: one rules table test per status, properties: DoTs end, Ward blocks exactly n hits, Rise once, seeded crits reproducible
- Extra gates: mutation >= 90 on battle; golden battles re-baselined with a reviewed diff
- Standing gates: `npm run ci:full` (unit, property, mutation, Playwright desktop + mobile + perf), wiki drift test,
  `tools/test-build.sh` link verified by e2e and sent to the producer.

## Wiki impact

- Pages: status-effects.md and one page per status (new); units.md (updated)

## Assets

Procedural status icons (`icon.status.<name>`), unit tints.

## Questions

Gaps in the logic of this intent. The lead agent asks the producer **in chat** (the project thread), each with
a proposal, and records every answer here with its date; this table is the record. Unanswered rows say `OPEN`;
no specs are agreed and no plan is made while any remain.

| # | Question (with proposal) | Answer (date) |
| --- | --- | --- |
| 1 | Chill as a slow: 3% action and move speed per stack, at most 60%, losing 1 stack per second? Proposal: Yes. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |
| 2 | Poison: healing received removes Poison equal to half the healing? Proposal: Yes; Regen does not cleanse. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |
| 3 | Crit: double damage, crit chance capped at 100%, extra Crit has no further effect? Proposal: Yes. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |

## Decisions log

- 2026-12-04: intent rewritten for the Battlegrounds-style redesign (the territory-war draft of 2026-12-03 is discarded);
  questions asked in chat in one batch.
- 2026-12-04: questions answered (Andrei accepted every proposal with "start implementing"); status agreed.
