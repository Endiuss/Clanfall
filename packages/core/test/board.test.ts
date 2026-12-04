import { describe, expect, it } from "vitest";
import fc from "fast-check";
import {
  RULES, SPECIAL_TILE_TYPES, TILE_TYPES, boardNeighbors, createRun, generateBoard, hexCount, hexDistance, tileAt,
} from "../src/index.js";

const seed = fc.integer();
const origin = { q: 0, r: 0 };

describe("settlement board", () => {
  it("is a pure function of the seed", () => {
    fc.assert(fc.property(seed, (s) => { expect(generateBoard(s)).toEqual(generateBoard(s)); }), { numRuns: 200 });
  });

  it("differs between seeds", () => {
    const a = generateBoard(1).tiles.map((t) => t.type + t.feature).join();
    const b = generateBoard(2).tiles.map((t) => t.type + t.feature).join();
    expect(a).not.toBe(b);
  });

  it("has 61 hexes of radius 4, ids equal to positions, the Longhearth in the centre", () => {
    const b = generateBoard(7);
    expect(b.radius).toBe(RULES.board.radius);
    expect(b.tiles).toHaveLength(hexCount(4));
    b.tiles.forEach((t, i) => expect(t.id).toBe(i));
    const hearth = b.tiles[b.hearth]!;
    expect([hearth.q, hearth.r]).toEqual([0, 0]);
    expect(hearth.type).toBe("meadow");
    expect(hearth.feature).toBeNull();
  });

  it("colonizes exactly the Longhearth and its six neighbours, with no features there", () => {
    fc.assert(fc.property(seed, (s) => {
      const b = generateBoard(s);
      for (const t of b.tiles) {
        const d = hexDistance(t, origin);
        expect(t.colonized).toBe(d <= RULES.board.startRadius);
        if (d <= RULES.board.startRadius) expect(t.feature).toBeNull();
      }
      expect(b.tiles.filter((t) => t.colonized)).toHaveLength(7);
    }), { numRuns: 1000 });
  });

  it("always gives the start ring at least one Loam, Scree or Thicket hex", () => {
    fc.assert(fc.property(seed, (s) => {
      const ring = generateBoard(s).tiles.filter((t) => hexDistance(t, origin) === 1);
      expect(ring.some((t) => SPECIAL_TILE_TYPES.includes(t.type))).toBe(true);
    }), { numRuns: 1000 });
  });

  it("only uses known tile types and features", () => {
    fc.assert(fc.property(seed, (s) => {
      for (const t of generateBoard(s).tiles) {
        expect(TILE_TYPES).toContain(t.type);
        expect([null, "grove", "crag"]).toContain(t.feature);
      }
    }), { numRuns: 200 });
  });

  it("rolls tile types and features close to the weights over many boards", () => {
    const counts: Record<string, number> = { meadow: 0, loam: 0, scree: 0, thicket: 0 };
    let features = 0;
    let outer = 0;
    for (let s = 0; s < 2000; s++) {
      for (const t of generateBoard(s).tiles) {
        if (hexDistance(t, origin) <= RULES.board.startRadius) continue;
        outer++;
        counts[t.type]!++;
        if (t.feature) features++;
      }
    }
    const pct = (n: number) => (100 * n) / outer;
    const total = 100 - RULES.board.featurePercent;
    expect(pct(features)).toBeCloseTo(RULES.board.featurePercent, 0);
    for (const [k, w] of Object.entries(RULES.board.tileWeights)) expect(Math.abs(pct(counts[k]!) - (100 * w) / total)).toBeLessThan(1);
  });

  it("matches the golden board for seed 1234", () => {
    const b = generateBoard(1234);
    const code = b.tiles.map((t) => (t.feature ? t.feature[0]!.toUpperCase() : t.type[0])).join("");
    expect(code).toMatchSnapshot();
  });

  it("finds tiles by coordinate and lists neighbours on the board only", () => {
    const b = generateBoard(3);
    expect(tileAt(b, 0, 0)?.id).toBe(b.hearth);
    expect(tileAt(b, 5, 0)).toBeUndefined();
    expect(boardNeighbors(b, b.hearth)).toHaveLength(6);
    const corner = tileAt(b, 0, -4)!;
    expect(boardNeighbors(b, corner.id)).toHaveLength(3);
    expect(boardNeighbors(b, 999)).toEqual([]);
    for (const n of boardNeighbors(b, corner.id)) expect(hexDistance(b.tiles[n]!, corner)).toBe(1);
  });
});

describe("run", () => {
  it("starts from the seed with the current rules version", () => {
    const r = createRun(1234);
    expect(r.seed).toBe(1234);
    expect(r.rulesVersion).toBe(RULES.rulesVersion);
    expect(r.board).toEqual(generateBoard(1234));
    expect(createRun(2 ** 32 + 5).seed).toBe(5);
  });
});
