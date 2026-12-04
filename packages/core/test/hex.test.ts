import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { HEX_DIRECTIONS, hexCount, hexDistance, hexNeighbors, hexesInRadius } from "../src/index.js";

const hex = fc.record({ q: fc.integer({ min: -50, max: 50 }), r: fc.integer({ min: -50, max: 50 }) });

describe("hex math", () => {
  it("counts 1 + 3r(r+1) hexes in a radius, all within it, none twice", () => {
    for (const radius of [0, 1, 2, 4, 6]) {
      const hs = hexesInRadius(radius);
      expect(hs).toHaveLength(hexCount(radius));
      expect(new Set(hs.map((h) => `${h.q},${h.r}`)).size).toBe(hs.length);
      for (const h of hs) expect(hexDistance(h, { q: 0, r: 0 })).toBeLessThanOrEqual(radius);
    }
    expect(hexCount(4)).toBe(61);
  });

  it("orders hexes front row first, then left to right", () => {
    const hs = hexesInRadius(1);
    expect(hs).toEqual([
      { q: 0, r: -1 }, { q: 1, r: -1 },
      { q: -1, r: 0 }, { q: 0, r: 0 }, { q: 1, r: 0 },
      { q: -1, r: 1 }, { q: 0, r: 1 },
    ]);
  });

  it("has six distinct neighbours, each at distance 1", () => {
    fc.assert(fc.property(hex, (h) => {
      const ns = hexNeighbors(h);
      expect(ns).toHaveLength(6);
      expect(new Set(ns.map((n) => `${n.q},${n.r}`)).size).toBe(6);
      for (const n of ns) expect(hexDistance(h, n)).toBe(1);
    }));
    expect(HEX_DIRECTIONS[0]).toEqual({ q: 1, r: 0 });
  });

  it("distance is a metric: symmetric, zero only to itself, triangle inequality", () => {
    fc.assert(fc.property(hex, hex, hex, (a, b, c) => {
      expect(hexDistance(a, b)).toBe(hexDistance(b, a));
      expect(hexDistance(a, a)).toBe(0);
      if (a.q !== b.q || a.r !== b.r) expect(hexDistance(a, b)).toBeGreaterThan(0);
      expect(hexDistance(a, c)).toBeLessThanOrEqual(hexDistance(a, b) + hexDistance(b, c));
    }));
    expect(hexDistance({ q: 0, r: 0 }, { q: 2, r: -3 })).toBe(3);
    expect(hexDistance({ q: -2, r: 0 }, { q: 1, r: 2 })).toBe(5);
  });
});
