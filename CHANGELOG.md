# Changelog

Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versions: `0.MINOR.PATCH` until launch
(see `docs/PLAN.md` for the version model). Each MINOR is one shippable feature; tags are `vX.Y.Z` on `main`.

## [Unreleased]

## [0.1.0] - 2026-12-03
- Agent e2e testing: Playwright desktop + mobile (mouse, touch, visual regression), CDP diagnostics (console, traces, FPS, memory, network, CPU throttling), window.__game debug API, data-testid HUD hooks, scripted full-match playthrough in local CI, verify-client agent skill

## [0.0.0] - 2026-12-03
- Initial setup: npm workspaces with `@clanfall/core` (deterministic sim), `@clanfall/client` (Vite + PixiJS v8), `@clanfall/server` (async turn broker stub).
- Seeded RNG, 6x6 map, jobs economy, territory claims, simultaneous turn resolution.
- Vitest unit + fast-check property tests, Stryker mutation testing, local CI and git hooks.
- AI agent team: AGENTS.md, CLAUDE.md, role skills under `.claude/skills/`.
- CodeRabbit config: drafts skipped, reviews on ready-for-review.
