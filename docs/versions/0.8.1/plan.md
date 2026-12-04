# Plan: v0.8.1 Vertical shop

- Version: 0.8.1
- Date: 2026-12-04
- Status: done
- Derived from: intent.md, specs.md

## Lanes

| Lane | Role | Owns (paths) | Depends on |
| --- | --- | --- | --- |
| layout | client + e2e + wiki | `apps/client`, `e2e`, `tools/wiki-content.ts`, `docs/wiki` | 0.8.0 |

## Steps

1. Failing test first: `e2e/layout.spec.ts`.
2. CSS column, camera fit with a right reserve, card meta split, drag cancel by rectangle.
3. Visual baselines; wiki lines.

## Verification

- `npm run ci:full` green (tests, mutation, e2e).
- `npm run wiki` run and the wiki pages from the specs updated.
- `tools/test-build.sh` green; link http://localhost:4300/v0.8.1/ sent to the producer with what to try.

## Merge order

Fast-forward `fix/v0.8.1-vertical-shop` into `main`, tag `v0.8.1`.

## Risks and rollback

Revert the merge; the bottom strip returns.
