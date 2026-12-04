# Intent: v0.22.0 Content wave 2: omens and Shapeshift

- Version: 0.22.0
- Kind: feature
- Date: 2026-12-04
- Status: agreed
- Approver: the producer (Andrei)
- Test build: http://localhost:4300/v0.22.0/ (live once `tools/test-build.sh` has run)
- Design target: `docs/design/GAMEPLAY.md` (redesign of 2026-12-04, Battlegrounds-style auto-battler)

Status moves draft -> questions-open -> agreed -> shipped. The version folder holds three files: this intent (what
and why), `specs.md` (how) and `plan.md` (the work, derived from the two). Code starts only when the plan is `ready`.
Every change to this file after `agreed` adds a dated line to the decisions log.

## Ticket

The omen pool reaches launch size: about 30 omens per patron and 8 neutral Boons. Skarn gains Shapeshift Rites:
pick a structure, it becomes a random structure one rarity higher (seeded), optionally Bound to its hex so it
cannot be moved. A Tier IV Rite shapeshifts the whole settlement.

## Why

Draft variety and a high-risk patron.

## Scope

- Catalog: about 70 omens
- Core: Shapeshift and Bind

## Out of scope

- Nothing beyond the scope above.

## Acceptance criteria

1. Every omen has a test and page.
2. Shapeshift never produces a clan structure of another clan.

## Tests and gates

- Tests: effect test per omen, Shapeshift determinism and rarity rules
- Extra gates: balance lab thresholds
- Standing gates: `npm run ci:full` (unit, property, mutation, Playwright desktop + mobile + perf), wiki drift test,
  `tools/test-build.sh` link verified by e2e and sent to the producer.

## Wiki impact

- Pages: omens/*.md (about 70 new); shapeshift.md (new)

## Assets

Placeholder omen illustrations (procedural).

## Questions

Gaps in the logic of this intent. The lead agent asks the producer **in chat** (the project thread), each with
a proposal, and records every answer here with its date; this table is the record. Unanswered rows say `OPEN`;
no specs are agreed and no plan is made while any remain.

| # | Question (with proposal) | Answer (date) |
| --- | --- | --- |
| 1 | Omen pool size at launch about 30 per patron and 8 neutral? Proposal: Yes. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |

## Decisions log

- 2026-12-04: intent rewritten for the Battlegrounds-style redesign (the territory-war draft of 2026-12-03 is discarded);
  questions asked in chat in one batch.
- 2026-12-04: questions answered (Andrei accepted every proposal with "start implementing"); status agreed.
