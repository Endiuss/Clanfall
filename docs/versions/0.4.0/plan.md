# Plan: v0.4.0 Structures, Kin and Silver

- Version: 0.4.0
- Date: 2026-12-04
- Status: done
- Derived from: intent.md, specs.md

## Lanes

| Lane | Role | Owns (paths) | Depends on |
| --- | --- | --- | --- |
| build | core + client + wiki + e2e | `packages/core`, `apps/client`, `tools/*.ts`, `e2e`, `docs/wiki` | 0.3.0 |

One lane: the client depends on the command layer, and both touch the same run state.

## Steps

1. Core: structure catalog, run state fields, commands with refusals, income; unit and property tests.
2. Replay tool, sample fixture, wiki pages.
3. Client: tokens, ghost, HUD, build tray with drag and tap-to-place, structure drag to move or sell, inspect actions,
   debug API `command`.
4. e2e: build spec, settlement playthrough, visual baseline.

## Verification

- `npm run ci:full` green (tests, mutation, e2e).
- `npm run wiki` run and the wiki pages from the specs updated.
- `tools/test-build.sh` green; link http://localhost:4300/v0.4.0/ sent to the producer with what to try.

## Merge order

Fast-forward `feat/v0.4.0-structures` into `main`, tag `v0.4.0`.

## Risks and rollback

Rollback is reverting the merge; no stored data exists yet (runs live in memory).
