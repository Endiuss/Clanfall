# Intent: v0.1.0 Testable client

- Version: 0.1.0
- Kind: feature
- Date: 2026-12-03
- Status: shipped
- Approver: the producer (Andrei)

Written retroactively on 2026-12-03, when the intent rule was introduced. Shipped and tagged `v0.1.0` the same day.

## Ticket

Make the game client testable end to end by agents and keep it correct while it grows. The client exposes
a debug API (`window.__game`, on the dev server or with `?debug=1`) to read state and drive turns, accepts
`?seed=` to fix the map, and has a `data-testid` on every HUD field and control. Players get a minimal job
panel (+/- per job), see why an order was refused in the HUD, and see the game version. The board stops
leaking memory: tiles are created once and redrawn instead of rebuilt each render (about 150 KB per turn before).
A game e2e suite covers it on desktop (mouse) and mobile (touch): smoke, input, debug API, visual
baselines, performance, and a 12-turn full-match playthrough on two seeds whose order log replays to the
same hash.

The agent tooling shipped with it (Chrome DevTools MCP, e2e step in local CI and the pre-push hook,
`verify-client` skill) is harness and is recorded in harness 1.0.0.

## Why

Every later version needs a real-browser check that the game still works and still replays.

## Scope

- Client: debug API, seed parameter, test ids, job +/- panel, refusal reasons, version label, leak fix.
- Game tests: `e2e/` specs and support, `playwright.config.ts`, visual baselines.

## Out of scope

- New rules or content; map changes (0.3.0).

## Wiki impact

- Wiki impact: none, because the wiki did not exist yet (created in 0.2.0); no rule or content changed.

## Acceptance criteria

1. e2e green on desktop and mobile, including the playthrough replay hash on two seeds.
2. Heap stays flat over 12 turns (perf spec).
3. Refused orders show their reason in the HUD.

## Tests and gates

- Result: 35 unit/property tests, 40 e2e, mutation 94.8% (2026-12-03).

## Assets

None.

## Questions

Gaps in the logic of this intent. The lead agent asks the producer **in chat** (the project thread), each with
a proposal, and records every answer here with its date; this table is the record. Unanswered rows say `OPEN`;
no specs are agreed and no plan is made while any remain.

| # | Question (with proposal) | Answer (date) |
| --- | --- | --- |

None were asked: the version predates the intent rule.

## Decisions log

- 2026-12-03: shipped; intent written afterwards; harness half moved to harness 1.0.0.
