# Intent: v0.8.1 vertical-shop

- Version: 0.8.1
- Kind: fix
- Date: 2026-12-04
- Status: draft
- Approver: the producer (Andrei)
- Test build: http://localhost:4300/v0.8.1/ (live once `tools/test-build.sh` has run)

Status moves draft -> questions-open -> agreed -> shipped. With `specs.md` (how) and `plan.md` (the work, derived
from the two). The fix is written only when the plan is `ready`.

## Ticket

The shop is a column on the right that shows all four cards, Reroll and Lock whole, with no scroll bar

What should happen, in player terms, that does not happen today.

## Symptom and reproduction

Seed, order log or replay fixture, steps, screenshot. What was seen versus what was expected.

## Expected behaviour

The rule as it should work, with numbers from `RULES` where they matter.

## Out of scope

Related problems this fix deliberately does not touch (each gets its own patch).

## Wiki impact

Every version that changes anything a player can see or feel (rules, content, numbers, UI, behaviour) updates
the wiki: change `packages/core/src/catalog.ts` or the generator, run `npm run wiki`, commit `docs/wiki/`.
List the pages here. Only if nothing in the game changes for players, replace the list with one line:
`- Wiki impact: none, because <reason>`. The version gate refuses a version with neither.

- Pages:

## Acceptance criteria

1. A regression test that fails on `main` and passes on this branch.
2. 

## Questions

Gaps in the logic of this intent. The lead agent asks the producer **in chat** (the project thread), each with
a proposal, and records every answer here with its date; this table is the record. Unanswered rows say `OPEN`;
no specs are agreed and no plan is made while any remain.

| # | Question (with proposal) | Answer (date) |
| --- | --- | --- |

## Decisions log

- 2026-12-04: intent created.
