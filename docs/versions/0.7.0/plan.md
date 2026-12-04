# Plan: v0.7.0 Shop, rerolls, lock and merging

- Version: 0.7.0
- Date: 2026-12-04
- Status: done
- Derived from: intent.md, specs.md

## Lanes

| Lane | Role | Owns (paths) | Depends on |
| --- | --- | --- | --- |
| shop | core + client + e2e + wiki | `packages/core`, `apps/client`, `tools`, `e2e`, `docs/wiki` | 0.6.0 |

## Steps

1. Core: shop stream, odds, reroll ladder, lock, slot buys, merge rules, six Uncommons, level scaling; fixtures rebuilt through the shop.
2. Client: shop tray (reroll, lock, 4 cards, merge badge, Sold), tap-to-merge with pulse, rarity rims.
3. Tests: shop units and properties, balance smoke; e2e helpers find seeds by offer; new shop spec; visual baselines.
4. Wiki: shop page, level tables, incomes.

## Verification

- `npm run ci:full` green (tests, mutation, e2e).
- `npm run wiki` run and the wiki pages from the specs updated.
- `tools/test-build.sh` green; link http://localhost:4300/v0.7.0/ sent to the producer with what to try.

## Merge order

Fast-forward `feat/v0.7.0-shop` into `main`, tag `v0.7.0`.

## Risks and rollback

Revert the merge; saved runs do not exist yet (0.15.0), so the state change needs no migration.
