import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import fc from "fast-check";
import {
  CAMP_UNIT, RULES, TRAINING_LOG, battleSeed, trainingSide, STRUCTURES, UNITS, UNIT_KINDS, applyAll, battle, createBattle, createRun, hashString, hexToField, isqrt,
  mostHurt, nearest, sideOf, stepToward, unitStats, type BattleResult, type BattleSide, type Command, type Unit,
  NO_BONUS, resolveEffects,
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

const unit = (o: Partial<Unit> & Pick<Unit, "local" | "side" | "x" | "y">): Unit => ({
  id: o.local, kind: "spearman", source: 1, level: 1, maxHp: 60, hp: 60, cooldown: 0, ...o,
});

describe("unit catalog", () => {
  it("names every unit, keyed by its kind, and each camp sends a unit that names that camp", () => {
    expect(Object.keys(UNITS)).toEqual([...UNIT_KINDS]);
    const names = new Set<string>();
    for (const k of UNIT_KINDS) {
      const u = UNITS[k];
      expect(u.kind).toBe(k);
      expect(u.name.length).toBeGreaterThan(2);
      expect(u.summary.length).toBeGreaterThan(10);
      names.add(u.name);
      expect(unitStats(k)).toBe(RULES.battle.units[k]);
    }
    expect(names.size).toBe(UNIT_KINDS.length);
    for (const [camp, k] of Object.entries(CAMP_UNIT)) {
      expect(UNITS[k!].from).toBe(camp);
      expect(STRUCTURES[camp as keyof typeof STRUCTURES].role).toBe("camp");
    }
    expect(UNITS.hearthwarden.from).toBeNull();
    expect(UNITS.spearman.name).toBe("Spearman");
    expect(UNITS.herbwife.name).toBe("Herbwife");
  });
});

describe("hash", () => {
  it("is a fixed 16-hex-digit fingerprint", () => {
    expect(hashString("")).toBe("811c9dc5" + hashString("").slice(8));
    expect(hashString("")).toMatch(/^[0-9a-f]{16}$/);
    expect(hashString("a")).not.toBe(hashString("b"));
    expect(hashString("ab")).not.toBe(hashString("ba"));
    expect(hashString("clanfall")).toBe(hashString("clanfall"));
    expect(hashString("\u0001")).toMatch(/^0/);
  });
});

describe("targeting and movement helpers", () => {
  it("nearest picks the closest living enemy, the lower local index on a tie", () => {
    const us = [unit({ local: 0, side: "b", x: 10, y: 0 }), unit({ local: 1, side: "b", x: -10, y: 0 }), unit({ local: 2, side: "b", x: 5, y: 0, hp: 0 }), unit({ local: 3, side: "a", x: 1, y: 0 })];
    expect(nearest(us, "b", { x: 0, y: 0 })?.local).toBe(0);
    expect(nearest(us, "b", { x: -4, y: 0 })?.local).toBe(1);
    expect(nearest(us, "a", { x: 100, y: 0 })?.local).toBe(3);
    expect(nearest([], "a", { x: 0, y: 0 })).toBeUndefined();
  });

  it("mostHurt picks the largest missing Health, then the nearer, then the lower local index, within range", () => {
    const healer = unit({ local: 0, side: "a", x: 0, y: 0, kind: "herbwife" });
    const us = [
      healer,
      unit({ local: 1, side: "a", x: 300, y: 0, hp: 40 }),
      unit({ local: 2, side: "a", x: 100, y: 0, hp: 40 }),
      unit({ local: 3, side: "a", x: -100, y: 0, hp: 40 }),
      unit({ local: 4, side: "a", x: 50, y: 0, hp: 59 }),
      unit({ local: 5, side: "b", x: 10, y: 0, hp: 1 }),
      unit({ local: 6, side: "a", x: 20, y: 0, hp: 0 }),
    ];
    expect(mostHurt(us, healer, null)?.local).toBe(2);
    expect(mostHurt(us, healer, 100)?.local).toBe(2);
    expect(mostHurt(us, healer, 99)?.local).toBe(4);
    expect(mostHurt(us, healer, 49)).toBeUndefined();
    expect(mostHurt([healer], healer, null)).toBeUndefined();
  });

  // Ranges in the game are 120 and up; below ~3 units, truncation could leave a unit one unit to the side.
  it("stepToward moves at most speed, stops inside range, never stalls just outside it", () => {
    const u = unit({ local: 0, side: "a", x: 0, y: 0 });
    expect(stepToward(u, { x: 0, y: -1000 }, 5, 120)).toEqual({ x: 0, y: -5 });
    expect(stepToward(u, { x: 300, y: 400 }, 5, 120)).toEqual({ x: 3, y: 4 });
    expect(stepToward(u, { x: 0, y: 120 }, 5, 120)).toEqual({ x: 0, y: 0 });
    expect(stepToward(u, { x: 0, y: 121 }, 5, 120)).toEqual({ x: 0, y: 3 });
    expect(stepToward(u, { x: 0, y: -121 }, 5, 120)).toEqual({ x: 0, y: -3 });
    fc.assert(fc.property(fc.integer({ min: -2000, max: 2000 }), fc.integer({ min: -2000, max: 2000 }), fc.integer({ min: 10, max: 600 }), (x, y, range) => {
      let p = { x: 0, y: 0 };
      for (let i = 0; i < 2000; i++) {
        const n = stepToward(unit({ local: 0, side: "a", ...p }), { x, y }, 5, range);
        if (n.x === p.x && n.y === p.y) break;
        p = n;
      }
      expect((x - p.x) ** 2 + (y - p.y) ** 2).toBeLessThanOrEqual(range * range);
    }), { numRuns: 200 });
  });
});

describe("battle basics", () => {
  it("createBattle steps tick by tick to the same result as battle, then stops", () => {
    const sim = createBattle(7, side("mixed"), side("spears"));
    let n = 0;
    const seen: unknown[] = [];
    while (!sim.done) { seen.push(...sim.step()); n++; }
    expect(sim.tick).toBe(n);
    expect(sim.step()).toEqual([]);
    expect(sim.tick).toBe(n);
    const r = sim.result();
    expect(r).toEqual(battle(7, side("mixed"), side("spears")));
    expect(seen).toEqual(r.events);
  });

  it("spreads a camp's units sideways, mirrored for side b", () => {
    const base = side("bare");
    const ring = base.board.tiles.find((t) => t.colonized && t.id !== base.board.hearth)!;
    const s: BattleSide = { ...base, structures: [{ uid: 1, kind: "spear-camp", tile: ring.id, level: 1, kin: 3 }] };
    const sim = createBattle(1, s, s);
    const at = (side: string) => sim.units.filter((u) => u.side === side && u.kind === "spearman").map((u) => u.x);
    const home = hexToField("a", base.board, ring.q, ring.r).x;
    const spread = (RULES.battle.hexUnits * 3) / 10;
    expect(at("a")).toEqual([home, home - spread, home + spread]);
    expect(at("b")).toEqual(at("a").map((x) => -x));
  });

  it("deploys camps in uid order whatever order the snapshot lists them", () => {
    const m = side("mixed");
    const shuffled: BattleSide = { ...m, structures: [...m.structures].reverse() };
    expect(battle(4, shuffled, side("spears")).hash).toBe(battle(4, m, side("spears")).hash);
    expect(createBattle(4, shuffled, m).units.filter((u) => u.side === "a").map((u) => u.source)).toEqual(createBattle(4, m, m).units.filter((u) => u.side === "a").map((u) => u.source));
  });

  it("a Quarry with Kin sends nobody; only camps send units", () => {
    const base = side("bare");
    const r = battle(1, { ...base, structures: [{ uid: 1, kind: "quarry", tile: base.board.hearth - 1, level: 1, kin: 2 }] }, base);
    expect(r.units).toHaveLength(2);
  });

  it("without Rising Frost a stalemate runs to the cap and is a draw", () => {
    const b = RULES.battle as { frostStartTick: number };
    const saved = b.frostStartTick;
    b.frostStartTick = 10 ** 9;
    try {
      const base = side("bare");
      const ring = base.board.tiles.filter((t) => t.colonized && t.id !== base.board.hearth);
      const healers: BattleSide = { ...base, structures: ring.slice(0, 2).map((t, i) => ({ uid: i + 1, kind: "herb-hut" as const, tile: t.id, level: 1, kin: 3 })) };
      const r = battle(1, healers, healers);
      expect(r.ticks).toBe(RULES.battle.maxTicks);
      expect(r.winner).toBe("draw");
      expect(r.survivors.a).toBeGreaterThan(0);
    } finally {
      b.frostStartTick = saved;
    }
  });

  it("a Herbwife whose patient is in range waits for her cooldown instead of walking", () => {
    const sim = createBattle(9, side("healers"), side("spears"));
    const wife = sim.units.find((u) => u.kind === "herbwife")!;
    let firstHeal = -1;
    while (!sim.done && firstHeal < 0) {
      if (sim.step().some((e) => e.e === "heal" && e.src === wife.id)) firstHeal = sim.tick;
    }
    expect(firstHeal).toBeGreaterThan(0);
    const pos = { x: wife.x, y: wife.y };
    for (let i = 0; i < RULES.battle.units.herbwife.attackTicks - 2 && !sim.done; i++) {
      sim.step();
      const hurtInRange = sim.units.some((u) => u.side === "a" && u.hp > 0 && u.hp < u.maxHp && (u.x - wife.x) ** 2 + (u.y - wife.y) ** 2 <= RULES.battle.units.herbwife.range ** 2);
      if (hurtInRange && wife.hp > 0) expect({ x: wife.x, y: wife.y }).toEqual(pos);
      else break;
    }
  });

  it("isqrt is the floor square root", () => {
    fc.assert(fc.property(fc.integer({ min: 0, max: 2 ** 40 }), (n) => {
      const r = isqrt(n);
      expect(r * r).toBeLessThanOrEqual(n);
      expect((r + 1) * (r + 1)).toBeGreaterThan(n);
    }));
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

  it("Armor reduces each hit but never below 1 (Damage and Armor include effect bonuses from 0.9.0)", () => {
    const r = battle(5, side("spears"), side("shields"));
    const hits = r.events.filter((e) => e.e === "hit");
    for (const h of hits) {
      const src = r.units[h.src]!;
      const dst = r.units[h.dst]!;
      expect(h.dmg).toBe(Math.max(1, src.damage - dst.armor));
    }
    expect(hits.length).toBeGreaterThan(0);
  });

  it("units carry base stats x level plus their structure's effect bonuses", () => {
    for (const name of ["spears", "shields", "healers", "mixed", "towers"]) {
      const s = side(name);
      const { bonus } = resolveEffects(s);
      const r = battle(1, s, side("bare"));
      for (const u of r.units.filter((x) => x.side === "a" && x.source !== "hearth")) {
        const st = unitStats(u.kind);
        const lvl = s.structures.find((x) => x.uid === u.source)!.level;
        const b = bonus.get(u.source as number) ?? NO_BONUS;
        expect([u.maxHp, u.damage, u.armor, u.heal]).toEqual([st.hp * lvl + b.hp, st.damage * lvl + b.damage, st.armor + b.armor, st.heal > 0 ? st.heal + b.mending : 0]);
      }
    }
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
    }), { numRuns: 100 });
  }, 60_000);

  it("always ends by the cap, keeps Health in bounds, and dead units never act", () => {
    fc.assert(fc.property(arbSide, arbSide, fc.integer({ min: 0, max: 1e6 }), (a, b, seed) => {
      checkInvariants(battle(seed, a, b));
    }), { numRuns: 100 });
  }, 60_000);

  it("the armies always meet and trade hits before Rising Frost (no unit stalls just out of range)", () => {
    fc.assert(fc.property(arbSide, arbSide, fc.integer({ min: 0, max: 1e6 }), (a, b, seed) => {
      const r = battle(seed, a, b);
      expect(r.events.some((e) => e.e === "hit" && e.t < RULES.battle.frostStartTick)).toBe(true);
    }), { numRuns: 100 });
  }, 60_000);

  it("the event log replays to the same final Health for every unit", () => {
    fc.assert(fc.property(arbSide, arbSide, (a, b) => {
      const r = battle(1, a, b);
      const hp = replayEvents(r);
      for (const u of r.units) expect(hp.get(u.id)).toBe(u.hp);
    }), { numRuns: 100 });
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

describe("training opponent and battle seeds", () => {
  it("the training settlement is the mixed fixture, built without refusals", () => {
    expect(TRAINING_LOG).toEqual(logs["mixed"]);
    expect(trainingSide()).toEqual(side("mixed"));
    expect(trainingSide().structures.length).toBeGreaterThanOrEqual(4);
  });

  it("battle seeds are fixed per run and round, differ between rounds and runs, and are unsigned 32-bit", () => {
    expect(battleSeed(1234, 1)).toBe(battleSeed(1234, 1));
    const seen = new Set<number>();
    for (let run = 0; run < 20; run++) for (let round = 1; round <= 20; round++) {
      const s = battleSeed(run, round);
      expect(s).toBeGreaterThanOrEqual(0);
      expect(s).toBeLessThan(2 ** 32);
      expect(Number.isInteger(s)).toBe(true);
      seen.add(s);
    }
    expect(seen.size).toBe(400);
    expect(battleSeed(7, 3)).toMatchInlineSnapshot(`3222189113`);
  });
});

describe("result snapshots", () => {
  it("a result taken mid-battle does not change as the battle goes on", () => {
    const sim = createBattle(7, side(Object.keys(logs)[0]!), side(Object.keys(logs)[1]!));
    for (let i = 0; i < 200 && !sim.done; i++) sim.step();
    const mid = sim.result();
    const frozen = JSON.parse(JSON.stringify(mid)) as BattleResult;
    while (!sim.done) sim.step();
    expect(mid).toEqual(frozen);
    expect(sim.result().events.length).toBeGreaterThan(mid.events.length);
  });
});
