# Specs: v0.9.0 Tags and the effect DSL

- Version: 0.9.0
- Date: 2026-12-04
- Status: agreed
- Intent: intent.md

## 1. Data model

- `packages/core/src/effects.ts`: an `Effect` is one record with a `shape`:
  - `give` (neighbouring fighters, optionally only those with a tag `to`, get `stat`),
  - `self` (this structure's own units or tower get `stat`),
  - `income` (Silver or Insight each round).
- Every amount is a `ByLevel` triple `[l1, l2, l3]`.
- Modifiers:
  - `per`: per neighbouring tag (collect), per owned tag (count), per empty colonized hex, per N Silver held, or per Kin working it (with a max);
  - `where`: on a tile type or next to a feature, mode `only`, `double` or `extra`;
  - `growth`: the amount times the rounds the structure has stood (the round shape). `Structure.age` counts those rounds; `advanceRound` adds one.
- Stats: hp, damage, armor, crit, regen, mending. Crit and regen are carried as numbers; their combat rules come in 0.10.0.
- `StructureInfo.effects` holds the list for every structure. `text` is generated from it.
- Timer and trigger shapes arrive with statuses in 0.10.0. They need combat events that do not exist yet.

## 2. Rules and algorithms

- `resolveEffects({ board, structures, silver? })` returns `{ bonus, grants, income }`:
  - `bonus`: stat bonus per structure uid;
  - `grants`: one line per effect contribution;
  - `income`: Silver and Insight per uid.
- Structures are visited in uid order, so the result never depends on array order (property test).
- Only structures that field units or a tower receive stat bonuses.
- The same bonus from several sources adds up (Q3). All values are integers.
- Battle: each unit gets base x level plus its camp's bonus:
  - Health, Damage, Armor;
  - Mending adds to a healer's heal;
  - towers add their Damage bonus.
- Hits deal `damage - armor`, at least 1. Shieldwall's old +15 Armor becomes +2/4/6 on this flat scale.
- Income: `incomeOf` reads `resolveEffects(state).income`. Per-structure income code and `RULES.income` are gone.
- `withPlacement(input, {uid} | {kind, level?}, tile)` returns the settlement with a structure moved or added.
- `placementPreview(input, what, tile)` returns preview lines:
  - the placed structure's whole bonus and income there;
  - for every other structure, the change to its bonus and income (negative when it loses);
  - lines with no change are dropped.
- `effectSummary(resolved, uid, structures)` returns `{ gives, gets }` in player words for inspect.

## 3. Client

- Inspect panel gains Gives and Gets lists (`inspect-gives`, `inspect-gets`), each hidden when empty.
- Drag preview, while dragging a shop card (not a merge) or a standing structure over a hex it can stand on:
  - every hex the placement changes gets a ring: gold for the placed hex, green for the others;
  - each ring has a label under the token, two words per line (`+20 HP`, `+1 Silver`, `-20 HP`), drawn above the ghost;
  - it clears over the shop, the sell zone, a feature, the Longhearth, an occupied hex, and on release.
- The preview reads `{ board, structures }`, the same input `sideOf` gives the battle.
- Shop cards show tags as chips (`.chip[data-tag]`). Rarity stays as the frame colour. Rules text is clamped to 4 lines; the card's title has the full text.
- Debug API:
  - `preview()`: the preview on screen;
  - `fightUnits()`: side a's units and towers as the Fight battle deploys them, each with its base stats.

## 4. Server, tools and data

None. Golden battle fixtures are regenerated, because Shieldwall's flat Armor changes them.

## 5. Catalog and wiki

- New pages: `effects.md` (shapes with a generated example each, stacking, armor) and `tags.md` (each tag and who carries it).
- Structure pages and level tables use `structureText(info, level)`.
- `structures.md` lists the generated text.

## 6. Assets

- Neighbour highlight ring and preview labels are procedural (Pixi Graphics and Text).
- Tag icons are text chips until painted art arrives (0.24.0).

## 7. Test plan

- Unit:
  - every shape, `per` and `where` mode;
  - levels a/b/c;
  - stacking;
  - non-fighters get nothing;
  - growth by age;
  - income lines;
  - generated text for every structure and level;
  - battle units carry the bonuses;
  - the preview equals the difference of two resolutions (property);
  - order independence and integer values (property);
  - preview text.
- E2E (desktop and mobile):
  - holding a Field next to a staffed Spear Camp previews `+20 HP` and `+1 Silver`; after the drop, `fightUnits` shows exactly those bonuses (acceptance 3);
  - moving the Field away previews `-20 HP`, and the battle agrees;
  - there is no preview over the Longhearth;
  - tag chips match the catalog;
  - inspect Gives and Gets match the debug API.
- Mutation >= 90 on `effects.ts` and `effect-text.ts`.

## 8. Files touched, by lane

One lane:
- `packages/core` (effects, effect-text, structures, battle, commands, types, tests);
- `apps/client` (main, inspect, board-view, debug, debug-api, index.html);
- `e2e` (effects spec, fixtures);
- `tools/wiki-content.ts`, `docs/wiki`.

## 9. Risks

- Balance shifts, because every Common and Uncommon now has live effects. The 0.20.0 balance lab tunes the numbers.
- Preview labels can crowd on small phones when many neighbours change. Each label is two words per line.
