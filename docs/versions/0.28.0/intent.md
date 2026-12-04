# Intent: v0.28.0 Mobile hardening

- Version: 0.28.0
- Kind: feature
- Date: 2026-12-04
- Status: agreed
- Approver: the producer (Andrei)
- Test build: http://localhost:4300/v0.28.0/ (live once `tools/test-build.sh` has run)
- Design target: `docs/design/GAMEPLAY.md` (redesign of 2026-12-04, Battlegrounds-style auto-battler)

Status moves draft -> questions-open -> agreed -> shipped. The version folder holds three files: this intent (what
and why), `specs.md` (how) and `plan.md` (the work, derived from the two). Code starts only when the plan is `ready`.
Every change to this file after `agreed` adds a dated line to the decisions log.

## Ticket

The game feels native on phones: installable as a PWA, portrait-first layout with thumb-reach trays, a low-end
profile that lowers effects and uses @1x art, and perf budgets enforced before every push.

## Why

Most sessions will be on phones.

## Scope

- Client: PWA manifest and service worker, layout, quality profiles

## Out of scope

- Native store apps

## Acceptance criteria

1. Perf budgets pass on the throttled profile.
2. Install and offline shell work.

## Tests and gates

- Tests: device profile tests
- Extra gates: perf budget on throttled mobile in pre-push
- Standing gates: `npm run ci:full` (unit, property, mutation, Playwright desktop + mobile + perf), wiki drift test,
  `tools/test-build.sh` link verified by e2e and sent to the producer.

## Wiki impact

- Pages: settings.md (new)

## Assets

@1x atlases, app icons.

## Questions

Gaps in the logic of this intent. The lead agent asks the producer **in chat** (the project thread), each with
a proposal, and records every answer here with its date; this table is the record. Unanswered rows say `OPEN`;
no specs are agreed and no plan is made while any remain.

| # | Question (with proposal) | Answer (date) |
| --- | --- | --- |
| 1 | Phones: portrait only, desktop: landscape? Proposal: Yes. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |

## Decisions log

- 2026-12-04: intent rewritten for the Battlegrounds-style redesign (the territory-war draft of 2026-12-03 is discarded);
  questions asked in chat in one batch.
- 2026-12-04: questions answered (Andrei accepted every proposal with "start implementing"); status agreed.
