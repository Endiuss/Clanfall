// Every balance number lives here so it can be tuned in one file, and the mutation tests catch any untested change.
// `rulesVersion` goes up with every change to a rule; a run keeps the rules it started with (from 0.15.0).
export const RULES = {
  rulesVersion: 4,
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
} as const;
