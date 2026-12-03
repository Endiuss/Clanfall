# Intent: v{{VERSION}} {{TITLE}}

- Version: {{VERSION}}
- Kind: fix
- Date: {{DATE}}
- Status: draft
- Approver: the producer (Andrei)
- Test build: http://localhost:4300/v{{VERSION}}/ (live once `tools/test-build.sh` has run)

Status moves draft -> questions-open -> agreed -> shipped. The fix is written only at `agreed`.

## Ticket

{{INTENT}}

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

## Open questions

Unanswered rows say `OPEN`; `tools/pr-ready.sh` refuses while any remain.

| # | Question | Answer (date) |
| --- | --- | --- |

## Decisions log

- {{DATE}}: intent created.
