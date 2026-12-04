# Plan: v0.9.0 Tags and the effect DSL

- Version: 0.9.0
- Date: 2026-12-04
- Status: done
- Derived from: intent.md, specs.md

## Lanes

| Lane | Role | Owns (paths) | Depends on |
| --- | --- | --- | --- |
| effects | core + client + e2e + wiki | `packages/core`, `apps/client`, `e2e`, `tools/wiki-content.ts`, `docs/wiki` | 0.8.1 |

The core was drafted in a lane while 0.8.x ran CI, then moved onto `feat/v0.9.0-effects`.

## Steps

1. Core: effect types, resolver, generated text, effects data for all 14 structures, battle and income pipelines, structure age.
2. Core: `withPlacement`, `placementPreview`, `effectSummary`, `previewText`.
3. Wiki: effects and tags pages, generated level tables.
4. Client: inspect Gives and Gets, drag preview overlay, tag chips, debug `preview` and `fightUnits`.
5. Tests: effects unit and property tests, battle updates, e2e effects spec, visual baselines.

## Verification

- `npm run ci:full` green (tests, mutation, e2e).
- `npm run wiki` run and the wiki pages from the specs updated.
- `tools/test-build.sh` green; link http://localhost:4300/v0.9.0/ sent to the producer with what to try.

## Merge order

Fast-forward `feat/v0.9.0-effects` into `main`, tag `v0.9.0`.

## Risks and rollback

Revert the merge. Saved 0.9.0 runs still load in 0.8.x, because structure `age` is optional.
