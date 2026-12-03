import { describe, expect, it } from "vitest";
import { RULES, advance, produce } from "../src/index.js";
import { newMatch } from "./helpers.js";

describe("produce", () => {
  it("pays every job and charges food upkeep", () => {
    const s = newMatch();
    const clan = { ...s.clans[0]!, villagers: 6, jobs: { farmer: 3, woodcutter: 2, miner: 1 } };
    const next = produce(s, clan);
    expect(next.resources).toEqual({
      food: 30 + 3 * RULES.foodPerFarmer - 6 * RULES.foodPerVillager,
      wood: 20 + 2 * RULES.woodPerWoodcutter,
      gold: 0 + 1 * RULES.goldPerMiner,
      renown: 1 * RULES.renownPerTile,
    });
  });

  it("starving clans keep zero food and produce nothing", () => {
    const s = newMatch();
    const clan = { ...s.clans[0]!, resources: { food: 0, wood: 5, gold: 5, renown: 0 }, jobs: { farmer: 0, woodcutter: 3, miner: 2 } };
    const next = produce(s, clan);
    expect(next.resources.food).toBe(0);
    expect(next.resources.wood).toBe(5);
    expect(next.resources.gold).toBe(5);
  });

  it("food exactly covering upkeep is not starvation", () => {
    const s = newMatch();
    const clan = { ...s.clans[0]!, resources: { food: 5, wood: 0, gold: 0, renown: 0 }, jobs: { farmer: 0, woodcutter: 5, miner: 0 } };
    const next = produce(s, clan);
    expect(next.resources.food).toBe(0);
    expect(next.resources.wood).toBe(5 * RULES.woodPerWoodcutter);
  });
});

describe("advance", () => {
  it("runs n ticks", () => {
    const s = advance(newMatch(), 5);
    expect(s.tick).toBe(5);
    expect(s.clans[0]!.resources.renown).toBe(5);
  });

  it("zero ticks is identity", () => {
    const s = newMatch();
    expect(advance(s, 0)).toEqual(s);
  });
});
