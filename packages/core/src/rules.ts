// Every balance number lives here so it can be tuned in one file, and the mutation tests catch any untested change.
// `rulesVersion` goes up with every change to a rule; a run keeps the rules it started with (from 0.15.0).
export const RULES = {
  rulesVersion: 3,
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
} as const;
