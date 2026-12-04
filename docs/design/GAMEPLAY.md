# Clanfall gameplay design

- Date: 2026-12-04 (redesign; replaces the territory-war design of 2026-12-03)
- Status: draft, waiting for the producer's answers to the questions in each version intent
- Reference genre: the knowledge base at `/mnt/project-files/northgard-battlegrounds-kb/` (project library)

Clanfall is a **single-player roguelike settlement auto-battler with asynchronous PvP**. In one sitting
(about 25 to 35 minutes) a player builds a small hex settlement round by round, buys structures from a random
shop, draws omens from patron spirits, and watches each round's battle play out automatically against a
**ghost**: a saved snapshot of another player's settlement at the same stage of their run, or a bot settlement
when no snapshot fits. The run ends when the player collects enough Trophies, or loses all Hearths.

Numbers marked *(proposal)* are starting values for balance, not promises; each one is decided in the intent
of the version that introduces it, and every later change is a `Tune:` patch.

## IP rule

We take the genre (shop, merge, adjacency board, card draft, auto-battle, ghosts), never the content. Every
name, clan, hero, patron, structure, card, unit, number and picture in Clanfall is our own. The knowledge base
is read for mechanics only; no roster, card list, value table or art from the reference is copied. Design
reviews check new content against the knowledge base's glossary and structure list for accidental copies.

## Names (original)

| Concept | Clanfall name | Notes |
| --- | --- | --- |
| Run currency for structures, kin, shop rerolls | **Silver** | Integer. Earned each round from the Longhearth and Trade structures |
| Run currency for omens and omen rerolls | **Insight** | Integer. Earned from the Longhearth and Scholar structures |
| Worker bought in the shop | **Kin** | Colonizes a hex, staffs a camp (one unit each) or works a site |
| Starting structure | **Longhearth** | Pays income, houses the Thane, levelled only at season change |
| Clan hero | **Thane** | Fights every battle from the Longhearth, grows after every battle |
| Card phase | **Omen phase** | After the shop, before the battle |
| Cards | **Omens** | Four kinds: **Sigil** (on one structure), **Oath** (permanent, settlement-wide), **Rite** (one-off effect), **Boon** (instant Silver, Insight, Kin or devotion) |
| Card tiers | **Tier I, II, III, IV** | Priced in Insight |
| Gods | **Patrons** (spirits of the Shardlands) | Four at launch, three drawn per run |
| Favor | **Devotion** | Per patron; thresholds unlock powers and higher omen tiers |
| Win counter / lives | **Trophies / Hearths** | Last life lost gives one **Last Stand** battle |
| Seasons | **Thaw, Bloom, Harvest, Frostmoon** | Four rounds each |
| PvE round | **Hollowkin raid** | First round of each season |
| Sudden death in battle | **Rising Frost** | Ends stalemates |
| Tile types | **Meadow** (plain), **Loam** (fertile), **Scree** (rocky), **Thicket** (wild) | Plus terrain features **Grove** and **Crag** |
| Structure tags | Levy, Melee, Ranged, Healer, Beast, Arcane, Sacred, Folk, Trade, Scholar, Tower, Terrain, Support, Sellsword, Unit, Thane, Hearth | Omens and effects target tags |
| Status effects | Armor, Crit, Cleave, Burn, Poison, Chill, Regen, Mending, Thorns, Ward, Haste, Rise | Defined in "Battle" below |

## The run

- Pick a clan (0.14.0; before that every run uses a neutral clan). The run seed builds the board, the shop
  stream, the omen stream and the patron draw, so a run is replayable from seed + command log.
- Win the run at **9 Trophies** *(proposal)*. Lose a Hearth for each PvP loss; at **0 of 4 Hearths** *(proposal)*
  the player fights one **Last Stand**: win it to keep playing with 1 Hearth once per run, lose it and the run ends.
- A draw (both sides alive when Rising Frost ends the fight, or both wiped on the same tick) costs nothing and
  gives nothing *(proposal)*.
- Without draws, a run therefore lasts at most about 9 + 4 + 1 PvP rounds plus one Hollowkin raid per season, 14 to
  18 rounds. Draws change neither Trophies nor Hearths, so each draw adds a round and there is no hard maximum; a
  hard limit would need its own termination rule, agreed with the producer, before ghost pools rely on it.

## One round

1. **Income**: the Longhearth pays 10 / 12 / 14 Silver and 4 / 5 / 6 Insight at levels 1 / 2 / 3 *(proposal)*;
   structures with income effects pay on top. Unspent Silver and Insight carry over.
2. **Shop phase** (Silver): 4 offers *(proposal)*; buy, place on an empty colonized hex, move any structure,
   sell, buy a Kin, colonize a hex, staff a camp, reroll, lock. No timer.
3. **Omen phase** (Insight): 3 omen offers; buy any you can afford; reroll for Insight; Sigils are dropped on a
   structure. Skippable.
4. **Battle**: automatic, deterministic, watched at 1x / 2x / 4x or skipped.
5. **Results**: winner, Trophy or Hearth change, and per structure the damage dealt, damage taken, healing and kills.
6. After the battle the Thane grows, and on a season change the player picks one level-up (see Seasons).

## Board and placement

- Each player has a **private hex board** of radius 4 (61 hexes) *(proposal)*, generated from the seed:
  tile types (Meadow, Loam, Scree, Thicket) and terrain features (Grove, Crag) that cannot be built on but count
  as Terrain for neighbours. The start is the Longhearth in the middle and its 6 neighbours colonized; the start
  area always holds at least one Loam, Scree or Thicket hex.
- One structure per colonized hex. Structures move freely between battles. Selling refunds half the price
  (rounded down) and returns every Kin inside *(proposal)*.
- **Colonize**: spend one Kin to colonize an uncolonized hex next to the settlement.
- **Front**: the board's upper edge faces the enemy in battle. Melee belongs in front, ranged and healers behind.
- **Adjacency**: "neighbour" means the 6 touching hexes. Effects come in a few shapes (the effect DSL, 0.9.0):
  - *give*: neighbouring units/tags get X (a buff hub);
  - *collect*: this gets X per neighbouring TAG;
  - *count*: this gets X per TAG anywhere in the settlement, per empty colonized hex, or per Silver held;
  - *tile*: works only, or doubles, on a given tile type or next to a feature;
  - *timer*: every N seconds in battle;
  - *round*: at round start (income, growth);
  - *trigger*: on hit, on crit, on death, on struck.

## Economy and shop

| Rarity | Price (Silver) *(proposal)* |
| --- | --- |
| Common | 3 |
| Uncommon | 6 |
| Rare | 10 |
| Epic | 15 |
| Legendary | 22 |

Shop odds per slot by season *(proposal)*:

| Season | Common | Uncommon | Rare | Epic | Legendary |
| --- | --- | --- | --- | --- | --- |
| Thaw | 80% | 20% | 0 | 0 | 0 |
| Bloom | 50% | 35% | 12% | 3% | 0 |
| Harvest | 25% | 40% | 25% | 8% | 2% |
| Frostmoon (and later) | 10% | 25% | 30% | 23% | 12% |

- **Reroll** costs 1, 2, 4, 8, 12 Silver within a round, then 12 each *(proposal)*; resets every round.
- **Lock** keeps the current offers into the next round (free, toggle).
- **Kin** cost 3 Silver, +2 for each Kin bought earlier in the run *(proposal)*; any number per round.
- **Merge**: buying a copy of a structure you own levels it up: 2 copies make level 2, 3 copies level 3 (max).
  Units sent by a structure scale x1 / x2 / x3 in Health and Damage; effect values follow the structure's
  `a/b/c` table. Merging keeps the hex of the higher-level copy and pools its Kin (camp cap applies).
- Clan structures appear only in that clan's shop. Each structure has a pool count per rarity so offers vary.

## Structures

Three roles: **camps** (send units; one unit per staffed Kin, max 3, some camps send a fixed number),
**sites** (Arcane or Sacred places that send one big monster or act on a timer), and **support** (buffs and
income). First content set (0.4.0 to 0.9.0, Commons and Uncommons), all original:

| Structure | Rarity | Tags | Does (level 1, *proposal*) |
| --- | --- | --- | --- |
| Spear Camp | Common | Levy, Melee, Unit | Sends Spearmen; neighbouring Melee +5% Crit |
| Sling Camp | Common | Levy, Ranged, Unit | Sends Slingers (range 5) |
| Shieldwall Camp | Common | Levy, Melee, Unit | Sends Shieldbearers; neighbouring units +15 Armor |
| Herb Hut | Common | Folk, Healer, Unit | Sends Herbwives (Mending 8, range 5) |
| Field | Common | Folk, Trade, Support | +1 Silver per round; neighbouring units +20 Health; on Loam +4 Health more each round |
| Woodshed | Common | Folk, Trade, Support | Next to a Grove: +1 Silver; neighbouring Ranged +3 Damage |
| Quarry | Common | Folk, Trade | On Scree: +2 Silver, +1 per Kin working (max 2) |
| Watch Fire | Common | Tower, Ranged | Shoots every 2 s; +2 Damage per neighbouring Folk |
| Mead Hall | Uncommon | Folk, Scholar, Support | +1 Insight per neighbouring Levy; neighbouring units +1 Regen |
| Smithy | Uncommon | Folk, Support | Neighbouring units +10 Armor per Melee you own; +8 more on Scree |
| Market Square | Uncommon | Trade, Folk | +2 Silver, +1 per neighbouring Trade |
| Hunting Blind | Uncommon | Folk, Trade, Support | +1 Silver (x2 on Thicket); neighbouring units +5 Damage |
| Boar Run | Uncommon | Beast, Melee, Unit | Sends 2 Boars; +4 Damage per neighbouring Beast |
| Rune Stone | Uncommon | Sacred, Scholar | +1 Insight next to a Crag; neighbouring Healers +4 Mending |

Rares, Epics and Legendaries (sites that send Arcane monsters, Sacred timers, big hubs) arrive with content
wave 1 (0.21.0). Target at 1.0.0: about 50 structures plus 2 to 3 per clan.

## Battle

- Deterministic, integer, fixed timestep: **20 ticks per second**, at most **60 s** (1200 ticks) *(proposal)*.
- Both boards are placed front to front on one battlefield with a gap between them. Units spawn at their
  structure's hex at tick 0 (staggered by board order), walk to the nearest enemy and attack in range. Towers
  act from their hex. Structures cannot be attacked; the battle is lost by the side whose units are all dead.
- Targeting: nearest enemy unit by integer distance, ties broken by unit id. Movement on a fine grid
  (1 hex = 10 battle units), straight line with simple separation; no pathfinding beyond that in v1.
- Stats: Health, Damage, Action Speed (actions per 10 s, integer), Range, Move speed, and status effects:
  - **Armor**: flat reduction per hit (min 1 damage) *(proposal; percentage armor is the alternative)*.
  - **Crit**: % chance (seeded) to deal double damage.
  - **Cleave**: hit also deals 50% to enemies within 2 battle hexes.
  - **Burn**: stacks; each second deals stacks, then loses 1 stack. Blocked by Armor.
  - **Poison**: stacks; each second deals stacks, ignores Armor, reduced by healing received.
  - **Chill**: stacks; each stack slows action and move speed by 3%, max 60%, decays 1 per second.
  - **Regen**: Health per second. **Mending**: a healer's heal per action on the most hurt ally in range.
  - **Thorns**: damage reflected to the attacker per melee hit. **Ward**: blocks one hit per point.
  - **Haste**: temporary +% action speed. **Rise**: stands up once at half Health.
- **Rising Frost** from 40 s: every unit loses 2% of max Health per second, +2% each further second *(proposal)*.
- A battle is a pure function `battle(seed, boardA, boardB) -> { winner, ticks, events, hash }`. The client
  renders the event stream; the server reruns it to confirm the result (0.16.0).

## Seasons and Hollowkin raids

- Four rounds per season: Thaw, Bloom, Harvest, Frostmoon; after Frostmoon the cycle repeats with the
  Frostmoon shop odds and stronger raids *(proposal)*.
- The **first round of every season is a Hollowkin raid** (PvE): a fixed hand-made board per season and
  difficulty step. No Trophy, no Hearth lost; each kill pays 1 Silver *(proposal)*.
- At each season change the player levels **one** of: the Longhearth (income) or one clan skill (from 0.14.0).

## Omens and patrons

- Omen phase: 3 offers from the run's patrons and the neutral pool. Prices: Tier I 3, II 6, III 12, IV 24
  Insight *(proposal)*. Reroll 1, 2, 3, 5, 8, then 8 Insight.
- Buying a patron's omen gives +1 devotion to that patron (Boons that grant devotion give +2 / +3).
  Tier II needs 2 devotion, Tier III 4, Tier IV 7 *(proposal)*. Copy limits per run: Oaths 1, others 2.
- Each run draws **3 of the 4 patrons**, always including the clan's patron. Powers unlock at devotion 2 / 4 / 7:

| Patron | Theme | Power at 2 / 4 / 7 *(proposal)* |
| --- | --- | --- |
| **Vedra, the Stormmother** | Levy damage | Levy units +8% / +16% / +25% Damage, +10 Crit at 7 |
| **Orm, the Stonewarden** | Melee toughness | Melee units +10 / +25 / +60 Armor, +1 Ward at 7 |
| **Ilsa, the Seer** | Arcane and Scholar | Arcane units +2 / +5 / +9 Regen; +1 Insight per Scholar at 7 |
| **Skarn, the Coiled** | Crit, Poison and change | Units +8 / +16 / +25 Crit, +2 Poison on hit at 7; owns **Shapeshift** Rites (turn a structure into a random one of a higher rarity) |

Target at 1.0.0: about 30 omens per patron plus 8 neutral Boons.

## Clans and Thanes (0.14.0)

Each clan: a Thane who fights from the Longhearth and grows after every battle, three skills (levels 1 to 3,
raised at season changes), two unique structures and a starting patron with 1 devotion.

| Clan | Thane | Patron | Identity *(proposal)* |
| --- | --- | --- | --- |
| **Emberhold** | Brannoc Ashhand (+40 Health, +4 Damage, +1 Burn per battle) | Vedra | Packed melee that sets the line on fire |
| **Stonebound** | Hulda Greystone (+40 Health, +3 Damage, +15 Armor per battle) | Orm | Armor walls and Levy that pay Silver |
| **Tidecallers** | Saela Wavecrest (+30 Health, +4 Damage, +3 Crit per battle) | Skarn | Trade engine; Sellsword camps scale with Silver held |
| **Mistweavers** | Oren Fogbinder (+30 Health, +3 Damage, +2 Regen per battle) | Ilsa | Arcane monsters and healers, rewards level-3 structures |

Clans five and six (**Ashriders**, **Frostkin**) arrive in 0.23.0.

## Async PvP

- After every round the client uploads the **round snapshot** (board, levels, sigils, oaths, devotion, Thane
  stats, clan skills) and the round's command log. The server replays the commands from the run seed and
  refuses a snapshot that does not match (0.19.0).
- The opponent for round *r* is a ghost from another run at round *r* with a similar record (Trophies and Hearths
  within 1), newest first, never the player's own runs, never the same ghost twice in a run *(proposal)*.
- If no human ghost fits, a **bot ghost** is served: a board built by a balance bot with the same seed rules,
  marked as a bot in the UI *(proposal)*. Bots fill the pool from day one.
- The battle seed is derived from the run seed and round; the server re-simulates every battle and its result is
  authoritative.
- Ranked play rates players across runs (0.18.0); Free Play does not change rating.

## Look and feel

- Readable from a phone held upright: the board fills the screen, the shop and omen trays slide up from the bottom.
- Painted, warm, slightly stylised north-lands look of our own (see `docs/ASSETS.md`); hexes read clearly by
  tile type at a glance; tags shown as small icons on every structure card.
- Battles read at a glance: team colours, health bars, floating numbers off by default on mobile.

## Sources

Genre mechanics: project knowledge base `northgard-battlegrounds-kb` (REPORT.md and files 01 to 10). Only the
structure of the loop is used; all content above is original.
