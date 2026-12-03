# Intent: v0.5.0 Fog of war and scouting

- Version: 0.5.0
- Kind: feature
- Date: 2026-12-03
- Status: draft
- Approver: the producer (Andrei)

Draft from the roadmap (`docs/PLAN.md`). Before work starts, the lead agent expands the ticket, lists the gaps
in its logic as `OPEN` questions, asks the producer, records the dated answers and sets Status to `agreed`.

## Ticket

Fog of war and scouting: per-clan vision, explored memory, Scout job revealing one holding per scout per turn, `visibleState(state, clan)`; client renders only visible state

Design target: `docs/design/GAMEPLAY.md`.

## Scope

- To expand before questions are asked.

## Out of scope

- To expand.

## Wiki impact

- Pages: fog and scouting, Scout

## Acceptance criteria

1. Fog of war and scouting: per-clan vision, explored memory, Scout job revealing one holding per scout per turn, `visibleState(state, clan)`; client renders only visible state

## Tests and gates

- Tests: property: visibleState never leaks hidden owners/armies; scouting is deterministic
- Extra gates: server never serializes full state (test on API)

## Assets

fog cloud edge sprites (procedural)

## Open questions

| # | Question | Answer (date) |
| --- | --- | --- |

## Decisions log

- 2026-12-03: draft created from the roadmap row.
