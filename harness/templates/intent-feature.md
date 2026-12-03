# Intent: v{{VERSION}} {{TITLE}}

- Version: {{VERSION}}
- Kind: feature
- Date: {{DATE}}
- Status: draft
- Approver: the producer (Andrei)
- Test build: http://localhost:4300/v{{VERSION}}/ (live once `tools/test-build.sh` has run)

Status moves draft -> questions-open -> agreed -> shipped. Code for this version starts only at `agreed`.
Every change to this file after `agreed` adds a dated line to the decisions log.

## Ticket

The full description of the version: what the player can do afterwards that they could not before,
and how it works, in enough detail that two agents would build the same thing.

## Why

The player or business value, and which part of `docs/design/GAMEPLAY.md` this moves toward.

## Scope

- 

## Out of scope

- 

## Acceptance criteria

1. 

## Tests and gates

- Tests:
- Extra gates:

## Wiki impact

Every version that changes anything a player can see or feel (rules, content, numbers, UI, behaviour) updates
the wiki: change `packages/core/src/catalog.ts` or the generator, run `npm run wiki`, commit `docs/wiki/`.
List the pages here. Only if nothing in the game changes for players, replace the list with one line:
`- Wiki impact: none, because <reason>`. The version gate refuses a version with neither.

- Pages:

## Assets

Assets shipped, placeholder or final.

## Open questions

Gaps in the logic, asked to the producer before coding. Unanswered rows say `OPEN`; `tools/pr-ready.sh` refuses while any remain.

| # | Question | Answer (date) |
| --- | --- | --- |

## Decisions log

- {{DATE}}: intent created.
