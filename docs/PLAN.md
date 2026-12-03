# Clanfall development plan

Working title: **Clanfall**. An asynchronous 1v1 PVP strategy game with an incremental economy,
inspired by Northgard's PVP: clans expand across territories, assign villagers to jobs, survive
seasons and raid each other. Turns are asynchronous (each player submits orders whenever they like;
the turn resolves when both are in or the deadline passes) and the economy keeps ticking between turns.

All names, art and rules are original. We borrow the genre, not Northgard's IP.

Status: **v0.0.0**, initial setup. Owner of approvals: the producer (human). Everyone else is an AI agent.

## 1. Stack decision

The job spec fixes the stack: HTML5 + TypeScript, PixiJS and/or Phaser, Canvas/WebGL, Vite, Git,
Adobe Animate / TexturePacker / Spine assets, mobile-browser performance, backend API + analytics.

**Renderer: PixiJS v8, not Phaser.**
- The game logic lives in a deterministic package (`@clanfall/core`) that the server also runs. Phaser's
  scene, physics and loop would duplicate or fight that; Pixi is only a renderer, so the split stays clean.
- The game is UI- and map-heavy (territory board, HUD, panels), not physics-heavy. Phaser's main extras
  (arcade physics, tilemap collision) are unused.
- Pixi v8 has WebGPU with WebGL fallback, smaller bundles (tree-shaken, 168 KB gz today), first-class
  TexturePacker atlases in `Assets`, and an official Spine runtime (`@esotericsoftware/spine-pixi-v8`).
- Adobe Animate content comes in as exported sprite sheets packed by TexturePacker, which works the same in either engine.

Phaser stays an option for a self-contained minigame later; it would sit in its own `apps/` package.

| Layer | Choice |
| --- | --- |
| Client | Vite 8, TypeScript 7, PixiJS 8, pointer events (touch + mouse), DPR-aware resize |
| Simulation | `packages/core`: pure TS, seeded mulberry32 RNG, integer state, replayable from seed + order log |
| Backend | Node 22 + TypeScript, HTTP JSON API, in-memory store now, Postgres from 0.5.0 |
| Tests | Vitest (unit), fast-check (property), Stryker (mutation), Playwright e2e + CDP and the `verify-client` skill (real browser) |
| Assets | Adobe Animate exports + Spine, packed with TexturePacker, `@1x/@2x` |
| VCS / review | GitHub, draft PRs, CodeRabbit on ready-for-review only |

## 2. AI agent team

Each role is an agent with one skill in `.claude/skills/<role>/SKILL.md`, owned paths, and a gate it must pass.
The lead agent orchestrates with `ship-feature`. The human producer approves merges and releases.

| Role (skill) | Owns | Main tools | Gate |
| --- | --- | --- | --- |
| Lead / producer agent (`ship-feature`) | `docs/PLAN.md`, task split | `tools/new-feature.sh`, `tools/pr-draft.sh` | All role gates green before ready |
| Game design and economy (`economy-design`) | `core/src/rules.ts`, `docs/design/` | `tools/balance.ts` | No strategy wins > 70% |
| Core simulation (`core-sim`) | `packages/core` | Vitest, fast-check, Stryker, `tools/replay.ts` | Core mutation score >= 90 |
| Client rendering and game feel (`client-rendering`) | `apps/client` | PixiJS, DevTools profiler, verification skill | 60 FPS desktop, >= 30 FPS throttled mobile, bundle budget |
| Asset pipeline (`asset-pipeline`) | `assets/` | TexturePacker CLI, Spine export, Animate export | Texture memory budget |
| Async PVP backend and analytics (`pvp-backend`) | `apps/server` | replay tests, `/statechart`, `/interrogate` | Replay equality, validation at boundary |
| QA and mutation (`qa-mutation`) | tests, verification skills | pstack `/tdd`, `/blast-radius`, `/interrogate`, `/create-verification-skill`, Stryker | Every acceptance criterion has evidence |
| DevOps and release (`release-devops`) | `scripts/`, `.github/`, deploy | local CI, `make act`, `tools/release.sh` | Tag = CHANGELOG + green CI |
| Review liaison (`review-liaison`) | PR conversation | CodeRabbit, `coderabbit:code-review`, `coderabbit:autofix` | Zero unaddressed threads |

Parallelism rule: roles work in parallel inside one version, on one feature branch, each in its own paths.
When two roles must touch the same file, core-sim lands first and the others rebase.

## 3. Version model

- `VERSION` at repo root is the source of truth; `npm run version:check` keeps every `package.json` in sync.
- `0.MINOR.PATCH` until launch. **Each feature is one MINOR version** (0.1.0, 0.2.0, ...). Fixes and balance
  tweaks are PATCH versions (0.2.1). `1.0.0` is the public launch; after it, standard semver.
- Every version has a `CHANGELOG.md` section and a git tag `vX.Y.Z` on `main`, created after merge.
- The version gate fails a feature branch that does not bump above `main`.

## 4. Branch, PR and review flow

```
main ──●─────────────────────────●── tag v0.2.0 ──▶ deploy
        \                       /
         feat/v0.2.0-buildings ─●─●─●   (squash merge by the human)
           1. tools/new-feature.sh buildings "Buildings and population growth"
           2. role agents commit; pre-commit runs quick CI
           3. tools/pr-draft.sh  -> DRAFT PR (CodeRabbit ignores drafts; Actions do not run)
           4. QA tests the feature locally and posts evidence on the draft
           5. tools/pr-ready.sh  -> full local CI incl. mutation, then "Ready for review"
           6. CodeRabbit reviews once; review-liaison fixes; `@coderabbitai review` once if needed
           7. human squash-merges; tools/release.sh tags vX.Y.Z
```

CodeRabbit (`.coderabbit.yaml`): `auto_review.drafts: false`, `auto_incremental_review: false`, base branches
`main` and `release/*`, path-specific instructions for determinism (core), leaks and input (client), and
hidden-information rules (server). Optional: run `coderabbit:code-review` locally before step 5 to catch issues
without using a PR review.

## 5. Testing strategy

| Level | Tool | When |
| --- | --- | --- |
| Unit / behavior | Vitest | every commit (pre-commit hook) |
| Property | fast-check: replay equality, non-negative integer resources, jobs <= villagers, connected territory | every commit |
| Mutation | Stryker (incremental, break at 80, target 90 for core) | pre-push and before ready |
| Blast radius | pstack `/blast-radius` | any change to core or the API |
| Adversarial | pstack `/interrogate` | new systems, before leaving draft |
| Real game | `verify-client` skill + Playwright e2e (`e2e/`, desktop + mobile, visual regression, full-match playthrough), built in 0.1.0, maintained with `/maintain-verification-skill` | pre-push (`local-ci.sh --e2e`), every client change |
| State machines | pstack `/statechart` or `/create-formal-verification-skill` | match lifecycle (0.5.0), raids (0.7.0) |
| Balance | `tools/balance.ts` bot-vs-bot sweeps | any rules change |
| Performance | `e2e/perf.spec.ts` over CDP (FPS, heap, throttled load, traces), Chrome DevTools MCP for interactive profiling, bundle budget script | pre-push, client changes |

Baseline at 0.0.0: 35 tests, mutation score 94.8% (13 survivors, mostly map generation and turn order; first task for core-sim in 0.2.0).

## 6. Local CI (save GitHub Actions minutes)

- `scripts/local-ci.sh` runs the version gate, typecheck, tests, client build and bundle budget; `--mutation` adds Stryker.
- Git hooks (`npm run hooks:install`): pre-commit = quick CI, pre-push = full CI with mutation and the Playwright e2e suite (`--e2e`).
- E2E runs only locally: GitHub Actions calls `local-ci.sh` without `--e2e`, so it needs no browsers.
- `make act` runs the GitHub workflow in Docker via nektos/act to debug it without pushing.
- `.github/workflows/ci.yml` runs only when a PR is ready for review (never drafts) and on version tags,
  with concurrency cancel and a 10-minute cap. Expected use: a few minutes per version.

## 7. Roadmap

Every version ships something playable, passes all gates above, and gets its own tag.

| Version | Feature | Acceptance criteria | Lead roles |
| --- | --- | --- | --- |
| **0.0.0** ✅ | Initial setup | Monorepo, core sim, Pixi prototype, server stub, tests, mutation, local CI, agent skills, CodeRabbit config | all |
| **0.1.0** | Agent e2e testing | Playwright desktop + mobile (mouse, touch), visual regression, CDP diagnostics (console, FPS, memory, network, throttling, traces), `window.__game` debug API, `data-testid` hooks, full-match playthrough in pre-push, `verify-client` skill, Chrome DevTools MCP | QA, client, DevOps |
| **0.2.0** | Playable board | Hex or square territory map with biomes art placeholders, pan/zoom (pinch + wheel), tile inspect panel, job assignment UI (a minimal +/- panel exists since 0.1.0), HUD | client, core, QA |
| **0.3.0** | Buildings and population | Houses (pop cap), farms, lumber camps, mines; population growth from food surplus; build costs and upkeep as sinks | economy, core, client |
| **0.4.0** | Incremental progression | Real-time ticks accrue between turns (capped), "while you were away" summary, upgrade tiers with exponential costs | economy, core, backend |
| **0.5.0** | Async PVP v1 | Guest accounts, create/join match by link, server-authoritative turns, turn deadline with auto-pass, Postgres persistence, replay endpoint | backend, client, QA (`/statechart`) |
| **0.6.0** | Seasons and events | Summer/winter cycle (winter food upkeep x2), seeded random events with choices | economy, core |
| **0.7.0** | Military and raids | Warriors job, attack adjacent enemy tile, defense from buildings, simultaneous combat resolution, battle report | core, client, QA (`/interrogate`) |
| **0.8.0** | Art and game feel pass | Asset pipeline live: TexturePacker atlases, Spine villagers, Animate-exported VFX, tweened transitions, audio | asset, client |
| **0.9.0** | Matchmaking and ranking | Elo queue, match history, push/email notification when it is your turn | backend |
| **0.10.0** | Clans and victory | 3 asymmetric clans with bonuses, victory by domination, renown or wealth | economy, core, client |
| **0.11.0** | Analytics and live tuning | Event pipeline to an analytics provider, funnels, balance dashboard, remote-config `RULES` overrides | backend, economy |
| **0.12.0** | Mobile hardening | PWA install, orientation handling, low-end device profile, texture `@1x` fallback, perf budget in CI | client, asset |
| **0.13.0** | Closed beta | Rate limiting, anti-cheat (server replay checks), moderation basics, crash reporting | backend, DevOps |
| **1.0.0** | Launch | Production infra, store/portal SDK integration, support runbook | all |

## 8. Deployment

| Environment | Trigger | Client | Server |
| --- | --- | --- | --- |
| Local | `npm run dev` + `npm run dev:server` | Vite dev server | tsx watch, in-memory |
| PR preview | PR marked ready | static host preview deploy via the host's Git integration (Cloudflare Pages or Netlify; no Actions minutes) | shared staging API |
| Staging | merge to `main` | auto deploy | container on Fly.io or Render + managed Postgres |
| Production | tag `vX.Y.Z` | promote the tagged build | same image, promoted by tag |

- The client build is static (`base: "./"`), so it can also go to itch.io, Poki/CrazyGames-style portals or a CDN.
- Server schema changes ship as forward-only migrations in the same version.
- Rollback: redeploy the previous tag. Save-compatible because state is seed + order log; a rules change that
  breaks replay of live matches must carry a `rulesVersion` and keep the old rules until those matches end.

## 9. Risks

| Risk | Impact | Mitigation |
| --- | --- | --- |
| IP: too close to Northgard | Legal | Original names, art, clans and UI; design reviews check for copied content |
| Determinism drift between client and server | Desyncs, cheating claims | Integer state, seeded RNG, replay property tests, `tools/replay.ts` hashes, CodeRabbit path rules |
| AI agents produce plausible but untested code | Bugs reach main | Mutation gate, `/interrogate`, verification skill evidence, human merge |
| Async PVP needs players online to be fun | Low retention | Turn deadlines with auto-pass, notifications, bots for empty queues (reuse balance strategies) |
| Mobile performance on low-end devices | Churn | Budgets in CI, `@1x` atlases, throttled profiling every client PR |
| Paid tool licences (TexturePacker, Spine, Adobe Animate) | Pipeline blocked | Confirm licences before 0.8.0; CLI-only use in automation |
| CodeRabbit or Actions quota | Slowed reviews | Drafts skipped, no incremental reviews, local CI first, `make act` |
| Economy runaway in incremental loops | Broken balance | Every resource needs a sink; balance sweeps on every rules change |
| Scope creep | Slipping versions | One feature per MINOR; unfinished work ships as the next version, not a partial one |

## 10. Open decisions for the producer

1. GitHub repository owner and name (nothing is pushed yet).
2. Hosting providers for client and server (proposal above).
3. Square grid (current) vs hex map for 0.2.0.
