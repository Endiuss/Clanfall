# Intent: v{{VERSION}} {{TITLE}}

- Version: {{VERSION}}
- Kind: feature
- Date: {{DATE}}
- Status: draft
- Approver: the producer (Andrei)
- Test build: http://localhost:4300/v{{VERSION}}/ (live once `tools/test-build.sh` has run)

Status moves draft -> questions-open -> agreed -> shipped. The version folder holds three files: this intent (what
and why), `specs.md` (how) and `plan.md` (the work, derived from the two). Code starts only when the plan is `ready`.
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

## Questions

Gaps in the logic of this intent. The lead agent asks the producer **in chat** (the project thread), each with
a proposal, and records every answer here with its date; this table is the record. Unanswered rows say `OPEN`;
no specs are agreed and no plan is made while any remain.

| # | Question (with proposal) | Answer (date) |
| --- | --- | --- |

## Decisions log

- {{DATE}}: intent created.
