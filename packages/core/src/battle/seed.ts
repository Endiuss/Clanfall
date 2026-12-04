/** The seed of a run's battle in a round: fixed by the run seed and round, so a battle can be replayed. */
export function battleSeed(runSeed: number, round: number): number {
  return (Math.imul(runSeed ^ 0x6a7f3c1d, 31) + Math.imul(round, 0x9e3779b1)) >>> 0;
}
