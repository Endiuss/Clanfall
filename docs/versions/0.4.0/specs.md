# Specs: v0.4.0 Structures, Kin and Silver

- Version: 0.4.0
- Date: 2026-12-04
- Status: agreed
- Intent: intent.md

All four intent questions are answered (proposals accepted, 2026-12-04); every number below lives in `RULES`.

## 1. Data model

- `packages/core/src/structures.ts`: `Rarity`, `Tag` (17 tags), `Role` (camp, tower, support), `StructureKind` (spear-camp,
  sling-camp, shieldwall-camp, herb-hut, field, woodshed, quarry, watch-fire). `STRUCTURES[kind]` = name, rarity
  (all common), tags, role, `kinCap` (camps 3, quarry 2, others 0), icon key `structure.<kind>`, rules text.
  `priceOf(kind) = RULES.economy.price[rarity]`.
- `Structure { uid, kind, tile, level, kin }`. `RunState` gains `round`, `silver`, `insight`, `hearthLevel`, `kinFree`,
  `kinBought`, `structures`, `nextUid`. A new run: round 1, 10 Silver, 4 Insight (Longhearth level 1 income, Q4),
  2 free Kin, no structures.

## 2. Rules and algorithms

- `applyCommand(state, cmd)` is pure and returns `Result<RunState, CommandError>`; `applyAll` folds a log and reports
  each refused entry with its index. Commands: `buy {kind, tile}`, `move {uid, tile}`, `sell {uid}`, `buyKin`,
  `colonize {tile}`, `staff {uid}`, `unstaff {uid}`, `nextRound`.
- Placement: tile exists, colonized, no feature, not the Longhearth, no other structure.
- Kin price `3 + 2 * kinBought`, no per-round cap (Q1). Colonize: a free Kin, an uncolonized feature-free hex next to a
  colonized one. Staff: a free Kin into a structure below its `kinCap`; unstaff returns it.
- Sell: refund `floor(price * level * 50 / 100)` and every Kin inside (Q2). No undo (Q3).
- `nextRound`: round + 1, pay `incomeOf(state)`: Longhearth 10 / 12 / 14 Silver and 4 / 5 / 6 Insight by level (Q4),
  Field +1, Woodshed +1 next to a Grove, Quarry on Scree 2 + 1 per Kin (max 2). Currency carries over.
- Invariants (property tests): Silver and Insight never negative; `kinFree + Σ kin + colonized-by-Kin` changes only on
  `buyKin`; at most one structure per hex.

## 3. Client

- HUD: Round, Silver, Insight, Kin, `Buy Kin (price)`, `Next round`, seed; `hud-message` shows the refusal reason in
  player words (`REFUSAL` in `main.ts`).
- Build tray (`tray`, `card-<kind>`): name, price, rarity, tags, text. Drag a card onto a hex to buy there, or tap the
  card (it highlights) and tap a hex. Cards scroll sideways on touch.
- Drag a structure token to another hex to move it, or onto the sell zone to sell it; a drag that starts on a
  structure never pans. Ghost token follows the pointer.
- Inspect panel: structure name, Kin `x / cap`, and buttons colonize, add Kin, remove Kin, sell where they apply.
- Camera fit reserves the HUD (64 px) and the tray (104 px).
- Debug API: `command(cmd)`, `replay` rebuilds from the log, `inspect` adds `uid`, `kin`, `actions`;
  `stats.structureTokens`.

## 4. Server, tools and data

- `tools/replay.ts` applies a log with `applyAll`, prints refusals and the state sha256.
- `tools/fixture-gen.ts` writes `tools/fixtures/sample-run.json` (seed 4242, 9 commands, ends round 3).
- Server unchanged.

## 5. Catalog and wiki

- New pages: `structures.md`, `structure-<kind>.md` (8), `kin.md`, `currencies.md`, `round.md`; updated index, board
  (controls), rules.

## 6. Assets

- Procedural round tokens: role colour disc, two-letter mark, Kin pips, level pips. Painted art in 0.24.0.

## 7. Test plan

- Unit: command validation table for every refusal; income lines; sell value; Kin price.
- Property: invariants above over random command sequences.
- e2e (desktop + mobile): HUD at start; drag-to-build and tap-to-place; refusals; move and sell by drag; buy Kin,
  colonize, staff, unstaff, sell; next-round income; 6-structure settlement playthrough with Node replay; new visual
  baseline `settlement.png`.

## 8. Files touched, by lane

One lane: `packages/core`, `apps/client`, `tools/*.ts`, `tools/fixtures`, `e2e`, `docs/wiki`.

## 9. Risks

- Touch drag from a scrolling tray: cards use `touch-action: pan-x`, so a sideways swipe scrolls and an upward drag
  picks the card. Covered by the mobile e2e.
