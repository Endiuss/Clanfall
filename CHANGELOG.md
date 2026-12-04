# Changelog

Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versions: `0.MINOR.PATCH` until launch
(see `docs/PLAN.md` for the version model). Each MINOR is one shippable feature, each fix its own PATCH; tags are
`vX.Y.Z` on `main`. Game changes only: the agent harness has its own changelog in `harness/CHANGELOG.md`.

## [Unreleased]

## [0.9.0] - 2026-12-04
- Structures matter by where they stand. Every structure's effects are data:
  - give a bonus to neighbours, optionally only those with a tag;
  - collect per neighbouring tag; count per owned tag, empty hex or Kin;
  - work only, double or extra on a tile or next to a Grove or Crag;
  - grow each round;
  - pay income.
  Effects resolve into battle stats (Health, Damage, Armor, Mending; Crit and Regen carried for 0.10.0) and round income. The same bonus from two sources adds up.
- Rules text on cards, in inspect and on the wiki is generated from the effect data. Shieldwall's Armor moves to the flat scale (+2/4/6).
- Core: `effects.ts` (`resolveEffects`, `withPlacement`, `placementPreview`, `effectSummary`) and `effect-text.ts` (`effectText`, `structureText`, `previewText`). `incomeOf` and the battle read effects. Structures age each round.
- Client:
  - inspect lists what a structure gives and gets;
  - dragging a card or a structure shows rings and numbers on every hex the placement changes;
  - shop cards show tag chips;
  - debug `preview` and `fightUnits`.
- Wiki: effects and tags pages; structure pages and level tables written from effect data.
- Tests:
  - every effect shape and modifier;
  - order independence and integer values (property);
  - preview equals the difference of two resolutions (property);
  - e2e on desktop and touch: the drag preview's numbers are the numbers the battle deploys with.
- Review fixes (CodeRabbit on PR #1): the battlefield fits short landscape screens; battle effects are pooled with no per-frame allocation; battle preferences survive blocked storage; each new run fights its first battle at 1x; inspect shows a merged structure's own level; shop cards work from the keyboard; the results panel scrolls on small screens; inspect sums two grants to one neighbour; a mid-battle result no longer changes as the battle goes on; structure balance numbers moved into `RULES.structures` (unused `RULES.income` removed); wiki intro, tiles, Kin and rounds pages corrected; stronger tests (property runs at 100, witnesses required, preview lines checked both ways).

## [0.8.1] - 2026-12-04
- Fix: The shop is a column on the right that shows all four cards, Reroll and Lock whole, with no scroll bar
  - Symptom: the bottom shop strip cut its cards off and showed a scroll bar (Andrei, on 0.7.0); phones had to scroll sideways.
  - Cause: four 112 px cards with full rules text in a 104 px tall strip with overflow scrolling.
  - Change: the shop is a right-hand column (Reroll and Lock, then four cards sized to fit, nothing scrolls); the board is fitted beside it; phones get a narrower column without rules text; the sell zone and inspect panel moved clear of it; a card drag cancels only over the shop.
  - Test: e2e layout spec on desktop and mobile (no overflow, every card whole, every colonized hex left of the shop); all gameplay specs; new visual baselines.
  - Risk: very short landscape screens make the cards short.

## [0.8.0] - 2026-12-04
- A complete run: every round ends with Fight against a bot settlement; a win earns a Trophy, a loss costs a Hearth; 9 Trophies win, and losing the last of 4 Hearths starts the Last Stand (win it once to get a Hearth back). The end screen shows the record, rounds and best structure, with New run. The run is saved in the browser and resumes after a reload.
- Core: `fight` command and run phases in `game.ts` (`applyCommand`, `applyAll`, `fightOf`, `opponentOf`, `bestStructure`), simple bot `bots/simple.ts` (`botTurn`, `botRun`, `botSeed`), `advanceRound`, refusal `run-over`; rules v7 (`RULES.run`).
- Client: Trophies and Hearths in the HUD (Next round is gone), Last Stand banner, end screen, save and resume; debug `autoShop` and `pendingFight`.
- Wiki: run page; rounds and battle pages.
- Tests: run rules (win, loss, draw, Last Stand, end), bot legality over 1000 runs, full bot runs replay; e2e Victory and Defeat runs to the end screen on desktop and touch, both replayed in Node, and resume after reload.

## [0.7.0] - 2026-12-04
- Shop: each round offers 4 random structures by rarity odds; reroll (1, 2, 4, 8, 12 Silver, resets each round), lock the offers for one round, and buy a copy of something you own to merge it to level 2 and 3 (income, sell value and unit strength x level).
- Six Uncommon structures (6 Silver): Mead Hall, Smithy, Market Square, Hunting Blind, Boar Run (2 Boars, no Kin) and Rune Stone, with their incomes; their combat auras arrive with the effect language (0.9.0).
- Core: `shop.ts` (own random stream, odds, fallback, reroll ladder, restock), `buy { slot, tile? }`, `reroll`, `lock`, `mergeTarget`; rules v6; fixtures and golden battles rebuilt through the shop.
- Client: shop tray with Reroll, Lock, rarity frames, Merge badges and Sold slots; tap a Merge card to level up (the token pulses); rarity rims on tokens; debug `seedOffering`.
- Wiki: shop page (odds, rerolls, lock, merging, rarities), level tables on every structure page, new incomes.
- Tests: odds over 100k draws, reroll, lock, merge property, Uncommon incomes, Boar Run, balance smoke bot; e2e shop spec on desktop and touch, other specs moved to the shop with fair seeds.

## [0.6.0] - 2026-12-04
- Battle viewer: press Fight to see both boards front to front, then Fight! to watch the battle against the training settlement at 1x, 2x or 4x with pause and skip; results show each structure's damage, healing and kills with the best one starred.
- Core: training opponent (`TRAINING_LOG`, `trainingSide`) and `battleSeed(runSeed, round)`.
- Client: battlefield view (side-coloured units, health bars, shots, heals, floating numbers, fading dead), battle bar, results panel; speed and numbers remembered; pure state machine `battle-phase.ts`; touch controls ignore the ghost click on any control (Fight! no longer also pauses); debug `?battle=<n>`, `battleView`, `previewBattle`.
- Wiki: watching a battle.
- Tests: state machine and tick pacing units; viewer e2e on desktop and touch (every golden battle ends with the core's hash); battle visual baselines; perf with 44 units at 4x (60 FPS desktop, 36 FPS on a 4x-throttled phone).

## [0.5.0] - 2026-12-04
- Battle simulator v1: battles between two settlements are computed headless, deterministic and fair.
- Core: `battle(seed, a, b)` in `packages/core/src/battle`: integer fixed-timestep (20 ticks/s, 60 s cap), both sides resolved from one snapshot per tick so swapping sides mirrors the result; Hearthwarden per Longhearth, one unit per staffed Kin, Watch Fire towers, Herbwife healing, flat Armor (min 1), Rising Frost from 40 s; result with winner, ticks, per-structure stats, final unit positions, event log and a platform-free hash; `createBattle` steps it tick by tick for the viewer. Numbers in `RULES.battle` (rules v5).
- Tools: `npm run battle -- --seed 7 a.json b.json [--events]`; `tools/battle-fixtures.ts` writes six board fixtures and five golden battles.
- Client: `window.__game.battle` (no battle screen until 0.6.0).
- Wiki: battle, units and Rising Frost pages.
- Tests: determinism x1000, fairness under side swap, termination and Health bounds, dead units never act, armies always meet before Rising Frost (caught a unit stalling one unit outside range), targeting and movement helpers, a frost-free stalemate runs to the cap, event log replays to final Health, golden battles; e2e checks browser == Node == golden.

## [0.4.0] - 2026-12-04
- Structures, Kin and Silver: 8 Common structures with tags, buy from a build list, place, move, sell; Kin colonize hexes and staff camps; rounds pay Longhearth and structure income.
- Core: `structures.ts` (catalog, tags, roles, prices from `RULES.economy`), `commands.ts` (`applyCommand`, `applyAll`, every refusal with a reason, `incomeOf`, `kinPrice`, `sellValue`); run state gains round, Silver, Insight, Kin and structures.
- Client: HUD (round, Silver, Insight, Kin, Buy Kin, Next round), build tray (drag a card onto a hex or tap card then hex), drag a structure to move it or onto the sell zone, inspect actions (colonize, add or remove Kin, sell), refusal reasons in the HUD; `window.__game.command`. Buttons act when the finger lifts, so quick taps in a row all count on phones.
- Wiki: structures (one page each), Kin, currencies and rounds pages.
- Tests: command table and invariant properties; e2e build loop on desktop and touch, 6-structure settlement playthrough replayed in Node, new visual baseline.

## [0.3.0] - 2026-12-04
- Settlement board: private hex board from the seed (radius 4, tile types, Grove and Crag, 7 colonized start hexes around the Longhearth), pan, zoom and inspect; the prototype jobs economy is retired.
- Core: `hex.ts` (axial hex math), `generateBoard(seed)` (own rng stream, tile weights and features in `RULES.board`, guaranteed special start hex), `createRun(seed)`; the square grid, jobs, resources, turns and claims are removed. Server keeps only health and analytics until stored runs (0.15.0).
- Client: hex board renderer, camera (drag pan, wheel and pinch zoom, clamps, refit on resize), tap-to-inspect panel, seed in the HUD, FRONT band; `window.__game` reworked for runs (`newRun`, `hexCenter`, `select`, `inspect`, `camera`, `setCamera`, `fit`).
- Wiki: board, tiles and rules pages generated from the catalog; jobs, map, resources and turns pages removed.
- Tests: hex and board properties over 1000 seeds, golden board, e2e rewritten (inspect, pan, zoom, pinch over CDP touch, rotation, board tour replay, visual baselines, perf and memory).

## [0.2.0] - 2026-12-03
- Game wiki: `packages/core/src/catalog.ts` names and describes every resource, job and biome (numbers read from `RULES`); `tools/wiki.ts` (`npm run wiki`, `npm run wiki:check`) generates `docs/wiki/` (index, resources, jobs, map, turns, rules); `tools/test/wiki.test.ts` fails when the wiki drifts or a link breaks.
- `claimCost` now goes through `claimCostFor`, so the wiki's claim table and the game share one formula.
- Plan: roadmap rewritten as 30 game feature versions (0.1.0 to 0.30.0) then 1.0.0, each with scope, tests, gates, wiki and asset deliverables; every bug fix is its own patch with a stated intent (fix template); every version has an intent, specs and plan in `docs/versions/` (written for 0.0.0 to 0.2.0; 0.3.0 to 0.6.0 intents with questions for the producer; drafts to 1.0.0); every version that affects the game updates the wiki; harness work moved out of the game plan (see `harness/`). New `docs/design/GAMEPLAY.md` (Northgard-style target with original names, researched) and `docs/ASSETS.md` (art direction, asset list, pipeline, provenance).
- Redesign (2026-12-04): the producer corrected the concept; Clanfall is now a roguelike settlement auto-battler with async PvP against ghosts (Battlegrounds genre, original content). GAMEPLAY.md, the roadmap (0.3.0 to 1.0.0), ASSETS.md and every upcoming intent were rewritten; the territory-war drafts were discarded.

## [0.1.1] - 2026-12-03
- Fix: The game always shows the version it is actually running; a dev server left running across a version bump showed the old version.
  - Symptom: a dev server started on 0.1.0 kept showing "Clanfall 0.1.0" (HUD and `window.__game.version`) after the bump to the next version.
  - Cause: `apps/client/vite.config.ts` read `package.json` with `readFileSync` once at startup; Vite does not watch files read that way.
  - Change: import `package.json` in the Vite config, which makes it a config dependency: a bump restarts the dev server. Smallest change that keeps the `__APP_VERSION__` define.
  - Test: `e2e/smoke.spec.ts` now asserts the served version equals the repo `VERSION` (fails against a stale server); run green on desktop and mobile, also against the producer's running server on 5173.
  - Risk: client build config only; no game rules touched. Wiki impact: none.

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
