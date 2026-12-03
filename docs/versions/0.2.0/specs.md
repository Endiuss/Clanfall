# Specs: v0.2.0 Game wiki and content catalog

- Version: 0.2.0
- Date: 2026-12-04
- Status: agreed
- Intent: intent.md

Specs and plan written after the work, when the intent + specs -> plan rule arrived (2026-12-04).

## 1. Data model
`packages/core/src/catalog.ts`: `RESOURCES: Record<ResourceKey, {name, icon, summary, start}>`, `RESOURCE_ORDER`, `JOB_INFO: Record<Job, {name, icon, summary, produces, perTick}>`, `BIOME_INFO: Record<Biome, {name, icon, summary}>`, `claimCostFor(owned)`. Numbers only from `RULES`. Icon keys follow `docs/ASSETS.md` naming.

## 2. Rules and algorithms
No rule changes. `claimCost(state, clan)` returns `claimCostFor(ownedTiles(state, clan))`.

## 4. Server, tools and data
`tools/wiki-content.ts`: pure `generateWiki(): Map<file, markdown>` building index, resources, jobs, map, turns, rules (with the claim table for 1 to 8 owned tiles and every `RULES` key). `tools/wiki.ts` writes `docs/wiki/` (`npm run wiki`) or checks it (`--check`).

## 5. Catalog and wiki
Six generated pages with a do-not-edit header and a nav line.

## 7. Test plan
`packages/core/test/catalog.test.ts` (every entry complete and unique, numbers equal `RULES`, claim table equals the game's rule); `tools/test/wiki.test.ts` (files on disk equal the generator, no hand-written pages, links resolve). Vitest includes `tools/test`.

## 8. Files touched, by lane
core-sim: `catalog.ts`, `commands.ts`, `index.ts`, `catalog.test.ts`. docs/tools: `tools/wiki*.ts`, `tools/test/`, `docs/wiki/`, `package.json` scripts, `vitest.config.ts`, `tools/tsconfig.json`. Design docs: `docs/PLAN.md`, `docs/design/GAMEPLAY.md`, `docs/ASSETS.md`, `docs/versions/`.
