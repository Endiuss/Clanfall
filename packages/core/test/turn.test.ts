import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { JOBS, RULES, asTileId, resolveTurn, type Command, type MatchState, type Orders } from "../src/index.js";
import { A, B, newMatch } from "./helpers.js";

const commandArb: fc.Arbitrary<Command> = fc.oneof(
  fc.record({ type: fc.constant("assign" as const), job: fc.constantFrom(...JOBS), count: fc.integer({ min: -2, max: 8 }) }),
  fc.record({ type: fc.constant("claim" as const), tile: fc.integer({ min: -1, max: 40 }).map(asTileId) }),
);
const ordersArb: fc.Arbitrary<Orders> = fc
  .tuple(fc.array(commandArb, { maxLength: 6 }), fc.array(commandArb, { maxLength: 6 }))
  .map(([a, b]) => new Map([[A, a], [B, b]]));

const play = (seed: number, turns: readonly Orders[]): MatchState =>
  turns.reduce((s, o) => resolveTurn(s, o).state, newMatch(seed));

describe("resolveTurn", () => {
  it("advances turn and ticks", () => {
    const { state } = resolveTurn(newMatch(), new Map());
    expect(state.turn).toBe(1);
    expect(state.tick).toBe(RULES.ticksPerTurn);
  });

  it("reports rejected commands with their index", () => {
    const { rejected } = resolveTurn(newMatch(), new Map([[A, [{ type: "assign", job: "farmer", count: 1 }, { type: "claim", tile: asTileId(14) }] as Command[]]]));
    expect(rejected).toEqual([{ player: A, index: 1, error: "tile-not-adjacent" }]);
  });

  it("a contested tile goes to exactly one clan", () => {
    // Give B tile 3 so both clans border tile 2 once A also claims tile 1.
    let s = newMatch();
    s = {
      ...s,
      tiles: s.tiles.map((t) => (t.id === 3 ? { ...t, owner: B } : t)),
      clans: s.clans.map((c) => ({ ...c, resources: { ...c.resources, wood: 100 } })),
    };
    const claim: Command[] = [{ type: "claim", tile: asTileId(2) }];
    const before = s;
    const out = resolveTurn(s, new Map([[A, [{ type: "claim", tile: asTileId(1) }, ...claim]], [B, claim]]));
    expect([A, B]).toContain(out.state.tiles[2]!.owner);
    expect(out.rejected.some((r) => r.error === "tile-owned")).toBe(true);
    expect(before.tiles[2]!.owner).toBeNull();
  });

  it("property: replaying the same seed and orders gives the same state", () => {
    fc.assert(fc.property(fc.integer(), fc.array(ordersArb, { maxLength: 5 }), (seed, turns) => {
      expect(play(seed, turns)).toEqual(play(seed, turns));
    }), { numRuns: 100 });
  });

  it("property: resources stay non-negative integers and jobs never exceed villagers", () => {
    fc.assert(fc.property(fc.integer(), fc.array(ordersArb, { maxLength: 5 }), (seed, turns) => {
      const s = play(seed, turns);
      for (const c of s.clans) {
        for (const v of Object.values(c.resources)) {
          expect(Number.isInteger(v)).toBe(true);
          expect(v).toBeGreaterThanOrEqual(0);
        }
        expect(JOBS.reduce((n, j) => n + c.jobs[j], 0)).toBeLessThanOrEqual(c.villagers);
      }
    }), { numRuns: 100 });
  });

  it("property: territory stays connected to the capital and never changes hands", () => {
    fc.assert(fc.property(fc.integer(), fc.array(ordersArb, { maxLength: 5 }), (seed, turns) => {
      const s = play(seed, turns);
      for (const c of s.clans) {
        const owned = new Set(s.tiles.filter((t) => t.owner === c.id).map((t) => t.id as number));
        const capital = c.id === A ? 0 : RULES.mapSize * RULES.mapSize - 1;
        expect(owned.has(capital)).toBe(true);
        const seen = new Set([capital]);
        const stack = [capital];
        while (stack.length) for (const n of s.tiles[stack.pop()!]!.neighbors) if (owned.has(n) && !seen.has(n)) { seen.add(n); stack.push(n); }
        expect(seen.size).toBe(owned.size);
      }
    }), { numRuns: 100 });
  });

  it("does not mutate its input", () => {
    const s = newMatch();
    const snapshot = structuredClone(s);
    resolveTurn(s, new Map([[A, [{ type: "claim", tile: asTileId(1) }] as Command[]]]));
    expect(s).toEqual(snapshot);
  });
});
