import { describe, expect, it } from "vitest";
import { BIOME_INFO, JOBS, JOB_INFO, RESOURCES, RESOURCE_ORDER, RULES, claimCost, claimCostFor } from "../src/index.js";
import { A, newMatch } from "./helpers.js";

const ICON = /^[a-z]+(\.[a-z0-9-]+)+$/;

describe("catalog", () => {
  it("describes every resource once, in display order, with the starting amount from RULES", () => {
    expect([...RESOURCE_ORDER].sort()).toEqual(Object.keys(RULES.startingResources).sort());
    for (const k of RESOURCE_ORDER) expect(RESOURCES[k].start).toBe(RULES.startingResources[k]);
  });

  it("reads job output from RULES", () => {
    expect(JOB_INFO.farmer).toMatchObject({ produces: "food", perTick: RULES.foodPerFarmer });
    expect(JOB_INFO.woodcutter).toMatchObject({ produces: "wood", perTick: RULES.woodPerWoodcutter });
    expect(JOB_INFO.miner).toMatchObject({ produces: "gold", perTick: RULES.goldPerMiner });
    expect(Object.keys(JOB_INFO)).toEqual([...JOBS]);
  });

  it("gives every entry a unique name, a summary and a well-formed icon key", () => {
    const entries = [...Object.values(RESOURCES), ...Object.values(JOB_INFO), ...Object.values(BIOME_INFO)];
    for (const e of entries) {
      expect(e.name.length).toBeGreaterThan(2);
      expect(e.summary.length).toBeGreaterThan(10);
      expect(e.icon).toMatch(ICON);
    }
    expect(new Set(entries.map((e) => e.name)).size).toBe(entries.length);
    expect(new Set(entries.map((e) => e.icon)).size).toBe(entries.length);
  });

  it("claim cost table agrees with the rule the game applies", () => {
    const s = newMatch();
    const clan = s.clans.find((c) => c.id === A)!;
    expect(claimCost(s, clan)).toBe(claimCostFor(1));
    expect(claimCostFor(0)).toBe(0);
    expect(claimCostFor(3)).toBe(3 * RULES.claimWoodPerOwnedTile);
  });
});
