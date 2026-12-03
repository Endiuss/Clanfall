// Seeded PRNG (mulberry32). The sim must never call Math.random or Date.now:
// the server replays a match from its seed and the order log, and every client
// must reach the same state bit for bit.
export type RngState = number;

export function nextRandom(state: RngState): [value: number, next: RngState] {
  const next = (state + 0x6d2b79f5) | 0;
  let t = next;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return [value, next];
}

export function nextInt(state: RngState, maxExclusive: number): [value: number, next: RngState] {
  const [v, next] = nextRandom(state);
  return [Math.floor(v * maxExclusive), next];
}
