# Plan: v0.3.0 Settlement board

- Version: 0.3.0
- Date: 2026-12-04
- Status: done
- Derived from: intent.md, specs.md

## Lanes

| Lane | Role | Owns (paths) | Depends on |
| --- | --- | --- | --- |
| board | core + client + wiki + e2e | `packages/core`, `apps/client`, `apps/server`, `tools/*.ts`, `e2e`, `docs/wiki` | 0.2.0 |

One lane: later versions build on this board, so nothing ran in parallel.

## Steps

1. Core: hex math and tests; board generator with property tests and golden board; run; catalog; remove the prototype.
2. Server stub and its test; replay tool and fixture; wiki generator and pages.
3. Client: board view, camera and pointer input, inspect panel, HUD, debug API.
4. e2e rewritten for the board; visual baselines regenerated and reviewed.

## Verification

- `npm run ci:full` green (tests, mutation, e2e).
- `npm run wiki` run and the wiki pages from the specs updated.
- `tools/test-build.sh` green; link http://localhost:4300/v0.3.0/ sent to the producer with what to try.

## Merge order

Lands on `main` after 0.2.0.

## Risks and rollback

Rollback is the previous tag (v0.2.0).
