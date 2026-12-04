// Axial hex coordinates (q, r), pointy-top. The third cube coordinate is s = -q - r.
// "Front" (toward the enemy in battle) is negative r: the top of the screen.
export interface Hex {
  readonly q: number;
  readonly r: number;
}

/** The six neighbour offsets, clockwise from east. */
export const HEX_DIRECTIONS: readonly Hex[] = [
  { q: 1, r: 0 }, { q: 1, r: -1 }, { q: 0, r: -1 }, { q: -1, r: 0 }, { q: -1, r: 1 }, { q: 0, r: 1 },
];

export function hexDistance(a: Hex, b: Hex): number {
  const dq = a.q - b.q;
  const dr = a.r - b.r;
  return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2;
}

export function hexNeighbors(h: Hex): Hex[] {
  return HEX_DIRECTIONS.map((d) => ({ q: h.q + d.q, r: h.r + d.r }));
}

/** Every hex within `radius` of the origin, row by row from the front (r ascending), then q ascending. */
export function hexesInRadius(radius: number): Hex[] {
  const out: Hex[] = [];
  for (let r = -radius; r <= radius; r++) {
    for (let q = -radius; q <= radius; q++) {
      if (Math.abs(q + r) <= radius) out.push({ q, r });
    }
  }
  return out;
}

/** Number of hexes within `radius`: 1 + 3r(r+1). */
export function hexCount(radius: number): number {
  return 1 + 3 * radius * (radius + 1);
}
