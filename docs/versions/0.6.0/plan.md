# Plan: v0.6.0 Battle viewer

- Version: 0.6.0
- Date: 2026-12-04
- Status: done
- Derived from: intent.md, specs.md

## Lanes

| Lane | Role | Owns (paths) | Depends on |
| --- | --- | --- | --- |
| viewer | client + e2e + wiki | `apps/client`, `packages/core/src/battle/training.ts`, `e2e`, `docs/wiki` | 0.5.0 (`createBattle`) |

The view and controller were drafted while 0.5.0 ran its full CI.

## Steps

1. Core: training opponent and battle seed.
2. Client: battlefield view, battle mode controller with pure state machine, HUD Fight, battle bar, results.
3. Tests: state machine units; viewer e2e; visual baselines; battle perf with 44 units.
4. Wiki: watching a battle.

## Verification

- `npm run ci:full` green (tests, mutation, e2e).
- `npm run wiki` run and the wiki pages from the specs updated.
- `tools/test-build.sh` green; link http://localhost:4300/v0.6.0/ sent to the producer with what to try.

## Merge order

Fast-forward `feat/v0.6.0-battle-viewer` into `main`, tag `v0.6.0`.

## Risks and rollback

Revert the merge; the settlement does not depend on the viewer.
