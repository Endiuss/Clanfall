# Clanfall development plan

Working title: **Clanfall**. A single-player roguelike settlement auto-battler with asynchronous PvP, in the
genre of Northgard Battlegrounds: in one short run the player grows a private hex settlement round by round,
buys structures from a random shop, merges copies, drafts omens from patron spirits, and watches automatic
battles against **ghosts** (stored snapshots of other players' settlements at the same stage, or bot boards).
Nine Trophies win the run; losing every Hearth ends it.

Redesigned on 2026-12-04 after the producer corrected the concept (reference: the Northgard Battlegrounds
knowledge base in the project library). The territory-war design and its version drafts are discarded.

All names, art, content and numbers are original. We borrow the genre, not anyone's IP.

Companion docs: gameplay target `docs/design/GAMEPLAY.md`, assets `docs/ASSETS.md`, player-facing wiki `docs/wiki/`
(generated, never edited by hand). The agent harness is separate: `harness/README.md`.

Status: game **v0.1.1** landed, harness **1.6.0** landed; **v0.2.0** (game wiki and content catalog) waiting for merge; 0.3.0 to 1.0.0 have intents with questions open, no code until the producer answers them. Owner of approvals: the producer (human). Everyone else is an AI agent.

## 1. Stack decision

The job spec fixes the stack: HTML5 + TypeScript, PixiJS and/or Phaser, Canvas/WebGL, Vite, Git,
Adobe Animate / TexturePacker / Spine assets, mobile-browser performance, backend API + analytics.

**Renderer: PixiJS v8, not Phaser.**
- The game logic lives in a deterministic package (`@clanfall/core`) that the server also runs. Phaser's
  scene, physics and loop would duplicate or fight that; Pixi is only a renderer, so the split stays clean.
- The game is UI- and map-heavy (hex settlement board, shop and omen trays, battle viewer), not physics-heavy. Phaser's main extras
  (arcade physics, tilemap collision) are unused.
- Pixi v8 has WebGPU with WebGL fallback, smaller bundles (tree-shaken, 168 KB gz today), first-class
  TexturePacker atlases in `Assets`, and an official Spine runtime (`@esotericsoftware/spine-pixi-v8`).
- Adobe Animate content comes in as exported sprite sheets packed by TexturePacker, which works the same in either engine.

Phaser stays an option for a self-contained minigame later; it would sit in its own `apps/` package.

| Layer | Choice |
| --- | --- |
| Client | Vite 8, TypeScript 7, PixiJS 8, pointer events (touch + mouse), DPR-aware resize |
| Simulation | `packages/core`: pure TS, seeded mulberry32 RNG, integer state, replayable from seed + command log; battles from seed + two board snapshots |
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
  Intents with open questions exist for every roadmap version in `docs/versions/` (redone 2026-12-04).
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
mobile including the full-run playthrough whose command log replays to the same hash, visual baselines
reviewed when they change), wiki regenerated and its drift test green, `verify-client` evidence on the PR
for any client change, CHANGELOG section, human squash-merge, tag. How agents run these gates is harness (`harness/README.md`).

### Done and in progress

| Version | Scope | Tests | Gates | Wiki | Assets |
| --- | --- | --- | --- | --- | --- |
| **0.0.0** ✅ | Initial setup: monorepo, core sim, Pixi prototype, server stub, tests (agent harness baseline is harness 1.0.0) | 35 unit/property | mutation 94.8% | none | none |
| **0.1.0** ✅ | Testable client: `window.__game` debug hooks, `?seed=`, `data-testid` on HUD and controls, job +/- panel, refusal reasons in the HUD, version label, board heap-leak fix; game e2e suite (desktop + mobile, visual, full-match playthrough, perf). Shipped with harness work before the split; that part is harness 1.0.0 | smoke, input, debug API, visual, playthrough x2 seeds, perf | e2e green on desktop + mobile | none | none |
| **0.2.0** | Game wiki and content catalog: `packages/core/src/catalog.ts` describes every biome, job and resource (names, text, icon key, rates read from `RULES`); `tools/wiki.ts` generates `docs/wiki/`; a test fails when the wiki drifts; gameplay design and asset plan docs | catalog invariants (every `Job`/`Biome` has an entry, rates equal `RULES`), wiki golden test | wiki drift test in `npm test` | index, resources, jobs, biomes, rules, versions | none |

### Phase A: the board and the battle (0.3 to 0.8)

Ends with a complete offline run against bots: the first version that plays like the target game.

| Version | Scope | Tests | Gates | Wiki | Assets |
| --- | --- | --- | --- | --- | --- |
| **0.3.0** Settlement board | Private hex settlement board from the seed: radius-4 hex grid, tile types (Meadow, Loam, Scree, Thicket), terrain features (Grove, Crag), 7 colonized start hexes around a Longhearth placeholder, front edge, pan/zoom, hex inspect panel. The prototype square-grid economy (jobs, resources, biomes) is retired. | board generator properties (connected start, one special start hex, feature hexes never colonized, same seed same board), axial math, seed snapshots | e2e pan/zoom/inspect on mouse and touch; 60 FPS desktop on the board | board, tiles; jobs/biomes/resources pages removed | procedural hex tiles per tile type, feature glyphs, colonized border |
| **0.4.0** Structures, Kin and Silver | First 8 Common structures as catalog data with tags; Silver and Insight; Longhearth income per round; buy from a fixed build list, place, move, sell; buy Kin, colonize hexes, staff camps. Sandbox rounds, no battle yet. | command validation table (place, move, sell, buyKin, colonize, staff), property: Silver never negative, Kin conserved, one structure per hex | blast-radius review of the command layer | structures (one page each), Kin, Silver and Insight, round | procedural structure tokens with tag icons |
| **0.5.0** Battle simulator v1 | Pure deterministic `battle(seed, boardA, boardB)`: 20 ticks/s, 60 s cap, spawn from camps, move, target, melee and ranged attacks, healing, flat Armor, towers, a neutral Hearthwarden from the Longhearth, Rising Frost, event log and hash. Headless CLI `tools/battle.ts`. | determinism, mirror-board fairness, termination by 1200 ticks, no negative Health, event log replays to the same hash; golden battles | mutation >= 90 on the battle module; adversarial review of the battle rules | battle basics, units (Spearman, Slinger, Shieldbearer, Herbwife, Hearthwarden), Rising Frost | none (headless) |
| **0.6.0** Battle viewer and results | Pixi renderer for the battle event stream: both boards front to front, units, health bars, attacks, deaths; 1x/2x/4x, pause, skip; results screen with per-structure damage, healing and kills. A Fight button battles a fixed training board. | viewer state machine unit tests, replay of golden battles in the client hashes equal to core | e2e: fight, speed change, skip, results on desktop and mobile; perf 60 FPS desktop / 30 mobile with 40 units | battle screen and results | procedural unit discs with role marks, hit flash, death fade |
| **0.7.0** Shop, rerolls, lock and merging | Random shop of 4 offers from seeded rarity odds per season, escalating reroll, free lock, buying a copy merges to level 2 then 3; units and effects scale by level. Replaces the build list. | odds distribution test over 100k draws, reroll ladder, lock carries over, merge property (copies -> level), seeded shop stream replay | balance smoke: a random bot finishes 100 sandbox rounds without errors | shop, rarity, merging; structure pages show level tables | rarity frames (procedural), level pips |
| **0.8.0** A complete run against bots | The run loop: rounds, Trophies and Hearths, Last Stand, end screen, new run; opponents are boards built by a local bot for that round; run saved in localStorage. First fully playable game, offline. | run state machine (win, loss, Last Stand, draw), bot legality (only valid commands), full-run e2e on two seeds | e2e full run to the end screen on desktop and mobile; replay of a full run from seed + command log gives the same hash | run, Trophies and Hearths, Last Stand | end screen, Trophy and Hearth icons |

### Phase B: depth (0.9 to 0.14)

Adjacency effects, full combat stats, seasons, omens, patrons, clans.

| Version | Scope | Tests | Gates | Wiki | Assets |
| --- | --- | --- | --- | --- | --- |
| **0.9.0** Tags and the effect DSL | Data-driven effect language (give, collect, count, tile, timer, round, trigger) with tag filters; all 14 Commons and Uncommons get live effects; inspect shows computed values; drag preview of buffs per hex. | one test per effect shape, property: effects are order-independent and integer, effect text generated from data | adversarial review of the DSL; mutation >= 90 on effects | tags, effects glossary, every structure page shows live numbers per level | tag icon set, adjacency highlight |
| **0.10.0** Combat stats and status effects | Crit, Cleave, Burn, Poison, Chill, Regen, Mending, Thorns, Ward, Haste, Rise in the battle simulator; status icons and effects in the viewer; Rising Frost tuned. | one rules table test per status, properties: DoTs end, Ward blocks exactly n hits, Rise once, seeded crits reproducible | mutation >= 90 on battle; golden battles re-baselined with a reviewed diff | status effects (one page each), units updated | status icons, burn/poison/chill tints |
| **0.11.0** Seasons and Hollowkin raids | Four-round seasons (Thaw, Bloom, Harvest, Frostmoon) that raise shop odds; the first round of each season is a Hollowkin raid (PvE, hand-made boards, Silver per kill); season-change level-up of the Longhearth. | season schedule, odds switch, raid boards load and are beatable by a reference board, raid never costs a Hearth | balance: reference bot clears Thaw and Bloom raids on 95% of seeds | seasons, Hollowkin and raids (one page per raid) | season palettes, Hollowkin unit marks |
| **0.12.0** Omens v1 | Omen phase after the shop: 3 offers, Insight prices by tier, reroll ladder; Sigils on structures, Oaths, Rites, Boons; a neutral pool of about 16 Tier I and II omens; tag-weighted shop omens. | omen stream determinism, price and reroll ladders, copy limits, Sigil replacement, each omen's effect test | adversarial review of omen rules | omens (one page each), omen kinds, Insight | omen card frames per kind |
| **0.13.0** Patrons and devotion | Four original patrons (Vedra, Orm, Ilsa, Skarn), 3 drawn per run; devotion per patron from omens; powers at 2/4/7; tier gates; about 15 omens per patron. | patron draw (3 of 4, deterministic), devotion counts, thresholds unlock powers and tiers, every omen's effect | balance: no patron in more than 40% of bot winning runs | patrons (one page each), devotion, every new omen | patron sigils |
| **0.14.0** Clans and Thanes | Four clans (Emberhold, Stonebound, Tidecallers, Mistweavers): Thane hero growing after each battle, 3 skills levelled at season change, 2 unique structures, starting patron with 1 devotion; clan pick screen. | Thane growth, skill levels, clan-only shop entries, starting devotion; mirror runs per clan | balance: each clan 40 to 60% run win rate against the bot field | clans, Thanes, clan skills, 8 clan structures | clan crests, Thane tokens |

### Phase C: async PvP (0.15 to 0.19)

Accounts, stored runs, ghost opponents, bot ghosts, ranking, server re-simulation.

| Version | Scope | Tests | Gates | Wiki | Assets |
| --- | --- | --- | --- | --- | --- |
| **0.15.0** Accounts, saved runs and replays | Guest accounts, server-stored runs (seed + command log), resume on any device with the account link, replay any past battle, Postgres with forward-only migrations, `rulesVersion` per run. | API contract tests, migration tests, replay equality across server restart | adversarial review of persistence; no PII in logs (test) | replays, accounts | none |
| **0.16.0** Ghost opponents | After each round the server stores a board snapshot; the next PvP opponent is a ghost from another run at the same round with a similar record; the server re-simulates every battle and its result is authoritative. | matchmaking rules, snapshot schema, server battle equals client battle, never own ghost, never same ghost twice | two-browser e2e: player B fights player A's ghost from the same round | ghosts and matchmaking | opponent banner |
| **0.17.0** Bot ghost pool | Balance bots play thousands of seeded runs offline to fill the ghost pool for every round and record bracket; pool hygiene by age, rulesVersion and purge tool. | bot legality, pool coverage per bracket, purge tool tests | pool coverage report: every round 1 to 18 and record bracket has at least 50 ghosts | none player-facing beyond ghosts page update | none |
| **0.18.0** Ranked and Free Play | Two modes: Ranked (rating changes by final Trophies against the field) and Free Play; leaderboard; rating history. | rating math, leaderboard ordering, mode isolation of ghosts | server load test: 200 concurrent runs | ranked play, leaderboard | rank badges |
| **0.19.0** Run integrity | Server replays every round's command log from the run seed and rejects snapshots that do not match; rate limits; ghost quarantine; cheat report tool. | tampered snapshot rejected, tampered log rejected, replay equality, rate limit tests | security review; adversarial review of the integrity rules | fair play page | none |

### Phase D: content and balance (0.20 to 0.23)

Bot balance lab first, then content waves gated by it.

| Version | Scope | Tests | Gates | Wiki | Assets |
| --- | --- | --- | --- | --- | --- |
| **0.20.0** Balance lab | Bot sweep tool: thousands of seeded runs per build report win rates per clan, patron, structure and omen; markdown/HTML report in `reports/balance/`; thresholds become a gate for content versions. | sweep determinism, report schema | the balance thresholds below become standing gates for 0.21.0 onward | patch notes page starts | none |
| **0.21.0** Content wave 1: rare sites and monsters | About 16 new structures (6 Rare, 6 Epic, 4 Legendary): Arcane sites sending big monsters, Sacred timers and towers, large hubs; Frostmoon raids updated. | effect test per structure, golden battles for each monster | balance lab thresholds | 16 structure pages, monsters | procedural tokens for new structures and monsters |
| **0.22.0** Content wave 2: omens and Shapeshift | Omens to about 30 per patron plus 8 neutral; Skarn's Shapeshift Rites and Bind (pins a structure's result to its hex). | effect test per omen, Shapeshift determinism and rarity rules | balance lab thresholds | about 70 new omen pages, Shapeshift | omen art placeholders |
| **0.23.0** Clans five and six | Ashriders (fast Beast riders) and Frostkin (Chill and control) with Thanes, skills, unique structures and patrons. | clan tests as in 0.14.0 | balance lab thresholds for all six clans | 2 clan pages, Thanes, structures | crests and Thane tokens |

### Phase E: art, players, live (0.24 to 0.30, then 1.0.0)

Art, onboarding, analytics, mobile, social, closed beta, launch.

| Version | Scope | Tests | Gates | Wiki | Assets |
| --- | --- | --- | --- | --- | --- |
| **0.24.0** Art pass 1: board, structures, UI | Painted hex tiles, features, structures (3 levels), UI skin and cards; TexturePacker atlases @1x/@2x; asset lint, manifest and provenance. | asset lint, manifest completeness (every catalog id has art), atlas load test | texture memory budget in perf e2e; visual baselines approved by the producer | wiki pages show structure and tile art | tiles, features, structures x3 levels, UI skin, card frames |
| **0.25.0** Art pass 2: units, effects, sound | Spine units and Thanes (idle, walk, attack, die), monsters, status VFX, battle sound and music. | Spine load test, animation state tests | perf: 60 FPS desktop, 30 FPS throttled mobile with 60 animated units | unit pages show art | Spine rigs, VFX, audio |
| **0.26.0** Onboarding | Tutorial run (scripted first rounds against fixed boards), contextual tips, in-game glossary linked to the wiki. | tutorial script tests | tutorial completion e2e on mobile | how to play, linked from the game | tutorial pointers |
| **0.27.0** Analytics and live tuning | Privacy-safe event pipeline, funnels, balance telemetry dashboard, remote rules overrides keyed by rulesVersion, generated patch notes. | event schema tests, no personal data in events, override replay test | privacy review | patch notes | none |
| **0.28.0** Mobile hardening | PWA install, portrait-first layout on phones, low-end profile, @1x atlases, perf budgets in pre-push. | device profile tests | perf budget on throttled mobile in pre-push | settings and devices | @1x atlases, app icons |
| **0.29.0** Profiles and sharing | Email login to keep a guest account, profiles with clan stats, share a battle replay by link, daily seeded challenge run. | account upgrade tests, replay link tests | security review of account upgrade | profiles, daily challenge | profile frames |
| **0.30.0** Closed beta | Production-like hosting, crash reporting, moderation of names, account bans, beta invites, feedback form, beta exit report. | abuse tests, ban tests | security review; beta exit metrics | beta notes | none |
| **1.0.0** Launch | Public launch on the web: production infra, wiki published, store or portal pages, support runbook. | release checklist | everything above plus the beta exit report | public wiki | store and key art |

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
- Rollback: redeploy the previous tag. Save-compatible because state is seed + command log; a rules change that
  breaks replay of runs in progress must carry a `rulesVersion` and keep the old rules until those runs end.

## 6. Risks

| Risk | Impact | Mitigation |
| --- | --- | --- |
| IP: too close to Northgard Battlegrounds | Legal, reputation | Genre mechanics only; original names, clans, patrons, structures, omens, numbers and art; every content version checks new names and values against the knowledge base lists for accidental copies |
| Determinism drift between client and server | Wrong battle results, cheating claims | Integer state, seeded RNG, battle = seed + two snapshots, server re-simulates every battle (0.16.0), golden battle hashes |
| AI agents produce plausible but untested code | Bugs reach main | Mutation gate, e2e evidence, harness review gates (`harness/README.md`), human merge |
| Empty ghost pool at launch | Unfun or waiting runs | Bot ghosts from 0.8.0 locally and 0.17.0 on the server; async means no one waits for anyone |
| Cheated ghosts | Everyone's runs spoiled | Server replays command logs, quarantine (0.19.0) |
| Balance (auto-battlers live on tuning) | Dominant builds, churn | Balance lab (0.20.0) gates every content version; tuning ships as `Tune:` patches |
| Mobile performance on low-end devices | Churn | Budgets in CI, `@1x` atlases, throttled profiling every client PR |
| Paid tool licences (TexturePacker, Spine, Adobe Animate) | Pipeline blocked | Confirm licences before 0.24.0 (see `harness/TOOLS.md`); CLI-only use in automation |
| CodeRabbit or Actions quota | Slowed reviews | Drafts skipped, no incremental reviews, local CI first, `make act` |
| Scope creep | Slipping versions | One feature per MINOR; unfinished work ships as the next version, not a partial one |

## 7. Open decisions for the producer

1. GitHub repository owner and name (nothing is pushed yet).
2. Hosting providers for client and server (proposal above).
3. The questions in every intent from 0.3.0 to 1.0.0 (asked in chat on 2026-12-04, one batch).
4. Business model (1.0.0 Q2), needed before the art passes.
5. Paid tools and keys listed in `harness/TOOLS.md` (TexturePacker, Spine, image generation) before 0.24.0.
