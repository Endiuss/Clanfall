import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { nextInt, nextRandom } from "../src/index.js";

describe("rng", () => {
  it("is a pure function of its state", () => {
    fc.assert(fc.property(fc.integer(), (seed) => {
      expect(nextRandom(seed)).toEqual(nextRandom(seed));
    }));
  });

  it("returns values in [0, 1)", () => {
    fc.assert(fc.property(fc.integer(), (seed) => {
      const [v] = nextRandom(seed);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }));
  });

  it("nextInt stays within bounds", () => {
    fc.assert(fc.property(fc.integer(), fc.integer({ min: 1, max: 1000 }), (seed, max) => {
      const [v] = nextInt(seed, max);
      expect(Number.isInteger(v)).toBe(true);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(max);
    }));
  });

  it("advances its state", () => {
    const [, s1] = nextRandom(1);
    const [, s2] = nextRandom(s1);
    expect(s1).not.toBe(1);
    expect(s2).not.toBe(s1);
  });

  it("matches the mulberry32 reference value", () => {
    expect(nextRandom(0)[0]).toBeCloseTo(0.26642920868471265, 12);
  });
});
