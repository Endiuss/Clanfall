# Plan: v0.8.0 A complete run against bots

- Version: 0.8.0
- Date: 2026-12-04
- Status: done
- Derived from: intent.md, specs.md

## Lanes

| Lane | Role | Owns (paths) | Depends on |
| --- | --- | --- | --- |
| run | core + client + e2e + wiki | `packages/core`, `apps/client`, `e2e`, `tools/wiki-content.ts`, `docs/wiki` | 0.7.0 (shop) |

The bot, the run module and their tests were drafted while 0.7.0 ran its full CI.

## Steps

1. Core: run fields and rules, `advanceRound`, `fight` in `game.ts`, simple bot, best structure.
2. Client: HUD record, Fight applies the battle, Last Stand banner, end screen, New run, save and resume.
3. Tests: run and bot units; run e2e spec; specs moved from Next round to Fight; visual baselines.
4. Wiki: run page, rounds and battle pages.

## Verification

- `npm run ci:full` green (tests, mutation, e2e).
- `npm run wiki` run and the wiki pages from the specs updated.
- `tools/test-build.sh` green; link http://localhost:4300/v0.8.0/ sent to the producer with what to try.

## Merge order

Fast-forward `feat/v0.8.0-full-run` into `main`, tag `v0.8.0`.

## Risks and rollback

Revert the merge; saved runs from 0.8.0 would then fail to load and a new run starts (the loader ignores bad saves).
