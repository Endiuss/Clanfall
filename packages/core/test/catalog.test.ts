import { describe, expect, it } from "vitest";
import { FEATURES, FEATURE_INFO, LONGHEARTH_INFO, RULES, TILE_INFO, TILE_TYPES } from "../src/index.js";

const ICON = /^[a-z]+(\.[a-z0-9-]+)+$/;

describe("catalog", () => {
  it("describes every tile type with its weight from RULES", () => {
    expect(Object.keys(TILE_INFO)).toEqual([...TILE_TYPES]);
    for (const t of TILE_TYPES) expect(TILE_INFO[t].weight).toBe(RULES.board.tileWeights[t]);
    const sum = TILE_TYPES.reduce((n, t) => n + TILE_INFO[t].weight, 0);
    expect(sum + RULES.board.featurePercent).toBe(100);
  });

  it("describes every feature", () => {
    expect(Object.keys(FEATURE_INFO)).toEqual([...FEATURES]);
  });

  it("gives every entry a unique name, a summary and a well-formed icon key", () => {
    const entries = [...Object.values(TILE_INFO), ...Object.values(FEATURE_INFO), LONGHEARTH_INFO];
    for (const e of entries) {
      expect(e.name.length).toBeGreaterThan(2);
      expect(e.summary.length).toBeGreaterThan(10);
      expect(e.icon).toMatch(ICON);
    }
    expect(new Set(entries.map((e) => e.name)).size).toBe(entries.length);
    expect(new Set(entries.map((e) => e.icon)).size).toBe(entries.length);
  });
});
