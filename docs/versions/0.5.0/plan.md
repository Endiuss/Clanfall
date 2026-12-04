# Plan: v0.5.0 Battle simulator v1

- Version: 0.5.0
- Date: 2026-12-04
- Status: done
- Derived from: intent.md, specs.md

## Lanes

| Lane | Role | Owns (paths) | Depends on |
| --- | --- | --- | --- |
| battle | core + tools + wiki + e2e | `packages/core/src/battle`, `packages/core/src/rules.ts`, `packages/core/test`, `tools/battle*.ts`, `apps/client/src/debug*.ts`, `e2e/battle.spec.ts`, `docs/wiki` | 0.4.0 |

One lane. The simulator was drafted while 0.4.0 ran its full CI, then landed on its own branch once 0.4.0 was tagged.

## Steps

1. `RULES.battle` numbers, unit catalog, simulator, hash.
2. Unit, property and golden tests; board fixtures and golden table from `tools/battle-fixtures.ts`.
3. `tools/battle.ts` CLI and `npm run battle`.
4. Debug API `battle`; e2e compares browser, Node CLI and the golden table.
5. Wiki: battle, units, Rising Frost.

## Verification

- `npm run ci:full` green (tests, mutation, e2e).
- `npm run wiki` run and the wiki pages from the specs updated.
- `tools/test-build.sh` green; link http://localhost:4300/v0.5.0/ sent to the producer with what to try.

## Merge order

Fast-forward `feat/v0.5.0-battle-sim` into `main`, tag `v0.5.0`.

## Risks and rollback

Revert the merge; nothing else reads battles yet.
