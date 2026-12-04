// Every balance number lives here so it can be tuned in one file, and the mutation tests catch any untested change.
// `rulesVersion` goes up with every change to a rule; a run keeps the rules it started with (from 0.15.0).
export const RULES = {
  rulesVersion: 7,
  board: {
    /** Hexes from the centre to the edge: radius 4 is 61 hexes. */
    radius: 4,
    /** The Longhearth hex and every hex within this distance start colonized. */
    startRadius: 1,
    /** Chance in percent of each tile type on a hex without a feature. Sums with featurePercent to 100. */
    tileWeights: { meadow: 55, loam: 15, scree: 15, thicket: 10 },
    /** Chance in percent that a hex outside the start area holds a terrain feature (Grove or Crag). */
    featurePercent: 5,
  },
  /** A run: win at trophiesToWin Trophies; lose a Hearth per lost battle, then one Last Stand (0.8.0). */
  run: { trophiesToWin: 9, hearths: 4 },
  /** Longhearth income per round at levels 1, 2, 3. */
  hearth: { silver: [10, 12, 14], insight: [4, 5, 6] },
  economy: {
    /** Structure price in Silver by rarity. */
    price: { common: 3, uncommon: 6, rare: 10, epic: 15, legendary: 22 },
    /** Kin cost kinBase Silver, plus kinStep for every Kin bought earlier in the run. */
    kinBase: 3,
    kinStep: 2,
    /** Free Kin at the start of a run. */
    startKin: 2,
    /** Percent of the price paid that selling refunds (rounded down). */
    sellRefundPercent: 50,
  },
  /**
   * Structure balance, read by the catalog in structures.ts (which keeps names, tags and effect shapes).
   * kinCap: most Kin it holds (0 = none); fixedUnits: units a camp sends whatever its Kin;
   * effects: each effect's value at levels 1, 2, 3, in the order of the catalog's effects; extra: the Scree extra.
   */
  structures: {
    "spear-camp": { kinCap: 3, effects: [[5, 10, 15]] },
    "sling-camp": { kinCap: 3, effects: [] },
    "shieldwall-camp": { kinCap: 3, effects: [[2, 4, 6]] },
    "herb-hut": { kinCap: 3, effects: [] },
    field: { kinCap: 0, effects: [[1, 2, 3], [20, 40, 60], [4, 8, 12]] },
    woodshed: { kinCap: 0, effects: [[1, 2, 3], [2, 4, 6]] },
    quarry: { kinCap: 2, effects: [[2, 4, 6], [1, 2, 3]] },
    "watch-fire": { kinCap: 0, effects: [[2, 4, 6]] },
    "mead-hall": { kinCap: 0, effects: [[1, 2, 3], [1, 2, 3]] },
    smithy: { kinCap: 0, effects: [[1, 2, 3]], extra: [2, 4, 6] },
    "market-square": { kinCap: 0, effects: [[2, 4, 6], [1, 2, 3]] },
    "hunting-blind": { kinCap: 0, effects: [[1, 2, 3], [3, 6, 9]] },
    "boar-run": { kinCap: 0, fixedUnits: 2, effects: [[4, 8, 12]] },
    "rune-stone": { kinCap: 0, effects: [[1, 2, 3], [4, 8, 12]] },
  },
  shop: {
    /** Offers per round. */
    size: 4,
    /** Silver for the 1st, 2nd, ... reroll in a round; the last price repeats. */
    reroll: [1, 2, 4, 8, 12],
    /** Percent chance of each rarity (common, uncommon, rare, epic, legendary) by season; seasons arrive in 0.11.0. */
    odds: {
      thaw: [80, 20, 0, 0, 0],
      bloom: [50, 35, 12, 3, 0],
      harvest: [25, 40, 25, 8, 2],
      frostmoon: [10, 25, 30, 23, 12],
    },
  },
  /** Copies that make a structure level 2 and 3. */
  maxLevel: 3,
  battle: {
    ticksPerSecond: 20,
    /** 60 seconds. */
    maxTicks: 1200,
    /** Battle units per hex: positions, ranges and speeds are whole numbers of these. */
    hexUnits: 100,
    /** Empty hexes between the two fronts. */
    gapHexes: 2,
    /** Rising Frost from 40 s: frostBasePercent of max Health, frostStepPercent more each further second. */
    frostStartTick: 800,
    frostBasePercent: 2,
    frostStepPercent: 2,
    /** Level 1 numbers. range in battle units, speed in battle units per tick, attackTicks between actions. */
    units: {
      spearman: { hp: 60, damage: 8, armor: 2, range: 120, speed: 5, attackTicks: 20, heal: 0 },
      slinger: { hp: 35, damage: 6, armor: 0, range: 500, speed: 4, attackTicks: 24, heal: 0 },
      shieldbearer: { hp: 90, damage: 5, armor: 6, range: 120, speed: 4, attackTicks: 24, heal: 0 },
      herbwife: { hp: 40, damage: 0, armor: 0, range: 500, speed: 4, attackTicks: 30, heal: 8 },
      hearthwarden: { hp: 150, damage: 9, armor: 3, range: 120, speed: 4, attackTicks: 20, heal: 0 },
      boar: { hp: 70, damage: 9, armor: 1, range: 110, speed: 6, attackTicks: 18, heal: 0 },
    },
    towers: { "watch-fire": { damage: 10, range: 600, attackTicks: 40 } },
  },
} as const;
