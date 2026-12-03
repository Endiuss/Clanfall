# Intent: v0.2.0 Game wiki and content catalog

- Version: 0.2.0
- Kind: feature
- Date: 2026-12-03
- Status: agreed
- Approver: the producer (Andrei)

Written after the work started, when the intent rule was introduced. Status moves draft -> questions-open -> agreed -> shipped.

## Ticket

Give the game a player-facing wiki that can never disagree with the game. Every resource, job and biome
gets a name, a description and an icon key in one data file in core (`packages/core/src/catalog.ts`);
every number shown comes from `RULES`. A generator (`tools/wiki.ts`, `npm run wiki`) writes `docs/wiki/`
(home, resources, jobs, map, turns, rules). A test regenerates the wiki in memory and fails when the
files on disk differ, when a hand-written page is added, or when a link points to a missing page. The
claim cost formula moves into the catalog (`claimCostFor`) so the game and the wiki's claim table share it.

The version also carries the planning documents for the game: the 30-version roadmap in `docs/PLAN.md`,
the gameplay target in `docs/design/GAMEPLAY.md` (Northgard-style mechanics researched on the web, all
names original), the asset plan in `docs/ASSETS.md`, and a dated intent for every version (this folder),
with drafts for 0.3.0 to 1.0.0.

## Why

The producer wants a game wiki that stays true (no drift), a clear target for "look and behave like
Northgard" without copying it, and a plan where every version has a stated ticket.

## Scope

- `catalog.ts` with `RESOURCES`, `RESOURCE_ORDER`, `JOB_INFO`, `BIOME_INFO`, `claimCostFor`; exported from core.
- `tools/wiki-content.ts` (pure generator), `tools/wiki.ts` (writer, `--check`), `npm run wiki`, `npm run wiki:check`.
- Tests: `packages/core/test/catalog.test.ts`, `tools/test/wiki.test.ts`; vitest and the tools tsconfig include `tools/test`.
- Docs: PLAN roadmap (game only), GAMEPLAY, ASSETS, intents for 0.0.0 to 0.3.0, drafts for 0.4.0 to 1.0.0.

## Out of scope

- Any rule change (numbers stay as in 0.1.0), new content, client tooltips from the catalog (later versions),
  a hosted wiki site (the markdown renders on GitHub; publishing is a 1.0.0 item).
- Harness work (version gate, fix and intent scripts, agent docs): harness 1.0.0 to 1.2.0.

## Wiki impact

New wiki: `index.md`, `resources.md`, `jobs.md`, `map.md`, `turns.md`, `rules.md`.

- Pages: all six, created.

## Acceptance criteria

1. `npm run wiki` writes six pages; running it twice changes nothing.
2. Changing a number in `rules.ts` or a text in `catalog.ts` without regenerating makes `npm test` fail.
3. Every catalog entry has a unique name, a description and a well-formed icon key; job outputs and starting resources equal `RULES`.
4. `claimCost` in the game equals the wiki claim table.
5. `npm run ci:full` green: tests, e2e, mutation score not below 0.1.0 (94.8%).

## Tests and gates

- Tests: catalog invariants, wiki golden test, link check, existing suites unchanged.
- Result: 42 tests, 40 e2e, mutation 95.4% (2026-12-03).

## Assets

None (icon keys only, used from 0.24.0).

## Questions

Gaps in the logic of this intent. The lead agent asks the producer **in chat** (the project thread), each with
a proposal, and records every answer here with its date; this table is the record. Unanswered rows say `OPEN`;
no specs are agreed and no plan is made while any remain.

| # | Question (with proposal) | Answer (date) |
| --- | --- | --- |
| 1 | Should harness work (agent tooling) count as game versions? | No: "game is game, harness is harness"; harness has its own versions (2026-12-03, Andrei). |
| 2 | Does every version need a written intent? | Yes, a dated intent.md with the full ticket; questions about gaps go to the producer before coding (2026-12-03, Andrei). |
| 3 | Must versions update the wiki? | Yes, whenever the change affects anything in the game (2026-12-03, Andrei). |
| 4 | Where does the wiki live? | In the repo, `docs/wiki/`, generated from game data (2026-12-03, project brief). |

## Decisions log

- 2026-12-03: intent written retroactively; harness parts split out to harness 1.0.0; answers 1 to 3 from the producer.
