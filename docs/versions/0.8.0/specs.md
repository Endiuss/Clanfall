# Specs: v0.8.0 A complete run against bots

- Version: 0.8.0
- Date: 2026-12-04
- Status: agreed
- Intent: intent.md

All three intent questions are answered (proposals accepted, 2026-12-04).

## 1. Data model

- `RunState` gains `phase` (`shop`, `last-stand`, `won`, `lost`), `trophies`, `hearths`, `lastStandUsed`,
  `history` (one `{ round, result, lastStand, hash }` per battle) and `points` (damage dealt plus healing per
  structure uid over the run). `RULES.run = { trophiesToWin: 9, hearths: 4 }` (Q1); rules v7.
- Command `fight`; refusal `run-over` for any command once the run is won or lost. `nextRound` stays as the plain
  round advance used by bots and fixtures; the player's round ends with `fight`.

## 2. Rules and algorithms

- `fight` (in `game.ts`): battle `battle(battleSeed(seed, round), sideOf(state), opponentOf(state))`.
  Win: +1 Trophy, 9 wins the run. Loss: -1 Hearth; at 0 Hearths the phase becomes `last-stand`, or `lost` if the Last
  Stand was already used. Draw: nothing. In the Last Stand a win gives 1 Hearth back and marks it used (Q2), a loss ends
  the run, a draw keeps the Last Stand for the next round. Unless the run ended, income is paid and the next round's shop
  opens (`advanceRound`, shared with `nextRound`).
- Opponent: `opponentOf(state)` is the simple bot's board after playing `round` shop phases from
  `botSeed(runSeed, round)`, so each round meets a different bot of the same stage.
- Bot (`bots/simple.ts`, `botTurn`): greedy and legal by construction (every step is checked by the rules before it is
  kept): merges first, then builds (fighters on the frontmost free hex, support at the back), staffs camps, colonizes when
  full, buys Kin for camps with room, rerolls once a round with Silver to spare.
- Best structure: the standing structure with the most points over the run.
- `applyCommand` and `applyAll` move to `game.ts`; `commands.ts` keeps `applyShopCommand`. `battleSeed` moves to
  `battle/seed.ts`. No import cycles.

## 3. Client

- HUD: Trophies x/9 and Hearths replace Next round. **Fight** opens the preview of this round's battle (the same one
  the core resolves); leaving the results applies `fight`, and the HUD says what changed.
- Last Stand: a banner and the Fight button reads "Last Stand".
- End screen: Victory or Defeat, Trophies, Hearths, won and lost battles, rounds played, best structure, **New run**.
  The tray, HUD buttons and inspect panel are hidden while it shows.
- Saving (Q3): the run log is stored in localStorage (`clanfall.run`) after every accepted command; without `?seed` the
  saved run resumes on load.
- Debug API: `autoShop()` plays the shop phase with the bot's policy through normal commands; `pendingFight()` returns
  the battle Fight will play.

## 4. Server, tools and data

None. Fixtures keep using `nextRound`, so the golden battles are unchanged.

## 5. Catalog and wiki

- New `run.md` (Trophies, Hearths, Last Stand, end screen, bots, saving). Trophies and Hearths live on that page rather
  than a separate `trophies-and-hearths.md`.
- `round.md` (Fight step), `battle.md` (the opponent is a bot), index (Run link).

## 6. Assets

Procedural: text HUD counters, banner and end screen panel.

## 7. Test plan

- Unit: run start; fight matches the viewer's battle and is recorded; win/loss/draw effects; ninth Trophy wins and
  then everything is refused; Last Stand win, loss and used-once; best structure; bot never issues a refused command
  (property, 1000 runs); bot determinism; full bot-policy runs end within 40 rounds and replay from their logs.
- e2e (desktop + mobile): Fight result equals the core's battle and lands in the HUD; a run that never builds ends in
  Defeat through the Last Stand, replays in Node, New run starts over; a bot-policy run reaches Victory with 9 Trophies
  and replays in Node; a reload resumes the run. Every spec that ended a round with Next round now presses Fight, Skip,
  Back.
- Visual: baselines updated for the new HUD.

## 8. Files touched, by lane

One lane: `packages/core`, `apps/client`, `e2e`, `tools/wiki-content.ts`, `docs/wiki`.

## 9. Risks

- Bot strength sets difficulty; tuning and smarter bots come with the bot pool (0.17.0) and balance lab (0.20.0).
