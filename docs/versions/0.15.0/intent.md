# Intent: v0.15.0 Persistence and replays

- Version: 0.15.0
- Kind: feature
- Date: 2026-12-03
- Status: draft
- Approver: the producer (Andrei)

Draft from the roadmap (`docs/PLAN.md`). Before work starts, the lead agent expands the ticket, lists the gaps
in its logic as `OPEN` questions, asks the producer, records the dated answers and sets Status to `agreed`.

## Ticket

Persistence and replays: Postgres (Docker locally), forward-only migrations, replay endpoint, `rulesVersion` per match

Design target: `docs/design/GAMEPLAY.md`.

## Scope

- To expand before questions are asked.

## Out of scope

- To expand.

## Wiki impact

- Pages: replays

## Acceptance criteria

1. Persistence and replays: Postgres (Docker locally), forward-only migrations, replay endpoint, `rulesVersion` per match

## Tests and gates

- Tests: migration tests, replay equality across restart
- Extra gates: adversarial review of persistence

## Assets

none

## Questions

Gaps in the logic of this intent. The lead agent asks the producer **in chat** (the project thread), each with
a proposal, and records every answer here with its date; this table is the record. Unanswered rows say `OPEN`;
no specs are agreed and no plan is made while any remain.

| # | Question (with proposal) | Answer (date) |
| --- | --- | --- |

## Decisions log

- 2026-12-03: draft created from the roadmap row.
