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

describe("structure catalog", () => {
  it("has 8 Commons and 6 Uncommons, each keyed by its kind, with known tags, a role and a price from RULES", async () => {
    const { STRUCTURES, STRUCTURE_KINDS, TAGS, RARITIES, priceOf } = await import("../src/index.js");
    expect(STRUCTURE_KINDS).toHaveLength(14);
    expect(STRUCTURE_KINDS.filter((k) => STRUCTURES[k].rarity === "common")).toHaveLength(8);
    expect(STRUCTURE_KINDS.filter((k) => STRUCTURES[k].rarity === "uncommon")).toHaveLength(6);
    for (const k of STRUCTURE_KINDS) {
      const s = STRUCTURES[k];
      expect(s.kind).toBe(k);
      expect(RARITIES).toContain(s.rarity);
      expect(s.tags.length).toBeGreaterThan(0);
      for (const t of s.tags) expect(TAGS).toContain(t);
      expect(priceOf(k)).toBe(RULES.economy.price[s.rarity]);
      expect(s.icon).toBe(`structure.${k}`);
      expect(s.text.length).toBeGreaterThan(20);
      if (s.role === "camp") expect([s.fixedUnits ? 0 : s.kinCap, s.tags.includes("unit")]).toEqual([s.fixedUnits ? 0 : 3, true]);
    }
    expect(new Set(STRUCTURE_KINDS.map((k) => STRUCTURES[k].name)).size).toBe(14);
    expect(STRUCTURES["boar-run"].fixedUnits).toBe(2);
    expect(priceOf("smithy")).toBe(6);
    expect(priceOf("field")).toBe(3);
    expect(STRUCTURES.quarry.kinCap).toBe(2);
    expect(STRUCTURES.field.kinCap).toBe(0);
    expect(TAGS).toHaveLength(17);
    expect(RARITIES).toEqual(["common", "uncommon", "rare", "epic", "legendary"]);
  });
});
