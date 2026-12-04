# Specs: v0.7.0 Shop, rerolls, lock and merging

- Version: 0.7.0
- Date: 2026-12-04
- Status: agreed
- Intent: intent.md

All four intent questions are answered (proposals accepted, 2026-12-04).

## 1. Data model

- `RunState` gains `shop: { offers: (StructureKind | null)[], locked: boolean, rerolls: number }` (a bought slot is
  `null`) and `shopRng`, the shop's own random stream (`shopSeed(seed) = seed ^ 0x5b0ff1e5`), separate from the board's.
- Commands: `buy { slot, tile? }` replaces `buy { kind, tile }`; new `reroll` and `lock`. Refusal `no-such-offer`
  (empty or out-of-range slot) replaces `unknown-structure`. `RULES.rulesVersion` 6.
- `StructureInfo.fixedUnits?`: a camp that sends a fixed number of units without Kin (Boar Run: 2).
- Six Uncommon structures (6 Silver): Mead Hall, Smithy, Market Square, Hunting Blind, Boar Run, Rune Stone; new unit
  Boar.

## 2. Rules and algorithms

- `drawOffer(rng, season)`: roll a rarity with `RULES.shop.odds[season]` (percent), fall back to the nearest lower rarity
  that has structures, then pick uniformly within it. Draws never deplete (Q3). `seasonOf(round)` is Thaw until 0.11.0.
- Shop size 4 (Q1). `restock` redraws all offers at run start, after each reroll and at every round start unless locked.
- Reroll price `RULES.shop.reroll` = 1, 2, 4, 8, 12, then 12 (Q2); the count resets at round start.
- Lock toggles; a locked shop survives exactly one round start (it then unlocks with its offers and sold slots intact).
- Merge: `mergeTarget(state, kind)` is the owned copy of that kind with the highest level below `RULES.maxLevel` (3),
  earliest uid on ties. Buying with a target adds a level there (no tile needed); with none, the structure is placed on
  `tile` like any build. A copy bought when every owned one is level 3 is placed as a new level-1 structure (Q4).
- Level scaling (until the effect language's a/b/c tables in 0.9.0): income x level, sell value x level, unit and
  tower Health and Damage x level.
- New incomes: Market Square 2 + 1 per neighbouring Trade structure; Hunting Blind 1 (2 on Thicket); Mead Hall 1 Insight
  per neighbouring Levy structure; Rune Stone 1 Insight next to a Crag. Combat auras in their texts arrive with 0.9.0.

## 3. Client

- The tray becomes the shop: Reroll (with its price) and Lock buttons, then 4 cards `shop-<slot>` with `data-kind`,
  `data-rarity` (frame colour: Uncommon green), price, tags, text, and a **Merge → Lv N** badge when a merge target
  exists; a bought slot reads **Sold**.
- Tap a card: merge at once when it has a target (token pulses, HUD says the new level), otherwise arm tap-to-place.
  Drag a card onto a hex: build there, or merge when it has a target.
- Tokens: rarity rim colour; level pips as before; marks MH, SM, MS, HB, BR, RS for the new structures.
- Debug API: `seedOffering(kinds, from)` finds the first seed whose opening shop offers given kinds, so tests pick
  fair seeds instead of rigging the shop.

## 4. Server, tools and data

- `tools/battle-fixtures.ts` and `tools/fixture-gen.ts` build through the shop (reroll or next round until the kind is
  offered); fixtures, golden battles and the training board were regenerated.

## 5. Catalog and wiki

- New `shop.md` (offers, buy, merge, reroll ladder, lock, rarity odds, rarities with prices). Rarity and merging live
  on that page rather than separate `rarity.md` and `merging.md` pages, so the rules stay in one place.
- Structure pages gain a Levels table (and "Units it sends" for Boar Run); structures, rounds, board controls and
  currencies pages updated; units page lists the Boar.

## 6. Assets

Procedural rarity frames (cards and token rims) and level pips.

## 7. Test plan

- Unit: odds within 1% over 100k draws per season; fallback to lower rarities; reroll ladder and reset; lock survives
  one round start; merge property over random buy orders (copies -> levels, never above 3); new incomes x level; Boar
  Run fields 2 Boars with no Kin; balance smoke: a random bot plays 100 rounds on 20 seeds with no errors.
- e2e (desktop + mobile): shop of 4, reroll ladder and refusal, lock across a round, tap-to-merge with Sold and replay,
  uncommon card frame and build; build, playthrough, battle and viewer specs moved to the shop.
- Visual: settlement baselines updated for the shop tray.

## 8. Files touched, by lane

One lane: `packages/core`, `apps/client`, `tools`, `e2e`, `docs/wiki`.

## 9. Risks

- Shop randomness in tests: every e2e picks its seed with `seedOffering`, never a rigged state.
