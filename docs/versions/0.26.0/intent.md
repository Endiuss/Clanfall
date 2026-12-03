# Intent: v0.26.0 Matchmaking and ranking

- Version: 0.26.0
- Kind: feature
- Date: 2026-12-03
- Status: draft
- Approver: the producer (Andrei)

Draft from the roadmap (`docs/PLAN.md`). Before work starts, the lead agent expands the ticket, lists the gaps
in its logic as `OPEN` questions, asks the producer, records the dated answers and sets Status to `agreed`.

## Ticket

Matchmaking and ranking: Elo queue, match history, profiles, "your turn" email and web push

Design target: `docs/design/GAMEPLAY.md`.

## Scope

- To expand before questions are asked.

## Out of scope

- To expand.

## Wiki impact

- Pages: ranked play

## Acceptance criteria

1. Matchmaking and ranking: Elo queue, match history, profiles, "your turn" email and web push

## Tests and gates

- Tests: Elo math tests, queue fairness property
- Extra gates: server load test (100 concurrent matches)

## Assets

rank badges

## Questions

Gaps in the logic of this intent. The lead agent asks the producer **in chat** (the project thread), each with
a proposal, and records every answer here with its date; this table is the record. Unanswered rows say `OPEN`;
no specs are agreed and no plan is made while any remain.

| # | Question (with proposal) | Answer (date) |
| --- | --- | --- |

## Decisions log

- 2026-12-03: draft created from the roadmap row.
