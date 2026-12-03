import { describe, expect, it } from "vitest";
import { RULES, applyCommand, asPlayerId, asTileId, claimCost, type MatchState } from "../src/index.js";
import { A, B, newMatch } from "./helpers.js";

const ok = (r: ReturnType<typeof applyCommand>): MatchState => {
  if (!r.ok) throw new Error(r.error);
  return r.value;
};

describe("assign", () => {
  it("moves villagers between jobs", () => {
    let s = ok(applyCommand(newMatch(), A, { type: "assign", job: "farmer", count: 3 }));
    s = ok(applyCommand(s, A, { type: "assign", job: "woodcutter", count: 2 }));
    expect(s.clans[0]!.jobs).toEqual({ farmer: 3, woodcutter: 2, miner: 0 });
    expect(s.clans[1]!.jobs.farmer).toBe(RULES.startingVillagers);
  });

  it("cannot employ more villagers than the clan has", () => {
    expect(applyCommand(newMatch(), A, { type: "assign", job: "miner", count: 1 })).toEqual({ ok: false, error: "not-enough-villagers" });
  });

  it("may re-assign a job up to the full population", () => {
    const s = ok(applyCommand(newMatch(), A, { type: "assign", job: "farmer", count: RULES.startingVillagers }));
    expect(s.clans[0]!.jobs.farmer).toBe(RULES.startingVillagers);
  });

  it("rejects negative and fractional counts", () => {
    expect(applyCommand(newMatch(), A, { type: "assign", job: "farmer", count: -1 })).toEqual({ ok: false, error: "invalid-count" });
    expect(applyCommand(newMatch(), A, { type: "assign", job: "farmer", count: 1.5 })).toEqual({ ok: false, error: "invalid-count" });
  });

  it("accepts zero", () => {
    expect(applyCommand(newMatch(), A, { type: "assign", job: "farmer", count: 0 }).ok).toBe(true);
  });

  it("rejects unknown players", () => {
    expect(applyCommand(newMatch(), asPlayerId("eve"), { type: "assign", job: "farmer", count: 1 })).toEqual({ ok: false, error: "unknown-player" });
  });
});

describe("claim", () => {
  it("takes an adjacent free tile and pays wood", () => {
    const before = newMatch();
    const cost = claimCost(before, before.clans[0]!);
    expect(cost).toBe(RULES.claimWoodPerOwnedTile);
    const s = ok(applyCommand(before, A, { type: "claim", tile: asTileId(1) }));
    expect(s.tiles[1]!.owner).toBe(A);
    expect(s.clans[0]!.resources.wood).toBe(20 - cost);
    expect(before.tiles[1]!.owner).toBeNull();
  });

  it("costs more as the territory grows", () => {
    const s = ok(applyCommand(newMatch(), A, { type: "claim", tile: asTileId(1) }));
    expect(claimCost(s, s.clans[0]!)).toBe(2 * RULES.claimWoodPerOwnedTile);
  });

  it("can spend exactly all wood", () => {
    let s = newMatch();
    s = { ...s, clans: s.clans.map((c) => (c.id === A ? { ...c, resources: { ...c.resources, wood: RULES.claimWoodPerOwnedTile } } : c)) };
    expect(ok(applyCommand(s, A, { type: "claim", tile: asTileId(1) })).clans[0]!.resources.wood).toBe(0);
  });

  it("refuses non-adjacent, owned, missing and unaffordable tiles", () => {
    const s = newMatch();
    expect(applyCommand(s, A, { type: "claim", tile: asTileId(14) })).toEqual({ ok: false, error: "tile-not-adjacent" });
    expect(applyCommand(s, A, { type: "claim", tile: asTileId(35) })).toEqual({ ok: false, error: "tile-owned" });
    expect(applyCommand(s, A, { type: "claim", tile: asTileId(999) })).toEqual({ ok: false, error: "tile-not-found" });
    const poor = { ...s, clans: s.clans.map((c) => (c.id === A ? { ...c, resources: { ...c.resources, wood: 9 } } : c)) };
    expect(applyCommand(poor, A, { type: "claim", tile: asTileId(1) })).toEqual({ ok: false, error: "not-enough-wood" });
    expect(applyCommand(s, B, { type: "claim", tile: asTileId(34) }).ok).toBe(true);
  });
});
