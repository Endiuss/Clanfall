import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import fc from "fast-check";
import {
  RULES, applyAll, battle, createRun, hexToField, isqrt, sideOf, unitStats, type BattleResult, type BattleSide, type Command,
} from "../src/index.js";

const FIX = join(import.meta.dirname, "fixtures");
const logs = Object.fromEntries(
  readdirSync(join(FIX, "boards")).map((f) => [f.replace(/\.json$/, ""), JSON.parse(readFileSync(join(FIX, "boards", f), "utf8")) as { seed: number; commands: Command[] }]),
);
const side = (name: string): BattleSide => {
  const log = logs[name];
  if (!log) throw new Error(`no board fixture ${name}`);
  const out = applyAll(createRun(log.seed), log.commands);
  if (out.rejected.length) throw new Error(`fixture ${name} has refused commands: ${JSON.stringify(out.rejected)}`);
  return sideOf(out.state);
};
const golden = JSON.parse(readFileSync(join(FIX, "battles.json"), "utf8")) as { seed: number; a: string; b: string; winner: string; ticks: number; hash: string }[];

/** A random settlement: some camps (with Kin), towers and support around the Longhearth. */
const arbSide = fc.record({
  seed: fc.integer({ min: 0, max: 1e6 }),
  picks: fc.array(fc.record({
    kind: fc.constantFrom("spear-camp", "sling-camp", "shieldwall-camp", "herb-hut", "watch-fire", "field") ,
    kin: fc.integer({ min: 0, max: 3 }),
  }), { maxLength: 6 }),
}).map(({ seed, picks }): BattleSide => {
  const s = createRun(seed);
  const ring = s.board.tiles.filter((t) => t.colonized && t.id !== s.board.hearth).map((t) => t.id);
  const structures = picks.map((p, i) => ({
    uid: i + 1, kind: p.kind, tile: ring[i]!, level: 1,
    kin: p.kind === "watch-fire" || p.kind === "field" ? 0 : p.kin,
  }));
  return { board: s.board, structures };
});

const flip = (w: string) => (w === "a" ? "b" : w === "b" ? "a" : w);

function checkInvariants(r: BattleResult): void {
  expect(r.ticks).toBeLessThanOrEqual(RULES.battle.maxTicks);
  for (const u of r.units) {
    expect(u.hp).toBeGreaterThanOrEqual(0);
    expect(u.hp).toBeLessThanOrEqual(u.maxHp);
  }
  const deathTick = new Map<number, number>();
  for (const e of r.events) if (e.e === "death") deathTick.set(e.dst, e.t);
  for (const e of r.events) {
    if (e.e === "hit" || e.e === "heal") {
      const d = deathTick.get(e.src);
      if (d !== undefined) expect(e.t, "a dead unit acted").toBeLessThanOrEqual(d);
    }
  }
  const aliveA = r.units.filter((u) => u.side === "a" && u.hp > 0).length;
  const aliveB = r.units.filter((u) => u.side === "b" && u.hp > 0).length;
  expect(r.survivors).toEqual({ a: aliveA, b: aliveB });
  if (r.winner === "a") expect(aliveB).toBe(0);
  if (r.winner === "b") expect(aliveA).toBe(0);
  if (r.winner === "draw") expect(aliveA > 0 === aliveB > 0).toBe(true);
}

/** Rebuild every unit's Health from the event log alone; it must end where the simulator did. */
function replayEvents(r: BattleResult): Map<number, number> {
  const hp = new Map(r.units.map((u) => [u.id, u.maxHp]));
  const max = new Map(r.units.map((u) => [u.id, u.maxHp]));
  let t = 0;
  let pending = new Map<number, number>();
  const flush = () => {
    for (const [id, d] of pending) hp.set(id, Math.max(0, Math.min(max.get(id)!, hp.get(id)! + d)));
    pending = new Map();
  };
  for (const e of r.events) {
    if (e.t !== t) { flush(); t = e.t; }
    if (e.e === "hit" || e.e === "bolt" || e.e === "frost") {
      if (hp.get(e.dst)! > 0) pending.set(e.dst, (pending.get(e.dst) ?? 0) - e.dmg);
    } else if (e.e === "heal") pending.set(e.dst, (pending.get(e.dst) ?? 0) + e.amount);
  }
  flush();
  return hp;
}

describe("battle basics", () => {
  it("isqrt is the floor square root", () => {
    fc.assert(fc.property(fc.integer({ min: 0, max: 2 ** 40 }), (n) => {
      const r = isqrt(n);
      expect(r * r).toBeLessThanOrEqual(n);
      expect((r + 1) * (r + 1)).toBeGreaterThan(n);
    }));
    expect(isqrt(-5)).toBe(0);
  });

  it("places side b as the point mirror of side a, fronts facing", () => {
    const b = createRun(1).board;
    expect(hexToField("a", b, 2, -1)).toEqual({ x: -(hexToField("b", b, 2, -1).x), y: -(hexToField("b", b, 2, -1).y) });
    const frontA = hexToField("a", b, 0, -b.radius).y;
    const hearthA = hexToField("a", b, 0, 0).y;
    expect(frontA).toBeLessThan(hearthA);
    expect(frontA).toBeGreaterThan(0);
    expect(hexToField("b", b, 0, -b.radius).y).toBe(-frontA);
  });

  it("two bare Longhearths: Hearthwardens trade blows until both fall together, a draw", () => {
    const r = battle(1, side("bare"), side("bare"));
    expect(r.winner).toBe("draw");
    expect(r.units.map((u) => u.kind)).toEqual(["hearthwarden", "hearthwarden"]);
    checkInvariants(r);
  });

  it("a staffed army beats a bare Longhearth, and the stats credit its camps", () => {
    const r = battle(3, side("spears"), side("bare"));
    expect(r.winner).toBe("a");
    checkInvariants(r);
    const camp = r.stats.find((s) => s.side === "a" && s.source !== "hearth")!;
    expect(camp.damageDealt).toBeGreaterThan(0);
    const kills = r.stats.filter((s) => s.side === "a").reduce((n, s) => n + s.kills, 0);
    expect(kills).toBe(1);
    const taken = r.stats.filter((s) => s.side === "b").reduce((n, s) => n + s.damageTaken, 0);
    const dealt = r.stats.filter((s) => s.side === "a").reduce((n, s) => n + s.damageDealt, 0);
    expect(dealt).toBeLessThanOrEqual(taken);
  });

  it("Armor reduces each hit but never below 1", () => {
    const r = battle(5, side("spears"), side("shields"));
    const hits = r.events.filter((e) => e.e === "hit");
    for (const h of hits) {
      const src = r.units[h.src]!;
      const dst = r.units[h.dst]!;
      const raw = unitStats(src.kind).damage * (src.maxHp / unitStats(src.kind).hp);
      expect(h.dmg).toBe(Math.max(1, raw - unitStats(dst.kind).armor));
    }
    expect(hits.length).toBeGreaterThan(0);
  });

  it("Herbwives heal hurt allies and never attack; healing never lifts Health past max", () => {
    const r = battle(9, side("healers"), side("spears"));
    const heals = r.events.filter((e) => e.e === "heal");
    expect(heals.length).toBeGreaterThan(0);
    for (const h of heals) expect(r.units[h.src]!.kind).toBe("herbwife");
    expect(r.events.some((e) => e.e === "hit" && r.units[e.src]!.kind === "herbwife")).toBe(false);
    checkInvariants(r);
  });

  it("Watch Fires shoot bolts from their hex at the tower's rate", () => {
    const r = battle(11, side("towers"), side("spears"));
    const bolts = r.events.filter((e) => e.e === "bolt" && e.tower === "a");
    expect(bolts.length).toBeGreaterThan(0);
    const bySrc = new Map<number, number[]>();
    for (const b of bolts) if (b.e === "bolt") bySrc.set(b.src, [...(bySrc.get(b.src) ?? []), b.t]);
    for (const ts of bySrc.values()) for (let i = 1; i < ts.length; i++) expect(ts[i]! - ts[i - 1]!).toBeGreaterThanOrEqual(RULES.battle.towers["watch-fire"].attackTicks);
  });

  it("Rising Frost starts at its tick, grows each second, and ends stalemates", () => {
    const r = battle(13, side("healers"), side("healers"));
    const frost = r.events.filter((e) => e.e === "frost");
    expect(frost.length).toBeGreaterThan(0);
    expect(Math.min(...frost.map((e) => e.t))).toBe(RULES.battle.frostStartTick);
    for (const e of frost) expect((e.t - RULES.battle.frostStartTick) % RULES.battle.ticksPerSecond).toBe(0);
    const first = frost.filter((e) => e.t === RULES.battle.frostStartTick);
    for (const e of first) {
      const u = r.units[e.dst]!;
      expect(e.dmg).toBe(Math.max(1, Math.floor((u.maxHp * RULES.battle.frostBasePercent) / 100)));
    }
    expect(r.ticks).toBeLessThanOrEqual(RULES.battle.maxTicks);
  });

  it("units scale with the level of the camp that sent them", () => {
    const base = side("spears");
    const lvl2: BattleSide = { ...base, structures: base.structures.map((s) => ({ ...s, level: 2 })) };
    const r = battle(1, lvl2, side("bare"));
    const spear = r.units.find((u) => u.kind === "spearman")!;
    expect(spear.maxHp).toBe(unitStats("spearman").hp * 2);
  });

  it("structures on missing tiles and empty camps send nothing", () => {
    const base = side("bare");
    const r = battle(1, { ...base, structures: [{ uid: 1, kind: "spear-camp", tile: 999, level: 1, kin: 3 }, { uid: 2, kind: "spear-camp", tile: 1, level: 1, kin: 0 }] }, base);
    expect(r.units).toHaveLength(2);
  });
});

describe("battle properties", () => {
  it("is deterministic: the same input gives the same hash 1000 times", () => {
    // A small battle keeps 1000 runs fast enough under mutation testing's instrumentation.
    const a = side("spears");
    const b = side("bare");
    const h = battle(7, a, b).hash;
    for (let i = 0; i < 1000; i++) expect(battle(7, a, b).hash).toBe(h);
  }, 60_000);

  it("is fair: swapping the sides mirrors the result", () => {
    fc.assert(fc.property(arbSide, arbSide, fc.integer({ min: 0, max: 1e6 }), (a, b, seed) => {
      const ab = battle(seed, a, b);
      const ba = battle(seed, b, a);
      expect(ba.winner).toBe(flip(ab.winner));
      expect(ba.ticks).toBe(ab.ticks);
      expect(ba.survivors).toEqual({ a: ab.survivors.b, b: ab.survivors.a });
    }), { numRuns: 60 });
  }, 60_000);

  it("always ends by the cap, keeps Health in bounds, and dead units never act", () => {
    fc.assert(fc.property(arbSide, arbSide, fc.integer({ min: 0, max: 1e6 }), (a, b, seed) => {
      checkInvariants(battle(seed, a, b));
    }), { numRuns: 60 });
  }, 60_000);

  it("the armies always meet and trade hits before Rising Frost (no unit stalls just out of range)", () => {
    fc.assert(fc.property(arbSide, arbSide, fc.integer({ min: 0, max: 1e6 }), (a, b, seed) => {
      const r = battle(seed, a, b);
      expect(r.events.some((e) => e.e === "hit" && e.t < RULES.battle.frostStartTick)).toBe(true);
    }), { numRuns: 60 });
  }, 60_000);

  it("the event log replays to the same final Health for every unit", () => {
    fc.assert(fc.property(arbSide, arbSide, (a, b) => {
      const r = battle(1, a, b);
      const hp = replayEvents(r);
      for (const u of r.units) expect(hp.get(u.id)).toBe(u.hp);
    }), { numRuns: 40 });
  }, 60_000);
});

describe("golden battles", () => {
  it("has five committed fixtures", () => expect(golden).toHaveLength(5));
  for (const g of golden) {
    it(`${g.a} vs ${g.b} (seed ${g.seed}) keeps its winner, length and hash`, () => {
      const r = battle(g.seed, side(g.a), side(g.b));
      expect({ winner: r.winner, ticks: r.ticks, hash: r.hash }).toEqual({ winner: g.winner, ticks: g.ticks, hash: g.hash });
    });
  }
});
