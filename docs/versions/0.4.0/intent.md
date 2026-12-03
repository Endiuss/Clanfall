# Intent: v0.4.0 Claiming holdings

- Version: 0.4.0
- Kind: feature
- Date: 2026-12-03
- Status: questions-open
- Approver: the producer (Andrei)
- Test build: http://localhost:4300/v0.4.0/ (live once `tools/test-build.sh` has run)

Status moves draft -> questions-open -> agreed -> shipped. With `specs.md` (how) and `plan.md` (the work, derived
from the two). Code starts only when the plan is `ready`.
Every change to this file after `agreed` adds a dated line to the decisions log.

Depends on the 0.3.0 answers. This intent assumes the 0.3.0 proposals are accepted: a mirrored, pointy-top hex
island of about 24 holdings, 4 biomes (plains, forest, mountain, coast), capitals on plains with 5 hexes, and
claims already made per holding (paid in wood). If any 0.3.0 answer differs, this intent is revised first.

## Ticket

Turn claiming into the expansion decision of the genre: a clan grows holding by holding, each claim costs
**food**, and every claim costs more than the last, so over-expanding starves the clan. After this version a
player taps an unowned holding next to their territory, sees a claim preview (cost, food left, next cost, or
the reason it is refused), queues the claim, and on end of turn owns the holding. Every holding also gets a
fixed number of **building slots**, stored in state and shown in the inspect panel (used from 0.6.0 for job
places and from 0.8.0 for buildings).

How it works:
- **Cost.** `claimCostFor(owned) = RULES.claimFoodBase + RULES.claimFoodStep * owned`, where `owned` is the
  number of holdings the clan owns at the moment the claim is applied (the capital counts). Starting numbers
  in `rules.ts`: `claimFoodBase: 20`, `claimFoodStep: 15`. So the first claim (owning 1) costs 35 food, then
  50, 65, 80, 95. Owning 12 holdings costs 1,210 food in total. `claimWoodPerOwnedTile` is removed.
  Wood keeps a sink only if Q2 is accepted (`claimWoodFlat: 10` added to every claim).
- **Validation** (`applyCommand`, command `{ type: "claim", holding: HoldingId }`), checked in this order, the
  first failure is the error: `holding-not-found`, `holding-owned` (any owner, including self),
  `holding-not-adjacent` (no edge-sharing neighbor owned by the player), `not-enough-food` (food < cost),
  then `not-enough-wood` if Q2 is accepted. On success the cost is paid immediately and `owner` is set.
- **Several claims per turn** are allowed (Q4). Each one is validated and priced against the state left by
  the previous command, so the second claim of a turn costs one step more, and a claim may chain through a
  holding claimed earlier in the same turn.
- **Contested claims** (Q3). In `resolveTurn`, before any command runs, the claim targets of both players are
  collected. A holding targeted by both players is contested: both claims are rejected with the new error
  `claim-contested`, nobody pays, and the holding stays unowned. Any later claim that needed that holding for
  adjacency fails normally with `holding-not-adjacent`. The seeded coin flip still orders the other commands.
- **Slots.** Each `Holding` gets `slots: number`, fixed at map generation:
  `slots = clamp(hexes - RULES.slotsHexOffset, RULES.slotsMin, RULES.slotsMax)` with `slotsHexOffset: 2`,
  `slotsMin: 2`, `slotsMax: 5`, so 3 or 4 hexes give 2 slots, 5 give 3, 6 give 4, 7 give 5. Capitals get
  `capitalBonusSlots: 1` more, so a 5-hex capital has 4 (Q5). Slots never change in this version. If 0.3.0
  shipped a placeholder slot count for the inspect panel, this rule replaces it.
- **Claim preview.** A pure core function `claimPreview(state, player, holding)` returns
  `{ ok: true, cost, foodAfter, nextCost, starveWarning }` or `{ ok: false, error, cost, shortBy? }`.
  `foodAfter` is current food minus cost; `nextCost` is the price of the claim after this one;
  `starveWarning` is true when `foodAfter` plus the clan's projected food change over one turn
  (`ticksPerTurn` x (farmers x `foodPerFarmer` - villagers x `foodPerVillager`)) is below 0 (Q6).
  The client calls it on the session preview state (confirmed state plus queued orders), so queued claims
  raise the shown cost. It does not know about the rival's orders; a contested claim is only discovered at
  resolution and is shown in the turn result as "contested, nothing paid".
- **Client.** Tapping an unowned holding opens the inspect panel with a claim block: cost in food, food after,
  next claim cost, and a Claim button. If refused, the button is disabled and the reason is shown in plain
  words (not adjacent, already owned, short by N food). A starve warning shows in warning color but does not
  block. Claimable holdings get a dashed border highlight; a queued claim shows a flag marker on the holding
  until end of turn. Owned holdings show the owner tint and a solid claim border (procedural assets below).
- **Catalog and wiki.** `claimCostFor` stays the single source for the game, preview and wiki. The catalog
  text for food and wood is updated (food pays for claims; wood text depends on Q2).
- Replay compatibility follows the 0.3.0 answer to its Q6: the cost change alters every replay hash, and
  fixtures are regenerated rather than migrated.

## Why

In the reference genre expansion is the main economic tension: land gives renown and building room, but each
new region costs food that the clan also needs to survive. Wood-paid claims never created that tension. Slots
give each holding a value beyond renown and prepare jobs (0.6.0) and buildings (0.8.0).

## Scope

- Core: food claim cost in `rules.ts` and `catalog.ts`, claim validation and errors in `commands.ts`,
  contested-claim pass in `turn.ts`, `slots` on `Holding` from `map.ts`, `claimPreview` exported from core.
- Client: claim block in the inspect panel, claimable highlight, queued-claim flag, owned border, refusal and
  starve texts, `window.__game` exposes `claimPreview` and slot counts for tests.
- Server: no API change beyond the claim command's `holding` field and the `claim-contested` rejection.
- Tools: `tools/balance.ts` strategies claim with food; `tools/replay.ts` fixtures regenerated.
- Wiki: claiming page, holdings page with the slot rule, food and turns updates.

## Out of scope

- Fog and the "claim only a scouted holding" rule (0.5.0; with adjacency it is always met, see 0.5.0).
- Using slots for jobs (0.6.0) or buildings (0.8.0), slot upgrades (0.10.0).
- Abandoning or losing holdings, capture (0.18.0), clan-specific claim modifiers (0.20.0).
- Async deadlines and server-side order validation against visible state (0.14.0).

## Wiki impact

- Pages: new `claiming.md` (rule, cost formula, cost table for 1 to 12 owned holdings, contested claims,
  preview), `holdings.md` (slot rule and slot table by hex count, capital bonus), `map.md` (claim section
  replaced by a link to claiming), `resources.md` (food and wood sinks), `turns.md` (contested-claim step,
  claims paid in food), `rules.md` (new rule keys), `index.md` (link to claiming).

## Acceptance criteria

1. `claimCostFor(n)` equals `20 + 15 * n` for n = 1..30 and the wiki cost table matches it.
2. A valid claim lowers food by exactly the cost and sets the owner; an invalid one changes nothing and
   returns the first failing error in the order listed in the ticket.
3. Two claims in one turn are priced 35 then 50 for a clan owning 1 holding; a claim through a holding claimed
   earlier the same turn is accepted.
4. When both players claim the same holding in one turn, both get `claim-contested`, both keep their food, and
   the holding stays unowned, whichever player the coin flip puts first.
5. Every generated holding has `slots` per the rule, capitals have 4, on 3 seeds (snapshot).
6. The claim preview shows cost, food after, next cost and the refusal reason; its numbers equal what the
   claim actually charges at resolution when no contest happens.
7. Property: over random command sequences, resources never go negative and each clan's territory stays
   one connected group of holdings.
8. The full-match e2e playthrough claims at least 3 holdings with food on desktop and mobile, and its order log
   replays to the same hash.

## Tests and gates

- Tests: claim cost table test, validation table test (every error, error order), multi-claim and chaining
  test, contested-claim test with both coin flip outcomes, slot rule table and capital bonus, `claimPreview`
  equals actual charge, properties (resources never negative, territory connected), e2e tap-preview-claim on
  mouse and touch, visual baselines for the claim block and borders.
- Extra gates: blast-radius review of command changes (every caller of `applyCommand`, `claimCost`,
  `resolveTurn`, the client session queue, replay and balance tools).

## Assets

Procedural: claim border (solid, per player color), claimable highlight (dashed), claim flag marker for queued
claims, contested marker in the turn result. Final palette from `docs/ASSETS.md`.

## Questions

Gaps in the logic of this intent. The lead agent asks the producer **in chat** (the project thread), each with
a proposal, and records every answer here with its date; this table is the record. Unanswered rows say `OPEN`;
no specs are agreed and no plan is made while any remain.

| # | Question (with proposal) | Answer (date) |
| --- | --- | --- |
| 1 | Claim cost numbers: `claimFoodBase` 20 and `claimFoodStep` 15, so claims cost 35, 50, 65, 80... and 12 holdings cost 1,210 food in total (about 20 turns of an all-farmer clan)? Proposal: yes, tune later with `tools/balance.ts`. | OPEN |
| 2 | Moving claims to food leaves wood with no sink until buildings in 0.8.0. Proposal: every claim also costs a flat 10 wood (`claimWoodFlat`) until 0.8.0, which removes it. | OPEN |
| 3 | Both players claim the same holding in the same turn: today the coin flip winner gets it. Proposal: adopt the design rule now, both claims fail with `claim-contested` and nobody pays. | OPEN |
| 4 | Several claims per turn: allowed, priced one after the other, and chaining through a holding claimed earlier the same turn allowed? Proposal: yes to all three. | OPEN |
| 5 | Slot rule: `slots = clamp(hexes - 2, 2, 5)` (3-4 hexes: 2, 5: 3, 6: 4, 7: 5), plus 1 bonus slot on capitals (so 4)? Proposal: yes. | OPEN |
| 6 | A claim that leaves the clan unable to feed itself this turn: refuse it, or allow it with a warning in the preview? Proposal: allow, show a starve warning (food after the claim plus one turn of projected food change below 0). | OPEN |

## Decisions log

- 2026-12-03: intent expanded from the roadmap; questions sent to the producer.
- 2026-12-04: ON HOLD. The producer says the game concept is Northgard Battlegrounds (https://northgardbattlegrounds.wiki.fextralife.com/How_a_Match_Works), not this territory design; questions withdrawn until the roadmap is redesigned from that knowledge base.
