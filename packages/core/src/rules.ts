// Every balance number lives here so it can be tuned in one file, and the mutation tests catch any untested change.
// `rulesVersion` goes up with every change to a rule; a run keeps the rules it started with (from 0.15.0).
export const RULES = {
  rulesVersion: 5,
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
  /** Silver per round from income structures (the effect language replaces these in 0.9.0). */
  income: { field: 1, woodshed: 1, quarry: 2 },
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
    },
    towers: { "watch-fire": { damage: 10, range: 600, attackTicks: 40 } },
  },
} as const;
