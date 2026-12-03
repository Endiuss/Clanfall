# Intent: v0.13.0 Incremental progression

- Version: 0.13.0
- Kind: feature
- Date: 2026-12-03
- Status: draft
- Approver: the producer (Andrei)

Draft from the roadmap (`docs/PLAN.md`). Before work starts, the lead agent expands the ticket, lists the gaps
in its logic as `OPEN` questions, asks the producer, records the dated answers and sets Status to `agreed`.

## Ticket

Incremental progression: real-time ticks accrue between turns (capped), "while you were away" summary, idle caps by Storehouse

Design target: `docs/design/GAMEPLAY.md`.

## Scope

- To expand before questions are asked.

## Out of scope

- To expand.

## Wiki impact

- Pages: idle economy

## Acceptance criteria

1. Incremental progression: real-time ticks accrue between turns (capped), "while you were away" summary, idle caps by Storehouse

## Tests and gates

- Tests: tick-cap property, offline accrual equals online accrual
- Extra gates: e2e: reload mid-turn shows summary

## Assets

summary panel

## Questions

Gaps in the logic of this intent. The lead agent asks the producer **in chat** (the project thread), each with
a proposal, and records every answer here with its date; this table is the record. Unanswered rows say `OPEN`;
no specs are agreed and no plan is made while any remain.

| # | Question (with proposal) | Answer (date) |
| --- | --- | --- |

## Decisions log

- 2026-12-03: draft created from the roadmap row.
