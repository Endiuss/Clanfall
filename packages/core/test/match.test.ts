import { describe, expect, it } from "vitest";
import { RULES, asPlayerId, createMatch, generateMap } from "../src/index.js";
import { A, B, newMatch } from "./helpers.js";

describe("createMatch", () => {
  it("gives each clan a capital in opposite corners", () => {
    const s = newMatch();
    expect(s.tiles[0]!.owner).toBe(A);
    expect(s.tiles[RULES.mapSize * RULES.mapSize - 1]!.owner).toBe(B);
    expect(s.tiles.filter((t) => t.owner !== null)).toHaveLength(2);
  });

  it("starts every clan with the starting economy", () => {
    const s = newMatch();
    for (const c of s.clans) {
      expect(c.resources).toEqual(RULES.startingResources);
      expect(c.villagers).toBe(RULES.startingVillagers);
      expect(c.jobs).toEqual({ farmer: RULES.startingVillagers, woodcutter: 0, miner: 0 });
    }
    expect(s.turn).toBe(0);
    expect(s.tick).toBe(0);
  });

  it("is reproducible from the seed", () => {
    expect(newMatch(7)).toEqual(newMatch(7));
    expect(newMatch(7).tiles.map((t) => t.biome)).not.toEqual(newMatch(8).tiles.map((t) => t.biome));
  });

  it("rejects anything but two players", () => {
    expect(() => createMatch(1, [A])).toThrow();
    expect(() => createMatch(1, [A, B, asPlayerId("carol")])).toThrow();
  });
});

describe("generateMap", () => {
  it("builds a symmetric 4-neighbour grid", () => {
    const [tiles] = generateMap(4, 1);
    expect(tiles).toHaveLength(16);
    expect(tiles[0]!.neighbors).toEqual([1, 4]);
    expect(tiles[5]!.neighbors).toEqual([4, 6, 1, 9]);
    expect(tiles[15]!.neighbors).toEqual([14, 11]);
    for (const t of tiles) for (const n of t.neighbors) expect(tiles[n]!.neighbors).toContain(t.id);
  });
});
