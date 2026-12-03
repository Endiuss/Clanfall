# Intent: v0.6.0 Villager jobs v2

- Version: 0.6.0
- Kind: feature
- Date: 2026-12-03
- Status: questions-open
- Approver: the producer (Andrei)
- Test build: http://localhost:4300/v0.6.0/ (live once `tools/test-build.sh` has run)

Status moves draft -> questions-open -> agreed -> shipped. With `specs.md` (how) and `plan.md` (the work, derived
from the two). Code starts only when the plan is `ready`.
Every change to this file after `agreed` adds a dated line to the decisions log.

Depends on the 0.3.0 answers (4 biomes: plains, forest, mountain, coast; capitals on plains with 5 hexes), the
0.4.0 answers (slots per holding by hex count, capital bonus slot, so a capital has 4 slots) and the 0.5.0
answers (Scout job with a per-clan cap, `visibleState` hides the rival's jobs). If any of those answers
differ, this intent is revised first.

## Ticket

Make villagers work **in holdings**. Every villager without a job is a **Gatherer** and finds a little food;
every other job needs a work place in an owned holding, and the number of places comes from the holding's
building slots. After this version a player taps one of their holdings, sees its work places (for example
"Farmer 3 / 8"), moves villagers in and out with +/-, and sees the clan totals and idle Gatherers in the HUD.
Claiming land now also means room to employ people.

How it works:
- **Jobs.** `Job` stays `"farmer" | "woodcutter" | "miner" | "scout"`. Gatherer is not stored: it is
  `villagers - assigned workers - scouts`, always >= 0.
- **Work places** (until buildings exist in 0.8.0). Each owned holding offers places for exactly one job, set
  by its biome in `RULES.biomeJob`: plains -> Farmer, forest -> Woodcutter, mountain -> Miner, coast -> Farmer
  (Q2). Places = `slots * RULES.workersPerSlot` with `workersPerSlot: 2` (the design's 2 workers per
  building). The capital also offers `RULES.capitalExtraPlaces: { woodcutter: 2, miner: 2 }` whatever its
  biome (Q3). Example: a 4-slot plains capital has 8 Farmer, 2 Woodcutter and 2 Miner places; a 3-hex forest
  holding has 4 Woodcutter places.
- **State** (Q1). `Clan.jobs` is replaced by `Clan.workers: { holding: HoldingId; job: Job; count: number }[]`
  (sorted by holding id then job, no zero entries) and `Clan.scouts: number`. Core helpers:
  `jobTotals(clan)`, `gatherers(clan)`, `placesAt(state, holding, job)`. Workers live on the clan, not on the
  holding, so `visibleState` keeps hiding the rival's jobs without extra filtering.
- **Assign command.** `{ type: "assign", job, count, holding?: HoldingId }` sets the number of villagers doing
  `job` in `holding` to `count` (scouts: no `holding`). Checked in this order: `invalid-count` (not an integer
  >= 0), `holding-not-found`, `holding-not-owned`, `job-not-offered` (the holding has no places for that job,
  or `holding` is missing for a holding job or given for scout), `job-cap-reached` (count > places, or scouts
  > `scoutCap` from 0.5.0), `not-enough-villagers` (all assigned workers plus scouts would exceed villagers).
  Lowering a count always succeeds if the count is valid; freed villagers become Gatherers.
- **Production per tick** (`economy.ts`): food changes by `farmers * foodPerFarmer + gatherers *
  RULES.foodPerGatherer - villagers * foodPerVillager`, with `foodPerGatherer: 1` (Q4). Starvation keeps the
  current rule: food clamps at 0 and woodcutters and miners produce nothing that tick; farmers and gatherers
  are part of the food sum and keep producing. Renown per holding is unchanged.
- **Scouts** keep the 0.5.0 rule: a per-clan count capped by `scoutCap`, using no slot (Q5).
- **Start of match.** The clan starts with 5 villagers as 5 Farmers in the capital (Q6), 0 Gatherers, so the
  opening economy is the same as 0.5.0.
- **Losing places.** Places can only shrink when a holding is lost or slots change, neither of which happens
  before 0.18.0 and 0.10.0; those versions define how workers are released. Villagers do not drop before
  0.11.0. The invariant is still checked by property tests from now on.
- **Client.** The old global job panel is removed. The inspect panel of an owned holding shows a "Work
  places" block: job icon, name, workers / places, and +/- buttons with 44 px touch targets; offered-but-empty
  places show greyed. Owned holdings show a small worker count badge on the map. The HUD clan bar shows
  villagers, Gatherers (with their food per turn), per-job totals, and a Scouts row with +/- (0.5.0 targeting
  unchanged). Refusals show in plain words (no free villager, holding full, job not offered here). The session
  merges repeated taps on the same holding and job into one order.
- **Catalog and wiki.** `JOB_INFO.gatherer` is added as a display entry (name Gatherer, icon
  `icon.job.gatherer`, produces food, `foodPerGatherer`) even though it is not a `Job` value; the catalog test
  checks every `Job` plus Gatherer. `BIOME_INFO` gains the job each biome offers, read from `RULES.biomeJob`.

## Why

In the reference genre the core decision is where to put each villager, and land matters because it holds the
workplaces. Today jobs are global counters with no link to the map. Tying jobs to holdings gives claims
(0.4.0) a second purpose, gives idle villagers a sensible default, and builds the shape that buildings
(0.8.0) and contested holdings (0.17.0) need.

## Scope

- Core: `Clan.workers`, `Clan.scouts`, helpers, `RULES.biomeJob`, `workersPerSlot`, `capitalExtraPlaces`,
  `foodPerGatherer`, assign command with holding, new errors, production with Gatherers, `createMatch` start
  jobs, catalog entries.
- Client: holding work-places block, map worker badges, HUD clan bar v2, removal of the global job panel,
  debug API (`window.__game`) exposes places and workers per holding.
- Tools: `tools/balance.ts` strategies assign per holding; replay fixtures regenerated (new command shape).
- Wiki: jobs page rewritten, holdings and biome tables show places.

## Out of scope

- Buildings and their worker slots (0.8.0), Fisher and Hunter (0.8.0), stone and iron split of Miner (0.7.0).
- Slot upgrades (0.10.0), population growth (0.9.0), starvation removing villagers (0.11.0).
- Releasing workers when a holding is lost (0.18.0).

## Wiki impact

- Pages: `jobs.md` rewritten (Gatherer, work places, caps, assign rules), `holdings.md` (places per holding,
  capital extra places), `map.md` (biome table gains the offered job), `resources.md` (food sources include
  Gatherers), `turns.md` (production formula with Gatherers), `rules.md` (new rule keys).

## Acceptance criteria

1. A new match gives each clan 5 Farmers in the capital and 0 Gatherers; the capital offers 8 Farmer,
   2 Woodcutter and 2 Miner places.
2. Each assign error is returned in the documented order, and a failed assign changes nothing.
3. Property: for any reachable state and every clan, workers per holding and job <= places, total workers plus
   scouts <= villagers, Gatherers >= 0, scouts <= `scoutCap`.
4. Gatherer yield: a clan with g Gatherers, f Farmers and v villagers changes food by `f*2 + g*1 - v*1` per tick
   when not starving (table test, including starving and non-starving cases).
5. Claiming a forest holding adds Woodcutter places equal to its slots x 2, visible in the inspect panel the
   same turn.
6. e2e on the mobile profile: assign and unassign every job (Farmer, Woodcutter, Miner, Scout) through the
   holding panel and HUD, reaching each refusal once.
7. The rival's workers never appear in `visibleState` or any API response (extends the 0.5.0 leak test).
8. The full-match e2e playthrough uses per-holding jobs on desktop and mobile and its order log replays to the
   same hash.

## Tests and gates

- Tests: places table per biome and slot count, capital extra places, assign validation table, Gatherer yield
  and starvation table, properties (caps, villager bound, no leak), catalog covers Gatherer, e2e holding
  job panel on mouse and touch, visual baselines for the panel, badges and HUD.
- Extra gates: e2e assign every job on mobile (criterion 6); blast-radius review of every reader of
  `Clan.jobs` (economy, client, balance, replay, wiki generator).

## Assets

Procedural resource and job icon set in the final palette: food, wood, gold, renown; Gatherer, Farmer,
Woodcutter, Miner, Scout; worker count badge. Icon keys match the catalog.

## Questions

Gaps in the logic of this intent. The lead agent asks the producer **in chat** (the project thread), each with
a proposal, and records every answer here with its date; this table is the record. Unanswered rows say `OPEN`;
no specs are agreed and no plan is made while any remain.

| # | Question (with proposal) | Answer (date) |
| --- | --- | --- |
| 1 | Where do jobs live: per holding (you put 3 Farmers in a specific holding) or as clan totals capped by the sum of places? Proposal: per holding, because buildings (0.8.0) and contested holdings (0.17.0) need workers tied to a place. | OPEN |
| 2 | Before buildings exist, each owned holding offers places for one job by biome: plains Farmer, forest Woodcutter, mountain Miner, coast Farmer (Fisher arrives in 0.8.0), 2 places per slot. Proposal: yes. | OPEN |
| 3 | A clan whose neighbors have no forest or mountain could never get wood or gold. Proposal: the capital also offers 2 Woodcutter and 2 Miner places whatever its biome. | OPEN |
| 4 | Gatherer yield: proposal 1 food per tick (`foodPerGatherer: 1`), so an idle villager feeds itself and nothing more, and Gatherers keep producing while the clan starves. | OPEN |
| 5 | Scouts: keep the 0.5.0 per-clan cap (2) with no slot until the Watchtower (0.8.0), or make them use a slot now? Proposal: keep the 0.5.0 cap. | OPEN |
| 6 | Starting jobs: 5 Farmers in the capital (same opening as today) or 5 Gatherers (the player makes the first choice)? Proposal: 5 Farmers. | OPEN |

## Decisions log

- 2026-12-03: intent expanded from the roadmap; questions sent to the producer.
- 2026-12-04: ON HOLD. The producer says the game concept is Northgard Battlegrounds (https://northgardbattlegrounds.wiki.fextralife.com/How_a_Match_Works), not this territory design; questions withdrawn until the roadmap is redesigned from that knowledge base.
