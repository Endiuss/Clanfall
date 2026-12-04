# Open questions for the producer, 2026-12-04

One batch for every intent from 0.3.0 to 1.0.0 after the redesign. Each has a proposal. Answers are recorded in each version's intent.md with their date.

**0.3.0 Settlement board**
1. Board size: radius 4 (61 hexes, 7 colonized at start) or smaller radius 3 (37 hexes) for phones? *Proposal:* Radius 4; the camera zooms to fit the colonized area.
2. Orientation: pointy-top hexes with the front edge always at the top of the screen on phone and desktop? *Proposal:* Yes, same orientation everywhere so layouts read the same.
3. Retire the prototype economy (jobs, resources, biomes, turn button) completely in this version? *Proposal:* Yes; nothing of it fits the new loop, and keeping it doubles the wiki and tests.
4. Tile mix per board: about 55% Meadow, 15% Loam, 15% Scree, 10% Thicket and 5% features (Grove, Crag)? *Proposal:* Yes as a starting value; tuned later as a patch.

**0.4.0 Structures, Kin and Silver**
1. Kin price: 3 Silver, then +2 for every Kin already bought this run, any number per round? *Proposal:* Yes; the rising price is the brake, no per-round cap.
2. Selling: refund half the price (rounded down, by level paid) and return every Kin inside? *Proposal:* Yes.
3. Undo: allow undo of the last buy or move until the next action? *Proposal:* No undo; moves are free and selling is the way back. Keeps the command log simple.
4. Longhearth income 10 / 12 / 14 Silver and 4 / 5 / 6 Insight at levels 1 / 2 / 3, unspent currency carries over? *Proposal:* Yes.

**0.5.0 Battle simulator v1**
1. Battle clock: 20 ticks per second and a 60 second cap? *Proposal:* Yes; long enough for big boards, short enough for mobile.
2. Armor: flat reduction per hit with at least 1 damage, or a percentage? *Proposal:* Flat, minimum 1 damage; easy to read on cards.
3. Draw (both wiped or both alive at the cap): no Trophy and no Hearth lost? *Proposal:* Yes.
4. Before clans exist (0.14.0), does each Longhearth send a neutral hero, the Hearthwarden, that does not grow? *Proposal:* Yes, so early battles have a front-line anchor.
5. Rising Frost from 40 s: units lose 2% max Health per second, +2% each further second? *Proposal:* Yes as a start.

**0.6.0 Battle viewer and results**
1. Default speed 1x for the first battle of a run, then remember the player's last choice? *Proposal:* Yes.
2. Floating damage numbers: on for desktop, off for phones, with a setting? *Proposal:* Yes.
3. Show the opponent's board before the fight with a Fight button, rather than starting at once? *Proposal:* Yes; the player sees what they face, then taps Fight.

**0.7.0 Shop, rerolls, lock and merging**
1. Shop size: 4 offers per round? *Proposal:* Yes; fits a phone screen.
2. Reroll ladder 1, 2, 4, 8, 12 then 12 Silver each, reset every round? *Proposal:* Yes.
3. Offer pool: weighted draws with no depletion, or a finite number of copies per run? *Proposal:* Weighted, no depletion; simpler and fair in a single-player run.
4. Buying a copy of a structure already at level 3: blocked, or placed as a new level-1 structure? *Proposal:* Placed as a new level-1 structure.

**0.8.0 A complete run against bots**
1. Run length: win at 9 Trophies, 4 Hearths, then one Last Stand battle? *Proposal:* Yes.
2. Last Stand: winning it gives 1 Hearth back (once per run), losing ends the run? *Proposal:* Yes.
3. Resume a run after reload from localStorage (until accounts in 0.15.0)? *Proposal:* Yes.

**0.9.0 Tags and the effect DSL**
1. Rules text on cards and wiki generated from the effect data only, never hand-written? *Proposal:* Yes, so the game and wiki can never disagree.
2. While dragging, preview the buffs given and received on every hex? *Proposal:* Yes, on the hex under the finger plus its neighbours.
3. Stacking: the same buff from two sources adds up, and percentage buffs add before they multiply? *Proposal:* Yes.

**0.10.0 Combat stats and status effects**
1. Chill as a slow: 3% action and move speed per stack, at most 60%, losing 1 stack per second? *Proposal:* Yes.
2. Poison: healing received removes Poison equal to half the healing? *Proposal:* Yes; Regen does not cleanse.
3. Crit: double damage, crit chance capped at 100%, extra Crit has no further effect? *Proposal:* Yes.

**0.11.0 Seasons and Hollowkin raids**
1. Season names Thaw, Bloom, Harvest, Frostmoon, four rounds each? *Proposal:* Yes.
2. Raid reward: 1 Silver per Hollowkin killed? *Proposal:* Yes.
3. After Frostmoon: repeat the four seasons with Frostmoon odds and harder raids, or one final 'Long Night' season? *Proposal:* Repeat; most runs end within four seasons anyway.
4. Season change before clans exist: the only level-up is the Longhearth (max level 3)? *Proposal:* Yes.

**0.12.0 Omens v1**
1. Omen prices by tier 3 / 6 / 12 / 24 Insight and reroll 1, 2, 3, 5, 8 then 8? *Proposal:* Yes.
2. Sigils: one per structure, a new one replaces the old after a confirm? *Proposal:* Yes.
3. Copy limits per run: Oaths 1, everything else 2? *Proposal:* Yes.
4. Before patrons arrive, offer only the neutral pool (about 16 omens, Tier I and II)? *Proposal:* Yes.

**0.13.0 Patrons and devotion**
1. Patrons Vedra the Stormmother, Orm the Stonewarden, Ilsa the Seer and Skarn the Coiled, with the themes in GAMEPLAY.md? *Proposal:* Yes.
2. Devotion thresholds 2 / 4 / 7, and 3 of 4 patrons per run? *Proposal:* Yes.
3. Skarn's Shapeshift (turn a structure into a random higher-rarity one) now, or with the content wave in 0.22.0? *Proposal:* 0.22.0, once there are enough Rares and Epics to land on.

**0.14.0 Clans and Thanes**
1. The four clans, Thanes and patrons as in GAMEPLAY.md (Emberhold/Vedra, Stonebound/Orm, Tidecallers/Skarn, Mistweavers/Ilsa)? *Proposal:* Yes.
2. One Thane per clan (no two-hero clan)? *Proposal:* Yes.
3. All four clans open from the first run (no unlocks)? *Proposal:* Yes.

**0.15.0 Accounts, saved runs and replays**
1. Guest accounts with a device token and a copyable account link, email login later (0.29.0)? *Proposal:* Yes.
2. Keep run history and replays for 90 days, ghosts for 30 days? *Proposal:* Yes.
3. Offline play: when the server is down, let the run continue locally and sync later? *Proposal:* No; show 'reconnecting' and pause, which keeps anti-cheat simple.

**0.16.0 Ghost opponents**
1. Matching: same round, Trophies and Hearths each within 1, newest first, never own runs, no repeats in a run? *Proposal:* Yes.
2. Show the opponent's display name, clan and record (no chat)? *Proposal:* Yes.
3. Bot ghosts visibly marked as 'Bot'? *Proposal:* Yes.

**0.17.0 Bot ghost pool**
1. Use bot ghosts only when no human ghost from the last 24 hours fits? *Proposal:* Yes.
2. Three bot strategies at launch (Levy rush, economy, patron focus)? *Proposal:* Yes.

**0.18.0 Ranked and Free Play**
1. Rating: an Elo-style change from final Trophies against the average ghost rating, bounded to +-40 per run? *Proposal:* Yes.
2. Rank tiers with names (for example Thrall to Jarl), or only a number? *Proposal:* Number plus five named tiers of our own.

**0.19.0 Run integrity**
1. A run whose snapshot fails verification keeps going for the player but never becomes a ghost, and is flagged? *Proposal:* Yes; no automatic bans.
2. Rate limit: at most 20 runs started per account per hour? *Proposal:* Yes.

**0.20.0 Balance lab**
1. Balance thresholds: each clan 45 to 55% run win rate; no structure in more than 60% of winning boards; no omen above 65% win rate when bought? *Proposal:* Yes as the first gate.

**0.21.0 Content wave 1: rare sites and monsters**
1. Wave size 16 (6 Rare, 6 Epic, 4 Legendary), each run seeing all rarities by Frostmoon? *Proposal:* Yes.

**0.22.0 Content wave 2: omens and Shapeshift**
1. Omen pool size at launch about 30 per patron and 8 neutral? *Proposal:* Yes.

**0.23.0 Clans five and six**
1. Clan 5 and 6 identities: Ashriders (fast Beast riders, Thicket) and Frostkin (Chill control, Crag and Scree)? *Proposal:* Yes.

**0.24.0 Art pass 1: board, structures, UI**
1. Art source: AI-generated then hand-cleaned, commissioned artist, or both? *Proposal:* AI concepts plus cleanup, with provenance per file; commission key art later.
2. Can you confirm the TexturePacker licence (CLI use) before this version? *Proposal:* Needed by 0.24.0.

**0.25.0 Art pass 2: units, effects, sound**
1. Can you confirm the Spine licence (Essential or Professional) before this version? *Proposal:* Needed by 0.25.0.
2. Music and sound: licensed library packs or generated audio? *Proposal:* Licensed library packs with provenance.

**0.26.0 Onboarding**
1. Tutorial: three scripted rounds, skippable, offered on first launch? *Proposal:* Yes.

**0.27.0 Analytics and live tuning**
1. Analytics: hosted PostHog with a consent prompt, or self-hosted? *Proposal:* Hosted PostHog EU, consent prompt, no personal data.

**0.28.0 Mobile hardening**
1. Phones: portrait only, desktop: landscape? *Proposal:* Yes.

**0.29.0 Profiles and sharing**
1. Shared replay links public to anyone with the link? *Proposal:* Yes, read-only.

**0.30.0 Closed beta**
1. Beta size and invites: about 200 players by invite code? *Proposal:* Yes.
2. Hosting: static client on Cloudflare Pages, server on Fly.io with managed Postgres? *Proposal:* Yes.

**1.0.0 Launch**
1. Where does it launch: own website, itch.io, web portals (Poki, CrazyGames), later Steam? *Proposal:* Own site plus itch.io first.
2. Business model: free, one-time price, or free with cosmetics? *Proposal:* Free with cosmetics only, never power; decide before 0.24.0 so art plans for it.
