# Changelog

Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versions: `0.MINOR.PATCH` until launch
(see `docs/PLAN.md` for the version model). Each MINOR is one shippable feature; tags are `vX.Y.Z` on `main`.

## [Unreleased]

## [0.1.1] - 2026-12-03
- Fix: The game always shows the version it is actually running; a dev server left running across a version bump showed the old version.
  - Symptom: TODO
  - Cause: TODO
  - Change: TODO
  - Test: TODO
  - Risk: TODO

## [0.1.0] - 2026-12-03
- Agent e2e testing. Playwright suite in `e2e/` on desktop (1280x720, mouse) and mobile (Pixel 7, touch): smoke, input, debug API, visual regression baselines, and a scripted 12-turn full-match playthrough on two seeds whose order log replays to the same hash in `tools/replay.ts`.
- CDP diagnostics (`e2e/support/cdp.ts`, `e2e/perf.spec.ts`): console/page-error guard on every test, FPS, heap and DOM counters, network totals, 4x CPU + slow 4G throttling, Chrome traces in `reports/e2e/`.
- Chrome DevTools MCP server (`chrome-devtools-mcp` 1.15.0) in `.mcp.json` for interactive agent debugging.
- Client: `window.__game` debug API (dev server, or `?debug=1`), `?seed=` URL param, `data-testid` on every HUD field and control, a minimal job +/- panel, refusal reasons in the HUD, version label from `package.json`.
- Fix: the board was rebuilt on every render and leaked about 150 KB of heap per turn; tiles are now created once and redrawn.
- Local CI: `local-ci.sh --e2e` runs the suite on the built bundle; `ci:full` and the pre-push hook include it. GitHub Actions unchanged.
- `verify-client` agent skill; AGENTS.md, PLAN.md (roadmap moves up one version) and role skills point to it.

## [0.0.0] - 2026-12-03
- Initial setup: npm workspaces with `@clanfall/core` (deterministic sim), `@clanfall/client` (Vite + PixiJS v8), `@clanfall/server` (async turn broker stub).
- Seeded RNG, 6x6 map, jobs economy, territory claims, simultaneous turn resolution.
- Vitest unit + fast-check property tests, Stryker mutation testing, local CI and git hooks.
- AI agent team: AGENTS.md, CLAUDE.md, role skills under `.claude/skills/`.
- CodeRabbit config: drafts skipped, reviews on ready-for-review.
