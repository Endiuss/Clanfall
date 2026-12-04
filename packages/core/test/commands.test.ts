import { describe, expect, it } from "vitest";
import fc from "fast-check";
import {
  RULES, STRUCTURES, STRUCTURE_KINDS, applyAll, applyCommand, boardNeighbors, createRun, incomeOf, kinPrice, priceOf,
  sellValue, structureAt, type Command, type RunState,
} from "../src/index.js";

const run = (seed = 1234) => createRun(seed);
const must = (s: RunState, c: Command): RunState => {
  const r = applyCommand(s, c);
  if (!r.ok) throw new Error(`${c.type} refused: ${r.error}`);
  return r.value;
};
const refuse = (s: RunState, c: Command) => {
  const r = applyCommand(s, c);
  return r.ok ? "ok" : r.error;
};
const ring = (s: RunState) => s.board.tiles.filter((t) => t.colonized && t.id !== s.board.hearth).map((t) => t.id);
const frontier = (s: RunState) => s.board.tiles.filter((t) => !t.colonized && !t.feature && boardNeighbors(s.board, t.id).some((n) => s.board.tiles[n]!.colonized)).map((t) => t.id);

describe("a new run", () => {
  it("starts in round 1 with the Longhearth's income, starting Kin and no structures", () => {
    const s = run();
    expect(s.round).toBe(1);
    expect(s.silver).toBe(RULES.hearth.silver[0]);
    expect(s.insight).toBe(RULES.hearth.insight[0]);
    expect(s.kinFree).toBe(RULES.economy.startKin);
    expect(s.kinBought).toBe(0);
    expect(s.hearthLevel).toBe(1);
    expect(s.structures).toEqual([]);
  });
});

describe("buy", () => {
  it("places a structure on an empty colonized hex and pays its price", () => {
    const s0 = run();
    const tile = ring(s0)[0]!;
    const s = must(s0, { type: "buy", kind: "spear-camp", tile });
    expect(s.silver).toBe(s0.silver - priceOf("spear-camp"));
    expect(structureAt(s, tile)).toEqual({ uid: 1, kind: "spear-camp", tile, level: 1, kin: 0 });
    expect(s.nextUid).toBe(2);
  });

  it("refuses with a reason: unknown kind, missing, uncolonized, feature, Longhearth, occupied, no silver", () => {
    const s0 = run();
    const [a, b] = ring(s0);
    expect(refuse(s0, { type: "buy", kind: "nope" as never, tile: a! })).toBe("unknown-structure");
    expect(refuse(s0, { type: "buy", kind: "field", tile: 99 })).toBe("no-such-tile");
    expect(refuse(s0, { type: "buy", kind: "field", tile: frontier(s0)[0]! })).toBe("tile-not-colonized");
    expect(refuse(s0, { type: "buy", kind: "field", tile: s0.board.hearth })).toBe("tile-occupied");
    const s1 = must(s0, { type: "buy", kind: "field", tile: a! });
    expect(refuse(s1, { type: "buy", kind: "field", tile: a! })).toBe("tile-occupied");
    const broke = { ...s1, silver: priceOf("field") - 1 };
    expect(refuse(broke, { type: "buy", kind: "field", tile: b! })).toBe("not-enough-silver");
    expect(refuse({ ...s1, silver: priceOf("field") }, { type: "buy", kind: "field", tile: b! })).toBe("ok");
    const feature = s0.board.tiles.find((t) => t.feature)!;
    const onFeature = { ...s0, board: { ...s0.board, tiles: s0.board.tiles.map((t) => (t.id === feature.id ? { ...t, colonized: true } : t)) } };
    expect(refuse(onFeature, { type: "buy", kind: "field", tile: feature.id })).toBe("tile-is-feature");
  });
});

describe("move and sell", () => {
  it("moves to an empty colonized hex, also onto its own hex; refuses an occupied one", () => {
    const [a, b, c] = ring(run());
    let s = must(run(), { type: "buy", kind: "field", tile: a! });
    s = must(s, { type: "buy", kind: "quarry", tile: b! });
    expect(refuse(s, { type: "move", uid: 1, tile: b! })).toBe("tile-occupied");
    expect(refuse(s, { type: "move", uid: 9, tile: c! })).toBe("no-such-structure");
    expect(refuse(s, { type: "move", uid: 1, tile: a! })).toBe("ok");
    s = must(s, { type: "move", uid: 1, tile: c! });
    expect(structureAt(s, c!)?.uid).toBe(1);
    expect(structureAt(s, a!)).toBeUndefined();
  });

  it("selling refunds half the price paid, rounded down, and returns every Kin", () => {
    const [a] = ring(run());
    let s = must(run(), { type: "buy", kind: "spear-camp", tile: a! });
    s = must(s, { type: "staff", uid: 1 });
    s = must(s, { type: "staff", uid: 1 });
    const before = s;
    s = must(s, { type: "sell", uid: 1 });
    expect(s.silver).toBe(before.silver + Math.floor(priceOf("spear-camp") / 2));
    expect(s.kinFree).toBe(before.kinFree + 2);
    expect(s.structures).toEqual([]);
    expect(sellValue({ uid: 1, kind: "field", tile: 0, level: 3, kin: 0 })).toBe(Math.floor((priceOf("field") * 3) / 2));
    expect(refuse(s, { type: "sell", uid: 1 })).toBe("no-such-structure");
  });
});

describe("Kin", () => {
  it("costs 3, then 2 more for each Kin bought before", () => {
    expect([0, 1, 2, 3].map(kinPrice)).toEqual([3, 5, 7, 9]);
    let s = run();
    s = must(s, { type: "buyKin" });
    s = must(s, { type: "buyKin" });
    expect(s.silver).toBe(run().silver - 3 - 5);
    expect(s.kinFree).toBe(RULES.economy.startKin + 2);
    expect(s.kinBought).toBe(2);
    expect(refuse({ ...s, silver: 6 }, { type: "buyKin" })).toBe("not-enough-silver");
    expect(refuse({ ...s, silver: 7 }, { type: "buyKin" })).toBe("ok");
  });

  it("colonizes an uncolonized hex next to the settlement", () => {
    const s0 = run();
    const t = frontier(s0)[0]!;
    const s = must(s0, { type: "colonize", tile: t });
    expect(s.board.tiles[t]!.colonized).toBe(true);
    expect(s.kinFree).toBe(s0.kinFree - 1);
    expect(refuse(s, { type: "colonize", tile: t })).toBe("tile-already-colonized");
    expect(refuse(s0, { type: "colonize", tile: 99 })).toBe("no-such-tile");
    const far = s0.board.tiles.find((x) => !x.feature && Math.max(Math.abs(x.q), Math.abs(x.r), Math.abs(x.q + x.r)) === 4)!;
    expect(refuse(s0, { type: "colonize", tile: far.id })).toBe("tile-not-adjacent");
    expect(refuse({ ...s0, kinFree: 0 }, { type: "colonize", tile: t })).toBe("no-free-kin");
    const feat = s0.board.tiles.find((x) => x.feature)!;
    expect(refuse(s0, { type: "colonize", tile: feat.id })).toBe("tile-is-feature");
  });

  it("staffs camps up to their cap and unstaffs back to the pool", () => {
    const [a, b] = ring(run());
    let s = { ...must(run(), { type: "buy", kind: "spear-camp", tile: a! }), kinFree: 5 };
    s = must(must(must(s, { type: "staff", uid: 1 }), { type: "staff", uid: 1 }), { type: "staff", uid: 1 });
    expect(s.structures[0]!.kin).toBe(3);
    expect(s.kinFree).toBe(2);
    expect(refuse(s, { type: "staff", uid: 1 })).toBe("kin-cap-reached");
    s = must(s, { type: "unstaff", uid: 1 });
    expect(s.structures[0]!.kin).toBe(2);
    expect(s.kinFree).toBe(3);
    expect(refuse({ ...s, kinFree: 0 }, { type: "staff", uid: 1 })).toBe("no-free-kin");
    s = must(s, { type: "buy", kind: "field", tile: b! });
    expect(refuse(s, { type: "staff", uid: 2 })).toBe("takes-no-kin");
    expect(refuse(s, { type: "unstaff", uid: 2 })).toBe("no-kin-to-remove");
    expect(refuse(s, { type: "staff", uid: 7 })).toBe("no-such-structure");
    expect(refuse(s, { type: "unstaff", uid: 7 })).toBe("no-such-structure");
  });
});

describe("rounds and income", () => {
  it("next round pays the Longhearth and income structures", () => {
    const s0 = run();
    const s = must(s0, { type: "nextRound" });
    expect(s.round).toBe(2);
    expect(s.silver).toBe(s0.silver + RULES.hearth.silver[0]!);
    expect(s.insight).toBe(s0.insight + RULES.hearth.insight[0]!);
  });

  it("Field pays 1, Quarry pays on Scree only (2 plus Kin up to 2), Woodshed only next to a Grove", () => {
    for (let seed = 0; seed < 400; seed++) {
      const s0 = { ...createRun(seed), silver: 100, kinFree: 5 };
      const scree = ring(s0).find((t) => s0.board.tiles[t]!.type === "scree");
      const other = ring(s0).find((t) => s0.board.tiles[t]!.type !== "scree");
      if (scree === undefined || other === undefined) continue;
      let s = must(s0, { type: "buy", kind: "quarry", tile: scree });
      s = must(must(must(s, { type: "staff", uid: 1 }), { type: "staff", uid: 1 }), { type: "buy", kind: "quarry", tile: other });
      expect(refuse(s, { type: "staff", uid: 1 })).toBe("kin-cap-reached");
      const inc = incomeOf(s);
      expect(inc.lines).toEqual([
        { source: "Longhearth", silver: 10, insight: 4 },
        { source: "Quarry", silver: 4, insight: 0 },
      ]);
      expect(inc.silver).toBe(14);
      return;
    }
    throw new Error("no seed with a Scree ring hex");
  });

  it("Field and Woodshed income", () => {
    const s0 = { ...run(), silver: 100 };
    const [a] = ring(s0);
    const s = must(s0, { type: "buy", kind: "field", tile: a! });
    expect(incomeOf(s).silver).toBe(RULES.hearth.silver[0]! + RULES.income.field);
    // A Woodshed pays only next to a Grove: find one by colonizing toward a Grove.
    for (let seed = 0; seed < 2000; seed++) {
      const r = { ...createRun(seed), silver: 100, kinFree: 3 };
      const grove = r.board.tiles.find((t) => t.feature === "grove" && boardNeighbors(r.board, t.id).some((n) => frontier(r).includes(n)));
      if (!grove) continue;
      const spot = boardNeighbors(r.board, grove.id).find((n) => frontier(r).includes(n))!;
      let w = must(r, { type: "colonize", tile: spot });
      w = must(w, { type: "buy", kind: "woodshed", tile: spot });
      expect(incomeOf(w).silver).toBe(RULES.hearth.silver[0]! + RULES.income.woodshed);
      const elsewhere = must(must(r, { type: "buy", kind: "woodshed", tile: ring(r).find((t) => !boardNeighbors(r.board, t).some((n) => r.board.tiles[n]!.feature === "grove"))! }), { type: "nextRound" });
      expect(elsewhere.silver).toBe(100 - priceOf("woodshed") + RULES.hearth.silver[0]!);
      return;
    }
    throw new Error("no seed with a reachable Grove");
  });
});

describe("invariants under random play", () => {
  const cmd: fc.Arbitrary<Command> = fc.oneof(
    fc.record({ type: fc.constant("buy" as const), kind: fc.constantFrom(...STRUCTURE_KINDS), tile: fc.integer({ min: 0, max: 60 }) }),
    fc.record({ type: fc.constant("move" as const), uid: fc.integer({ min: 1, max: 8 }), tile: fc.integer({ min: 0, max: 60 }) }),
    fc.record({ type: fc.constant("sell" as const), uid: fc.integer({ min: 1, max: 8 }) }),
    fc.constant({ type: "buyKin" } as const),
    fc.record({ type: fc.constant("colonize" as const), tile: fc.integer({ min: 0, max: 60 }) }),
    fc.record({ type: fc.constant("staff" as const), uid: fc.integer({ min: 1, max: 8 }) }),
    fc.record({ type: fc.constant("unstaff" as const), uid: fc.integer({ min: 1, max: 8 }) }),
    fc.constant({ type: "nextRound" } as const),
  );

  it("currencies never go negative, Kin are conserved, one structure per hex, only on colonized non-feature hexes", () => {
    fc.assert(fc.property(fc.integer(), fc.array(cmd, { maxLength: 60 }), (seed, cmds) => {
      const { state: s } = applyAll(createRun(seed), cmds);
      expect(s.silver).toBeGreaterThanOrEqual(0);
      expect(s.insight).toBeGreaterThanOrEqual(0);
      const placed = s.structures.reduce((n, x) => n + x.kin, 0);
      const colonizedExtra = s.board.tiles.filter((t) => t.colonized).length - 7;
      expect(s.kinFree + placed + colonizedExtra).toBe(RULES.economy.startKin + s.kinBought);
      expect(new Set(s.structures.map((x) => x.tile)).size).toBe(s.structures.length);
      for (const x of s.structures) {
        const t = s.board.tiles[x.tile]!;
        expect(t.colonized && !t.feature && t.id !== s.board.hearth).toBe(true);
        expect(x.kin).toBeLessThanOrEqual(STRUCTURES[x.kind].kinCap);
      }
    }), { numRuns: 300 });
  });

  it("applyAll reports each refusal with its index", () => {
    const { rejected } = applyAll(run(), [{ type: "sell", uid: 4 }, { type: "nextRound" }, { type: "fly" } as never]);
    expect(rejected).toEqual([{ index: 0, error: "no-such-structure" }, { index: 2, error: "unknown-command" }]);
  });
});
