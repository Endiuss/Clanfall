# Intent: v0.18.0 Combat and capture

- Version: 0.18.0
- Kind: feature
- Date: 2026-12-03
- Status: draft
- Approver: the producer (Andrei)

Draft from the roadmap (`docs/PLAN.md`). Before work starts, the lead agent expands the ticket, lists the gaps
in its logic as `OPEN` questions, asks the producer, records the dated answers and sets Status to `agreed`.

## Ticket

Combat and capture: simultaneous deterministic rounds, modifiers, retreat, capture, battle report with replay

Design target: `docs/design/GAMEPLAY.md`.

## Scope

- To expand before questions are asked.

## Out of scope

- To expand.

## Wiki impact

- Pages: combat formula page

## Acceptance criteria

1. Combat and capture: simultaneous deterministic rounds, modifiers, retreat, capture, battle report with replay

## Tests and gates

- Tests: combat table tests, property: losses <= army, symmetric inputs give symmetric results
- Extra gates: adversarial review of combat, mutation >= 90 on the combat module

## Assets

hit/death placeholder VFX

## Open questions

| # | Question | Answer (date) |
| --- | --- | --- |

## Decisions log

- 2026-12-03: draft created from the roadmap row.
