# Clanfall development plan

Working title: **Clanfall**. An asynchronous 1v1 PVP strategy game with an incremental economy,
inspired by Northgard's PVP: clans expand across territories, assign villagers to jobs, survive
seasons and raid each other. Turns are asynchronous (each player submits orders whenever they like;
the turn resolves when both are in or the deadline passes) and the economy keeps ticking between turns.

All names, art and rules are original. We borrow the genre, not Northgard's IP.

Companion docs: gameplay target `docs/design/GAMEPLAY.md`, assets `docs/ASSETS.md`, player-facing wiki `docs/wiki/`
(generated, never edited by hand). The agent harness is separate: `harness/README.md`.

Status: game **v0.1.0** landed (testable client), harness **1.0.0** landed; **v0.2.0** (game wiki and content catalog) in progress. Owner of approvals: the producer (human). Everyone else is an AI agent.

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
| Backend | Node 22 + TypeScript, HTTP JSON API, in-memory store now, Postgres from 0.15.0 |
| Tests | Vitest (unit), fast-check (property), Stryker (mutation), Playwright e2e + CDP (real browser) |
| Assets | Adobe Animate exports + Spine, packed with TexturePacker, `@1x/@2x` |
| VCS / review | GitHub, draft PRs, CodeRabbit on ready-for-review only |

## 2. Harness (kept apart from the game)

The AI-agent harness (agent team and skills, hooks, local CI, version and PR/release scripts, MCP and
review config) is documented in `harness/README.md` and versioned on its own (`harness/VERSION`,
`harness/CHANGELOG.md`, tags `harness-vX.Y.Z`). **Game is game, harness is harness**: nothing in this plan's
roadmap is harness work, and harness changes never bump the game version. Agent tools and what the
producer must provide: `harness/TOOLS.md`.

## 3. Version model

- `VERSION` at repo root is the source of truth; `npm run version:check` keeps every `package.json` in sync.
- These are **game** versions only; the harness has its own (section 2).
- `0.MINOR.PATCH` until launch. There are exactly **30 feature versions, 0.1.0 to 0.30.0**, then **1.0.0**
  (public launch); after that, standard semver.
- **Each feature is one MINOR version.** A feature that misses its acceptance criteria does not ship partly:
  the missing part moves to the next MINOR and the roadmap is re-cut, still ending at 0.30.0.
- **Every bug fix is its own PATCH version** (0.x.y), on its own `fix/v0.x.y-<slug>` branch, with its own PR
  and its own CHANGELOG section that states the intent. One fix per patch: two bugs are two patches, even
  if found together. Balance-only tuning is also a patch (`Tune:` instead of `Fix:`).
- **No version without an intent.** Every version, feature or fix, has `docs/versions/<version>/intent.md`:
  dated, with the full ticket, scope, acceptance criteria and a table of questions about gaps in its logic.
  The producer answers those questions before any code is written; the answers are recorded with their date.
  Drafts for every roadmap version are already in `docs/versions/`.
- **Every version that affects the game updates the wiki** (`docs/wiki/`, generated from game data). An
  intent that truly changes nothing players see says `- Wiki impact: none, because <reason>`.
- Every version has a `CHANGELOG.md` section and a git tag `vX.Y.Z` on `main`, created after merge.
- The version gate fails a branch that does not bump above `main`.
- A patch made while a feature branch is open lands on `main` first (0.x.y); the feature branch then
  rebases and keeps its 0.(x+1).0 number.

### Fix template

Start a fix with `tools/new-fix.sh <slug> "<intent>"`. It bumps PATCH, creates `fix/v0.x.y-<slug>`, creates the fix
intent (`docs/versions/0.x.y/intent.md`) and writes this CHANGELOG section, which the fixer completes before the PR leaves draft:

```
## [0.x.y] - YYYY-MM-DD
- Fix: <intent, one sentence in player terms: what should happen that does not>
  - Symptom: <what the player or test saw, with seed / replay / screenshot if any>
  - Cause: <root cause, file and function>
  - Change: <what changed, and why this is the smallest correct fix>
  - Test: <the failing-first test that now passes: unit, property, e2e or replay fixture>
  - Risk: <blast radius, from /blast-radius for core or API changes; "none" is allowed only for docs>
```

Fix gates: the regression test fails on `main` and passes on the branch (paste both runs in the PR),
`npm run ci:full` green, mutation score not lower than `main`, and the wiki regenerated if a rule changed.

## 4. Roadmap

Thirty feature versions, then launch. Every version ships something playable, passes the standing gates below,
gets its own tag, and lists five things: **scope** (acceptance criteria), **tests** it adds, extra **gates**
beyond the standing ones, **wiki** pages it adds or changes, and **assets** it ships. The gameplay target
for each system is in `docs/design/GAMEPLAY.md`; asset details in `docs/ASSETS.md`.

**Standing gates for every version** (not repeated below): `npm run ci:full` green (version gate, typecheck,
unit + property tests, build, bundle budget, Stryker break 80 overall and core >= 90, Playwright desktop +
mobile including the full-match playthrough whose order log replays to the same hash, visual baselines
reviewed when they change), wiki regenerated and its drift test green, `verify-client` evidence on the PR
for any client change, CHANGELOG section, human squash-merge, tag. How agents run these gates is harness (`harness/README.md`).

### Phase A: foundations (0.1 to 0.5)

| Version | Scope | Tests | Gates | Wiki | Assets |
| --- | --- | --- | --- | --- | --- |
| **0.0.0** ✅ | Initial setup: monorepo, core sim, Pixi prototype, server stub, tests (agent harness baseline is harness 1.0.0) | 35 unit/property | mutation 94.8% | none | none |
| **0.1.0** ✅ | Testable client: `window.__game` debug hooks, `?seed=`, `data-testid` on HUD and controls, job +/- panel, refusal reasons in the HUD, version label, board heap-leak fix; game e2e suite (desktop + mobile, visual, full-match playthrough, perf). Shipped with harness work before the split; that part is harness 1.0.0 | smoke, input, debug API, visual, playthrough x2 seeds, perf | e2e green on desktop + mobile | none | none |
| **0.2.0** | Game wiki and content catalog: `packages/core/src/catalog.ts` describes every biome, job and resource (names, text, icon key, rates read from `RULES`); `tools/wiki.ts` generates `docs/wiki/`; a test fails when the wiki drifts; gameplay design and asset plan docs | catalog invariants (every `Job`/`Biome` has an entry, rates equal `RULES`), wiki golden test | wiki drift test in `npm test` | index, resources, jobs, biomes, rules, versions | none |
| **0.3.0** | Hex island map: axial hex grid, holdings of 3 to 7 hexes generated from the seed, 6 biomes, coast ring, pan (drag) and zoom (wheel, pinch), holding inspect panel, HUD layout v2 | map property tests (connected, every hex in one holding, both capitals reachable, symmetric fairness score), seed snapshot | e2e pan/zoom/inspect on mouse + touch, 60 FPS on a 40-holding map | map and holdings, biomes v2 | procedural hex tiles + biome palette (`tools/assets/procedural.ts`) |
| **0.4.0** | Claiming holdings: food cost rising per owned holding, adjacency, building slots per holding, claim preview in UI | claim cost table tests, property: territory stays connected, resources never negative | blast-radius review of command changes | claiming, holdings | claim border and flag (procedural) |
| **0.5.0** | Fog of war and scouting: per-clan vision, explored memory, Scout job revealing one holding per scout per turn, `visibleState(state, clan)`; client renders only visible state | property: visibleState never leaks hidden owners/armies; scouting is deterministic | server never serializes full state (test on API) | fog and scouting, Scout | fog cloud edge sprites (procedural) |

### Phase B: economy (0.6 to 0.13)

| Version | Scope | Tests | Gates | Wiki | Assets |
| --- | --- | --- | --- | --- | --- |
| **0.6.0** | Villager jobs v2: Gatherer default for unassigned villagers, job UI rebuilt around holdings, job caps from slots | jobs <= villagers and <= slots (property), gatherer yield | e2e: assign every job on mobile | jobs v2 | resource and job icon set (procedural) |
| **0.7.0** | Resources v2: stone, iron, lore, spirit; `gold` renamed `silver` with a replay migration; every resource has a sink | sink coverage test (each resource consumed somewhere), integer-only property | balance: no strategy > 70% | resources v2 | icons for new resources |
| **0.8.0** | Buildings tier 1: House, Farm, Lumber camp, Quarry, Fishing hut, Hunting lodge, Watchtower; build orders, costs, slots | build validation table, upkeep, property: buildings <= slots | adversarial review of build rules | buildings (one page each, generated) | building icons and block sprites (procedural) |
| **0.9.0** | Population and spirit: house cap, growth from food surplus and spirit >= 0, spirit penalties | growth curve tests, property: population <= cap | balance sweep 200 matches | population, spirit | villager placeholder sprite |
| **0.10.0** | Building tiers 2 and 3: stone/iron upgrade costs, +1 slot, +20% output, tier-3 effects | upgrade cost tests, exponential cost property | mutation core >= 90 holds | upgrades table | tier overlays (procedural) |
| **0.11.0** | Seasons and the Frostmoon: 12-month year, farms stop, double food upkeep, firewood, starvation removes villagers, warnings in turn report | season schedule tests, starvation property, winter survival bot test | balance: a turtle bot survives 3 winters on 90% of seeds | seasons, Frostmoon | snow overlay layer, winter palette |
| **0.12.0** | Seeded events with choices: Long night, Blight, Tremor, Wandering skald, Shipwreck, Hollowkin raid; Healer job | event determinism (same seed, same events), choice outcomes | replay fixtures for every event | events, Healer | event card frames |
| **0.13.0** | Incremental progression: real-time ticks accrue between turns (capped), "while you were away" summary, idle caps by Storehouse | tick-cap property, offline accrual equals online accrual | e2e: reload mid-turn shows summary | idle economy | summary panel |

### Phase C: async PVP (0.14 to 0.15)

| Version | Scope | Tests | Gates | Wiki | Assets |
| --- | --- | --- | --- | --- | --- |
| **0.14.0** | Async PVP v1: guest accounts, create/join by link, server-authoritative turns, deadlines (24 h / 1 h blitz) with auto-pass, forfeit after 3 misses, conflicting claims both fail | server statechart tests, two-browser e2e playthrough via API, deadline auto-pass | statechart model of the match lifecycle checked against the server | async turn rules | lobby and match-link UI |
| **0.15.0** | Persistence and replays: Postgres (Docker locally), forward-only migrations, replay endpoint, `rulesVersion` per match | migration tests, replay equality across restart | adversarial review of persistence | replays | none |

### Phase D: war (0.16 to 0.19)

| Version | Scope | Tests | Gates | Wiki | Assets |
| --- | --- | --- | --- | --- | --- |
| **0.16.0** | Military units and the Thane: Barracks, Forge, Smith job, Warrior, Spearwall, Slinger, Thane with revive, iron/silver costs, food upkeep | recruit validation, upkeep property | balance: rush vs boom win rate 35 to 65% | units, Thane | unit silhouettes (procedural) |
| **0.17.0** | Movement and zone of control: armies move one holding per turn, contested holdings stop producing, Frostmoon penalty outside home | movement graph tests, contest property | statechart of army states | movement, contest | army banners, path arrows |
| **0.18.0** | Combat and capture: simultaneous deterministic rounds, modifiers, retreat, capture, battle report with replay | combat table tests, property: losses <= army, symmetric inputs give symmetric results | adversarial review of combat, mutation >= 90 on the combat module | combat formula page | hit/death placeholder VFX |
| **0.19.0** | Hollowkin and special holdings: neutral guardians on standing stones, hot springs, iron veins, wrecks, ruins; clearing rewards | guardian combat tests, reward determinism | balance: special holdings never decide > 60% of games alone | special holdings, Hollowkin | feature icons |

### Phase E: depth and victory (0.20 to 0.23)

| Version | Scope | Tests | Gates | Wiki | Assets |
| --- | --- | --- | --- | --- | --- |
| **0.20.0** | Clans: Emberhold, Tidecallers, Stonebound with bonuses, weaknesses and an elite unit each; clan pick in lobby | clan bonus tests, mirror-match fairness | balance: every clan pairing 40 to 60% | clans (one page each) | clan crests |
| **0.21.0** | Lore and blessings: Sage job, standing stones, three blessing trees with lore costs | research validation, prerequisite property | adversarial review of research | lore, blessings | blessing icons |
| **0.22.0** | Trade: Merchant job, Trading post, silver income, buy/sell at a deterministic market price | market price property, no infinite loop exploit (property) | balance: trade bot vs expander 40 to 60% | trade | trading post sprite |
| **0.23.0** | Victory conditions: Domination, Renown (Hall of Songs), Trade (Beacon harbor), Lore (Rune archive), 60-turn limit, tiebreaks, end screen | each victory reachable by a scripted bot; no simultaneous double win | e2e playthrough for each victory type | victory | wonder placeholders, end screen |

### Phase F: art, players, live (0.24 to 0.30)

| Version | Scope | Tests | Gates | Wiki | Assets |
| --- | --- | --- | --- | --- | --- |
| **0.24.0** | Art pass 1, the island: painted hex tiles, map backgrounds (ocean, shore, sky), fog, seasons; TexturePacker atlases `@1x/@2x`; asset lint, manifest and provenance; optional AI generation | asset lint tests, manifest test | texture memory budget in perf e2e, new visual baselines approved by the producer | wiki shows tile art | full tile set, backgrounds |
| **0.25.0** | Art pass 2, life: painted buildings (all tiers, both seasons), Spine characters and Thanes, Animate/particle VFX, UI skin, audio | Spine load test, animation state tests | perf: 60 FPS desktop, >= 30 FPS mobile throttled with 100 animated units | wiki shows building and unit art | buildings, characters, VFX, UI, audio |
| **0.26.0** | Matchmaking and ranking: Elo queue, match history, profiles, "your turn" email and web push | Elo math tests, queue fairness property | server load test (100 concurrent matches) | ranked play | rank badges |
| **0.27.0** | Bots and onboarding: bot opponents (reuse balance strategies) for empty queues and practice, interactive tutorial match | bot legality property (bots only issue valid orders), tutorial e2e | tutorial completion e2e on mobile | tutorial, bots | tutorial pointers |
| **0.28.0** | Analytics and live tuning: event pipeline (PostHog), funnels, balance dashboard, remote-config `RULES` overrides keyed by `rulesVersion` | event schema tests, override replay test | no personal data in events (test) | patch notes page | none |
| **0.29.0** | Mobile hardening: PWA install, orientation, low-end profile, `@1x` fallback, perf budgets in CI | device profile tests | perf budget gate on throttled mobile in pre-push | settings and devices | `@1x` atlases, app icons |
| **0.30.0** | Closed beta: rate limiting, anti-cheat (server replays every submitted turn), moderation basics, crash reporting (Sentry), clans 4 to 6 (Mistweavers, Ashriders, Frostkin) | abuse tests, replay check tests | security review, adversarial review of anti-cheat | full clan list | three more clans' art |
| **1.0.0** | Launch: production infra, portal/store SDKs, support runbook, wiki published | release checklist | everything above, plus a beta exit report | public wiki | store art |

Fixes between features follow the fix template in section 3 and take the next PATCH number of the version on `main`.

## 5. Deployment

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

## 6. Risks

| Risk | Impact | Mitigation |
| --- | --- | --- |
| IP: too close to Northgard | Legal | Original names, art, clans and UI; design reviews check for copied content |
| Determinism drift between client and server | Desyncs, cheating claims | Integer state, seeded RNG, replay property tests, `tools/replay.ts` hashes, CodeRabbit path rules |
| AI agents produce plausible but untested code | Bugs reach main | Mutation gate, e2e evidence, harness review gates (`harness/README.md`), human merge |
| Async PVP needs players online to be fun | Low retention | Turn deadlines with auto-pass, notifications, bots for empty queues (reuse balance strategies) |
| Mobile performance on low-end devices | Churn | Budgets in CI, `@1x` atlases, throttled profiling every client PR |
| Paid tool licences (TexturePacker, Spine, Adobe Animate) | Pipeline blocked | Confirm licences before 0.24.0 (see `harness/TOOLS.md`); CLI-only use in automation |
| CodeRabbit or Actions quota | Slowed reviews | Drafts skipped, no incremental reviews, local CI first, `make act` |
| Economy runaway in incremental loops | Broken balance | Every resource needs a sink; balance sweeps on every rules change |
| Scope creep | Slipping versions | One feature per MINOR; unfinished work ships as the next version, not a partial one |

## 7. Open decisions for the producer

1. GitHub repository owner and name (nothing is pushed yet).
2. Hosting providers for client and server (proposal above).
3. Hex island map with holdings from 0.3.0 (recommended; the square grid stays until then).
4. Paid tools and keys listed in `harness/TOOLS.md` (TexturePacker, Spine, image generation) before 0.24.0.
