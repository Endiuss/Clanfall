import { describe, expect, it } from "vitest";
import fc from "fast-check";
import {
  RARITIES, RULES, SEASONS, STRUCTURES, applyAll, applyCommand, battle, boardNeighbors, createRun, drawOffer, drawShop,
  incomeOf, mergeTarget, nextInt, poolOf, rerollPrice, rollRarity, sellValue, sideOf, structureAt,
  type Command, type RunState, type StructureKind,
} from "../src/index.js";

const must = (s: RunState, c: Command): RunState => {
  const r = applyCommand(s, c);
  if (!r.ok) throw new Error(`${c.type} refused: ${r.error}`);
  return r.value;
};
const offering = (s: RunState, kind: StructureKind, slot = 0): RunState => ({ ...s, shop: { ...s.shop, offers: s.shop.offers.map((o, i) => (i === slot ? kind : o)) } });
const ring = (s: RunState) => s.board.tiles.filter((t) => t.colonized && t.id !== s.board.hearth).map((t) => t.id);

describe("shop odds", () => {
  it("every season's odds sum to 100 and cover the five rarities", () => {
    for (const s of SEASONS) {
      expect(RULES.shop.odds[s]).toHaveLength(RARITIES.length);
      expect(RULES.shop.odds[s].reduce((a, b) => a + b, 0)).toBe(100);
    }
  });

  it("rarity frequencies over 100k seeded draws are within 1% of the table, every season", () => {
    for (const season of SEASONS) {
      const counts = new Map<string, number>();
      let rng = 12345;
      for (let i = 0; i < 100_000; i++) {
        const [r, next] = rollRarity(rng, season);
        counts.set(r, (counts.get(r) ?? 0) + 1);
        rng = next;
      }
      RARITIES.forEach((r, i) => {
        expect(Math.abs(((counts.get(r) ?? 0) / 1000) - RULES.shop.odds[season][i]!), `${season} ${r}`).toBeLessThan(1);
      });
    }
  });

  it("Thaw offers are about 80% Common and 20% Uncommon, spread over every structure of the rarity", () => {
    const seen = new Map<StructureKind, number>();
    let rng = 99;
    for (let i = 0; i < 100_000; i++) {
      const [k, next] = drawOffer(rng, "thaw");
      seen.set(k, (seen.get(k) ?? 0) + 1);
      rng = next;
    }
    const share = (rarity: string) => [...seen].filter(([k]) => STRUCTURES[k].rarity === rarity).reduce((n, [, c]) => n + c, 0) / 1000;
    expect(Math.abs(share("common") - 80)).toBeLessThan(1);
    expect(Math.abs(share("uncommon") - 20)).toBeLessThan(1);
    for (const k of [...poolOf("common"), ...poolOf("uncommon")]) expect(seen.get(k) ?? 0, k).toBeGreaterThan(1000);
  });

  it("a rarity with no structures yet falls back to the nearest lower rarity that has some", () => {
    expect(poolOf("rare")).toEqual([]);
    let rng = 7;
    for (let i = 0; i < 2000; i++) {
      const [k, next] = drawOffer(rng, "frostmoon");
      expect(["common", "uncommon"]).toContain(STRUCTURES[k].rarity);
      rng = next;
    }
  });

  it("draws are a pure function of the stream: same state, same offers", () => {
    fc.assert(fc.property(fc.integer(), (rng) => {
      expect(drawShop(rng, "thaw")).toEqual(drawShop(rng, "thaw"));
      expect(drawShop(rng, "thaw").offers).toHaveLength(RULES.shop.size);
    }));
  });
});

describe("a run's shop", () => {
  it("starts with 4 offers from its own stream, the same for the same seed", () => {
    const a = createRun(5);
    expect(a.shop).toEqual({ offers: expect.any(Array), locked: false, rerolls: 0 });
    expect(a.shop.offers).toHaveLength(4);
    expect(createRun(5)).toEqual(a);
    const differ = [6, 7, 8, 9].some((s) => JSON.stringify(createRun(s).shop.offers) !== JSON.stringify(a.shop.offers));
    expect(differ).toBe(true);
  });

  it("reroll costs 1, 2, 4, 8, 12, then 12, redraws every offer and resets at the next round", () => {
    expect([0, 1, 2, 3, 4, 5, 9].map(rerollPrice)).toEqual([1, 2, 4, 8, 12, 12, 12]);
    let s = { ...createRun(3), silver: 100 };
    let spent = 0;
    for (let i = 0; i < 7; i++) {
      const before = s;
      s = must(s, { type: "reroll" });
      spent += rerollPrice(i);
      expect(s.silver).toBe(100 - spent);
      expect(s.shop.rerolls).toBe(i + 1);
      expect(s.shopRng).not.toBe(before.shopRng);
      expect(s.shop.offers.every((o) => o !== null)).toBe(true);
    }
    expect(spent).toBe(1 + 2 + 4 + 8 + 12 + 12 + 12);
    s = must(s, { type: "nextRound" });
    expect(s.shop.rerolls).toBe(0);
    expect(applyCommand({ ...s, silver: 0 }, { type: "reroll" })).toEqual({ ok: false, error: "not-enough-silver" });
  });

  it("refills bought slots at the next round, and redraws every offer", () => {
    let s = createRun(11);
    s = must(s, { type: "buy", slot: 0, tile: ring(s)[0]! });
    expect(s.shop.offers[0]).toBeNull();
    s = must(s, { type: "nextRound" });
    expect(s.shop.offers.every((o) => o !== null)).toBe(true);
  });

  it("a locked shop survives exactly one round start, empty slots included; a reroll also unlocks", () => {
    let s = createRun(21);
    s = must(s, { type: "buy", slot: 1, tile: ring(s)[0]! });
    s = must(s, { type: "lock" });
    expect(s.shop.locked).toBe(true);
    const kept = s.shop.offers;
    s = must(s, { type: "nextRound" });
    expect(s.shop.offers).toEqual(kept);
    expect(s.shop.locked).toBe(false);
    const rng = s.shopRng;
    s = must(s, { type: "nextRound" });
    expect(s.shopRng).not.toBe(rng);
    expect(s.shop.offers.every((o) => o !== null)).toBe(true);
    s = must(must({ ...s, silver: 50 }, { type: "lock" }), { type: "lock" });
    expect(s.shop.locked).toBe(false);
    s = must(must(s, { type: "lock" }), { type: "reroll" });
    expect(s.shop.locked).toBe(false);
  });
});

describe("merging", () => {
  it("a copy merges into the structure you own, no tile needed: 2 copies level 2, 3 copies level 3, then a new level 1", () => {
    let s = { ...createRun(1), silver: 100 };
    const [a, b] = ring(s);
    s = must(offering(s, "field"), { type: "buy", slot: 0, tile: a! });
    s = must(offering(s, "field"), { type: "buy", slot: 0 });
    expect(s.structures).toEqual([{ uid: 1, kind: "field", tile: a, level: 2, kin: 0 }]);
    s = must(offering(s, "field"), { type: "buy", slot: 0, tile: b! });
    expect(s.structures).toEqual([{ uid: 1, kind: "field", tile: a, level: 3, kin: 0 }]);
    expect(mergeTarget(s, "field")).toBeUndefined();
    expect(applyCommand(offering(s, "field"), { type: "buy", slot: 0 })).toEqual({ ok: false, error: "no-such-tile" });
    s = must(offering(s, "field"), { type: "buy", slot: 0, tile: b! });
    expect(s.structures[1]).toEqual({ uid: 2, kind: "field", tile: b, level: 1, kin: 0 });
    expect(sellValue(s.structures[0]!)).toBe(Math.floor((3 * 3 * 50) / 100));
    // The level-1 copy is the merge target now, not the maxed one.
    s = must(offering(s, "field"), { type: "buy", slot: 0 });
    expect(s.structures.map((x) => x.level)).toEqual([3, 2]);
  });

  it("a merged camp keeps its hex and its Kin", () => {
    let s = { ...createRun(1), silver: 100, kinFree: 4 };
    const [a] = ring(s);
    s = must(offering(s, "spear-camp"), { type: "buy", slot: 0, tile: a! });
    s = must(must(s, { type: "staff", uid: 1 }), { type: "staff", uid: 1 });
    s = must(offering(s, "spear-camp"), { type: "buy", slot: 0 });
    expect(structureAt(s, a!)).toEqual({ uid: 1, kind: "spear-camp", tile: a, level: 2, kin: 2 });
  });

  it("three copies always become one level-3 structure, whatever else is bought in between", () => {
    const other = fc.constantFrom<StructureKind>("field", "quarry", "smithy", "rune-stone");
    fc.assert(fc.property(fc.array(fc.oneof(fc.constant("copy" as const), other), { maxLength: 6 }), (between) => {
      let s = { ...createRun(2), silver: 1000 };
      const free = () => ring(s).find((t) => !structureAt(s, t))!;
      const order: (StructureKind | "copy")[] = ["copy", ...between.filter((x) => x !== "copy").slice(0, 3)];
      order.splice(1 + (between.length % 3), 0, "copy");
      order.push("copy");
      for (const x of order) {
        const kind = x === "copy" ? "spear-camp" : x;
        s = must(offering(s, kind), { type: "buy", slot: 0, ...(mergeTarget(s, kind) ? {} : { tile: free() }) });
      }
      const camps = s.structures.filter((x) => x.kind === "spear-camp");
      expect(camps).toHaveLength(1);
      expect(camps[0]!.level).toBe(3);
    }));
  });
});

describe("Uncommon income and Boar Run", () => {
  it("Market Square pays 2 plus 1 per neighbouring Trade; Hunting Blind 1 or 2 on Thicket; all x level", () => {
    for (let seed = 0; seed < 500; seed++) {
      let s = { ...createRun(seed), silver: 100 };
      const r = ring(s);
      const centreOf = r.find((t) => r.filter((o) => boardNeighbors(s.board, t).includes(o)).length >= 2);
      if (centreOf === undefined) continue;
      const nb = r.filter((o) => boardNeighbors(s.board, centreOf).includes(o));
      s = must(offering(s, "market-square"), { type: "buy", slot: 0, tile: centreOf });
      s = must(offering(s, "field"), { type: "buy", slot: 0, tile: nb[0]! });
      s = must(offering(s, "hunting-blind"), { type: "buy", slot: 0, tile: nb[1]! });
      const lines = incomeOf(s).lines;
      expect(lines.find((l) => l.source === "Market Square")).toEqual({ source: "Market Square", silver: 2 + 2, insight: 0 });
      const blind = s.board.tiles[nb[1]!]!.type === "thicket" ? 2 : 1;
      expect(lines.find((l) => l.source === "Hunting Blind")?.silver).toBe(blind);
      s = must(offering(s, "market-square"), { type: "buy", slot: 0 });
      expect(incomeOf(s).lines.find((l) => l.source === "Market Square")?.silver).toBe((2 + 2) * 2);
      return;
    }
    throw new Error("no seed found");
  });

  it("Mead Hall pays 1 Insight per neighbouring Levy; Rune Stone 1 Insight next to a Crag only", () => {
    let s = { ...createRun(4), silver: 100 };
    const r = ring(s);
    const hall = r.find((t) => r.filter((o) => boardNeighbors(s.board, t).includes(o)).length >= 2)!;
    const nb = r.filter((o) => boardNeighbors(s.board, hall).includes(o));
    s = must(offering(s, "mead-hall"), { type: "buy", slot: 0, tile: hall });
    expect(incomeOf(s).lines.some((l) => l.source === "Mead Hall")).toBe(false);
    s = must(offering(s, "spear-camp"), { type: "buy", slot: 0, tile: nb[0]! });
    s = must(offering(s, "sling-camp"), { type: "buy", slot: 0, tile: nb[1]! });
    expect(incomeOf(s).lines.find((l) => l.source === "Mead Hall")).toEqual({ source: "Mead Hall", silver: 0, insight: 2 });
    const stone = r.find((t) => !structureAt(s, t))!;
    const nearCrag = boardNeighbors(s.board, stone).some((n) => s.board.tiles[n]!.feature === "crag");
    s = must(offering(s, "rune-stone"), { type: "buy", slot: 0, tile: stone });
    expect(incomeOf(s).lines.some((l) => l.source === "Rune Stone")).toBe(nearCrag);
    for (let seed = 0; seed < 3000; seed++) {
      const c = { ...createRun(seed), silver: 100, kinFree: 3 };
      const spot = c.board.tiles.find((t) => !t.colonized && !t.feature && boardNeighbors(c.board, t.id).some((n) => c.board.tiles[n]!.colonized) && boardNeighbors(c.board, t.id).some((n) => c.board.tiles[n]!.feature === "crag"));
      if (!spot) continue;
      const w = must(offering(must(c, { type: "colonize", tile: spot.id }), "rune-stone"), { type: "buy", slot: 0, tile: spot.id });
      expect(incomeOf(w).lines.find((l) => l.source === "Rune Stone")).toEqual({ source: "Rune Stone", silver: 0, insight: 1 });
      expect(incomeOf(w).insight).toBe(RULES.hearth.insight[0]! + 1);
      return;
    }
    throw new Error("no Crag found");
  });

  it("Boar Run sends 2 Boars with no Kin, scaled by level", () => {
    let s = { ...createRun(1), silver: 100 };
    s = must(offering(s, "boar-run"), { type: "buy", slot: 0, tile: ring(s)[0]! });
    expect(applyCommand(s, { type: "staff", uid: 1 })).toEqual({ ok: false, error: "takes-no-kin" });
    const bare = sideOf(createRun(1));
    const r = battle(1, sideOf(s), bare);
    expect(r.units.filter((u) => u.kind === "boar")).toHaveLength(2);
    s = must(offering(s, "boar-run"), { type: "buy", slot: 0 });
    const r2 = battle(1, sideOf(s), bare);
    expect(r2.units.filter((u) => u.kind === "boar").map((u) => u.maxHp)).toEqual([RULES.battle.units.boar.hp * 2, RULES.battle.units.boar.hp * 2]);
  });
});

describe("balance smoke", () => {
  it("a random bot plays 100 rounds on 20 seeds without errors, keeping every invariant", () => {
    for (let seed = 0; seed < 20; seed++) {
      let s = createRun(seed);
      let rng = seed + 1;
      const pick = (n: number) => { const [v, next] = nextInt(rng, n); rng = next; return v; };
      for (let round = 0; round < 100; round++) {
        for (let a = 0; a < 6; a++) {
          const roll = pick(10);
          const tiles = s.board.tiles.filter((t) => t.colonized && !t.feature && t.id !== s.board.hearth && !structureAt(s, t.id));
          const cmd: Command =
            roll < 4 ? { type: "buy", slot: pick(4), ...(tiles.length ? { tile: tiles[pick(tiles.length)]!.id } : {}) }
            : roll < 5 ? { type: "reroll" }
            : roll < 6 ? { type: "buyKin" }
            : roll < 7 && s.structures.length ? { type: "staff", uid: s.structures[pick(s.structures.length)]!.uid }
            : roll < 8 ? { type: "lock" }
            : roll < 9 && s.structures.length > 4 ? { type: "sell", uid: s.structures[pick(s.structures.length)]!.uid }
            : { type: "colonize", tile: pick(61) };
          s = applyAll(s, [cmd]).state;
          expect(s.silver).toBeGreaterThanOrEqual(0);
        }
        s = must(s, { type: "nextRound" });
        const tilesUsed = s.structures.map((x) => x.tile);
        expect(new Set(tilesUsed).size).toBe(tilesUsed.length);
        for (const x of s.structures) expect(x.level).toBeGreaterThanOrEqual(1), expect(x.level).toBeLessThanOrEqual(3);
      }
      expect(s.round).toBe(101);
    }
  }, 60_000);
});
