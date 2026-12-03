# Clanfall gameplay design

Clanfall plays like a Northgard-style match turned into an asynchronous 1v1: two clans land on a cold,
unexplored island, expand region by region, put villagers to work, survive winters and either outgrow or
crush the rival. This document is the target design for 1.0.0. The roadmap in `docs/PLAN.md` builds it
one version at a time; numbers here are starting values that live in `packages/core/src/rules.ts` and are
tuned with `tools/balance.ts`.

## IP rule

We borrow the genre and its proven loops (region claims, villager jobs, harsh winters, several victory
paths), never Northgard's IP. No Norse god names, no clan animals or banners from Northgard, no unit,
building, resource or event names from it, no screenshots or assets as references in the repo, no copied
UI layout. Every name below is ours. Reviewers (human and CodeRabbit path rule on `docs/` and `rules.ts`)
reject anything that reads as a copy. Where this doc says "Northgard does X", it is describing the
mechanic we take inspiration from, so agents understand the intended feel.

## Research summary (what makes the reference genre work)

From reviews and guides of Northgard (sources at the end):

- The map is split into irregular regions; each region holds only a few buildings (2 to 5), so you must
  expand. Expansion costs food and the cost rises with each region, so over-expanding before winter kills you.
- Villagers default to gathering food; assigning them to buildings (farms, fishing, hunting, wood, stone)
  is the main decision. Population grows only while the clan is happy; unhappy clans stop growing.
- Winter stops farms and raises food and firewood upkeep sharply; armies outside home territory fight worse.
- Stone is scarce and spent on building upgrades (more worker slots, better output), so upgrade choices
  shape the whole match.
- Fog of war hides the map; once explored, a region stays visible. Special regions hold bonuses but are
  guarded by hostile creatures that must be cleared first.
- Several victory paths: domination, fame, trade (merchants plus a coin treasury and harbor building),
  wisdom (loremasters unlocking all blessings), plus map-specific goals.
- Military is small and precious: a hero leader per clan, a few unit types, bonuses for controlling zones.
- Visual style: charming, hand-drawn, slightly cartoonish, muted northern palette with readable silhouettes.

## Setting and names

| Concept | Clanfall name | Notes |
| --- | --- | --- |
| The island | **the Shardlands** | A frozen island split by a fallen star; each match is a new shard |
| Region (claimable area) | **holding** | A hex cluster with building slots |
| Capital building | **Longhearth** | Destroying or occupying it is domination |
| Hero unit | **Thane** | One per clan, revives at the Longhearth |
| Happiness | **Spirit** | Gates population growth |
| Fame | **Renown** | Already in the code |
| Wisdom | **Lore** | Earned by Sages at standing stones |
| Coin | **Silver** | The code's `gold` resource is renamed `silver` in 0.7.0 |
| Winter | **the Frostmoon** | The cold season |
| Hostile creatures | **Hollowkin** | Neutral guardians of special holdings |

## Core loop (one turn)

```
plan orders (assign jobs, claim, build, upgrade, research, move armies)
  -> submit (any time before the deadline)
  -> both in, or deadline passes: the server resolves the turn deterministically
  -> economy ticks (the incremental part also accrues while you are away, capped)
  -> report: what changed, what you can now see, battles, events
```

One turn is one **month**. Twelve months make a year; three of them are the Frostmoon.

## Clans (0.20.0)

Asymmetric starting bonuses, one per clan. Three at 0.20.0, six by 0.30.0. All original.

| Clan | Fantasy | Bonus | Weakness |
| --- | --- | --- | --- |
| **Emberhold** | Smiths of the volcanic ridge | Iron and weapons cost less; Thane +20% attack | Farms produce 10% less |
| **Tidecallers** | Sea traders and fishers | Fishers +30%; Silver from trade +25% | Claiming inland holdings costs more |
| **Stonebound** | Mountain wardens | Stone +1 per quarry; defense +20% in home holdings | Slower population growth |
| Later: **Mistweavers** (lore), **Ashriders** (raids, fast movement), **Frostkin** (no winter food penalty, low spirit) | | | |

## Villager jobs

| Job | Where | Produces | Version |
| --- | --- | --- | --- |
| Gatherer (default, unassigned) | anywhere | a little food | 0.6.0 |
| Farmer | Farm | food (none in Frostmoon) | 0.1.0 (exists), farm building 0.8.0 |
| Woodcutter | Lumber camp | wood | exists |
| Miner | Quarry / Iron mine | stone, iron | exists (gold), split 0.7.0 |
| Fisher | Fishing hut (coast) | food, not affected by Frostmoon | 0.8.0 |
| Hunter | Hunting lodge (forest) | food + a little renown | 0.8.0 |
| Scout | Watchtower | reveals holdings (fog) | 0.5.0 |
| Sage | Standing stone | lore | 0.21.0 |
| Healer | Healing hut | cures sickness, +spirit | 0.12.0 |
| Smith | Forge | weapons (unit recruitment cost) | 0.16.0 |
| Merchant | Trading post | silver | 0.22.0 |
| Warrior and other units | Barracks | military | 0.16.0 |

Rules: every job beyond Gatherer needs a building slot; each building has 2 worker slots, +1 per upgrade
tier. Jobs never exceed villagers (property-tested since 0.0.0).

## Resources and sinks

| Resource | Source | Sinks |
| --- | --- | --- |
| Food | gatherers, farmers, fishers, hunters | upkeep per villager (x2 in Frostmoon), holding claims, growth |
| Wood | woodcutters | buildings, firewood upkeep in Frostmoon |
| Stone | quarry miners | building upgrades, defenses |
| Iron | iron mine miners | units, weapons, tier 3 upgrades |
| Silver | merchants, events | trade victory treasury, mercenaries, blessings |
| Renown | owned holdings, kills, monuments, hunters | renown victory, some upgrades |
| Lore | sages | research (blessings), lore victory |
| Spirit (not stored) | houses, festivals, feast hall, events | gates growth; below 0 output drops |

Every resource has at least one sink (economy-design gate). Resources are integers; no floats in state.

## Territory, holdings and building tiers

- The map is a hex grid grouped into **holdings** of 3 to 7 hexes (0.3.0). Each holding has a biome, 2 to 5
  building slots, and sometimes a feature (standing stones, hot spring, iron vein, wreck, hollowkin den).
- **Claiming** a holding (0.4.0) needs an owned neighbor, a scouted holding, and food:
  `cost = claimBase + claimStep * ownedHoldings` (rising like the reference game, food replaces today's wood).
- **Buildings** (0.8.0) occupy slots. **Tiers** (0.10.0): tier 1 costs wood; tier 2 costs wood + stone and
  adds a slot and +20% output; tier 3 costs stone + iron and adds a unique effect.
- Tier 1: House, Farm, Lumber camp, Quarry, Fishing hut, Hunting lodge, Watchtower.
- Tier 2 unlocks: Feast hall (spirit), Forge, Barracks, Storehouse (caps), Healing hut, Trading post, Standing stone.
- Tier 3 / wonders: Hall of Songs (renown victory), Beacon harbor (trade victory), Rune archive (lore victory).

## Fog of war and scouting (0.5.0)

- Each clan sees its own holdings and their neighbors. Everything else starts hidden.
- Scouts reveal one hidden holding per turn each, chosen by the player; revealed stays revealed (memory),
  but enemy armies and buildings are only shown while in current vision.
- The server never sends hidden state to a client (`pvp-backend` gate, CodeRabbit server path rule).
  The core exposes `visibleState(state, clanId)`; the client only ever renders that.

## Population and spirit (0.9.0)

- Houses add population cap. A villager is born every `growthTicks` ticks while food > 0, spirit >= 0 and
  population < cap.
- Spirit = houses and feast hall bonuses - (villagers above a comfort threshold) - events. Spirit < 0 stops
  growth and cuts output 20%.

## Seasons and the Frostmoon (0.11.0)

- Months 10, 11 and 12 are the Frostmoon. Farms produce 0, villager food upkeep x2, wood upkeep 1 per 3
  villagers (firewood), armies outside home holdings get -25% attack.
- Starvation: food at 0 with upkeep due removes one villager per turn (from 0.11.0; today it only stops output).
- The turn report warns one month before the Frostmoon with projected food and wood.

## Events (0.12.0)

Seeded, deterministic, at most one per clan per season, with a choice: Long night (more firewood),
Blight (farm output down, healers fix it), Tremor (destroy a random building unless stone is spent),
Wandering skald (renown for food), Shipwreck (wood + silver), Hollowkin raid (neutral attack). Weights in
`rules.ts`; outcomes are from `rng.ts` only.

## Military, Thane and combat (0.16.0 to 0.18.0)

- Units: **Warrior** (melee), **Spearwall** (defense), **Slinger** (ranged), **Thane** (hero, one per clan,
  revives after 2 turns at the Longhearth), later clan-specific elite units (0.20.0).
- Recruit at a Barracks with villagers + iron + silver; units cost food upkeep.
- Armies move one holding per turn (Ashriders two). Entering an enemy holding with an army puts it under
  **contest**: its buildings stop producing (zone of control, 0.17.0).
- Combat (0.18.0) is simultaneous and deterministic: each side sums `attack x count` with modifiers
  (home holding defense, Frostmoon penalty, Thane aura, clan bonus, towers), deals damage in rounds
  ordered by a seeded tiebreak, losers retreat to the nearest owned holding or die. Battle report replays it.
- Capturing a holding requires an uncontested army there at turn end and costs the attacker no food.

## Victory (0.23.0)

First to reach one wins at the end of a turn; ties go to higher renown, then lower seed-derived tiebreak.

| Victory | Condition (starting numbers) |
| --- | --- |
| Domination | Occupy the rival Longhearth for one full turn |
| Renown | 400 renown and a completed Hall of Songs |
| Trade | 3 active merchants, 600 silver in the treasury, 2,500 silver earned, and a Beacon harbor |
| Lore | 4 active sages and all blessings of one blessing tree researched, plus a Rune archive |
| Time limit | After 60 turns, highest renown wins (keeps async matches bounded) |

## Async turn rules (0.14.0)

- Both players submit orders independently; a turn resolves when both have submitted or the deadline
  passes (default 24 h, 1 h for blitz, chosen at match creation). A missing player auto-passes: their
  jobs keep running, no new actions.
- Orders are validated at submit time against the player's visible state and re-validated at resolution
  in a fixed order: research, jobs, claims, builds and upgrades, recruits, moves, combat, production
  ticks, upkeep, growth, events, victory check. Conflicting claims on the same holding both fail and both
  players keep their food (no first-mover advantage).
- Between turns the economy accrues real-time ticks up to `ticksPerTurn` (incremental part, 0.13.0), shown
  as "while you were away". The server is authoritative; the client predicts with the same core.
- Three missed deadlines in a row forfeit the match. Reconnect resumes from the order log (seed + orders).

## Look and feel

Target the reference genre's readability, in our own art: top-down 3/4 view of a hand-painted hex island,
muted northern palette (slate, moss, birch, ember orange for player 1, glacier blue for player 2),
chunky readable silhouettes, snow overlay in the Frostmoon, soft fog with painted cloud edges.
Details and the pipeline are in `docs/ASSETS.md`.

## Sources

- PC Gamer, Northgard review: https://www.pcgamer.com/northgard-review
- PC Gamer, "like a Viking-themed Age of Empires with dynamic seasons": https://www.pcgamer.com/northgard-is-like-a-viking-themed-age-of-empires-with-dynamic-seasons/
- TheGamer, beginner tips: https://www.thegamer.com/northgard-beginners-tips/
- SegmentNext, beginners guide (happiness, winter, expansion): https://segmentnext.com/northgard-beginners-guide
- TV Tropes, Northgard (victory conditions): https://tvtropes.org/pmwiki/pmwiki.php/VideoGame/Northgard
- Northgard Wiki, clans: https://northgard.fandom.com/wiki/Clans
- Gamepressure hands-on (tiles and building limits): https://www.gamepressure.com/e.asp?ID=1378
- God is a Geek review (stone and upgrades): https://godisageek.com/reviews/northgard-review/
