# Intent: v0.14.0 Async PVP v1

- Version: 0.14.0
- Kind: feature
- Date: 2026-12-03
- Status: draft
- Approver: the producer (Andrei)

Draft from the roadmap (`docs/PLAN.md`). Before work starts, the lead agent expands the ticket, lists the gaps
in its logic as `OPEN` questions, asks the producer, records the dated answers and sets Status to `agreed`.

## Ticket

Async PVP v1: guest accounts, create/join by link, server-authoritative turns, deadlines (24 h / 1 h blitz) with auto-pass, forfeit after 3 misses, conflicting claims both fail

Design target: `docs/design/GAMEPLAY.md`.

## Scope

- To expand before questions are asked.

## Out of scope

- To expand.

## Wiki impact

- Pages: async turn rules

## Acceptance criteria

1. Async PVP v1: guest accounts, create/join by link, server-authoritative turns, deadlines (24 h / 1 h blitz) with auto-pass, forfeit after 3 misses, conflicting claims both fail

## Tests and gates

- Tests: server statechart tests, two-browser e2e playthrough via API, deadline auto-pass
- Extra gates: statechart model of the match lifecycle checked against the server

## Assets

lobby and match-link UI

## Questions

Gaps in the logic of this intent. The lead agent asks the producer **in chat** (the project thread), each with
a proposal, and records every answer here with its date; this table is the record. Unanswered rows say `OPEN`;
no specs are agreed and no plan is made while any remain.

| # | Question (with proposal) | Answer (date) |
| --- | --- | --- |

## Decisions log

- 2026-12-03: draft created from the roadmap row.
