// The battle simulator: a pure, integer, fixed-timestep function of a seed and two board snapshots.
// Both sides are resolved simultaneously from the state at the start of each tick, and ties are broken by each
// side's own unit order, so swapping the sides mirrors the result exactly (the fairness property).
import { RULES } from "../rules.js";
import { STRUCTURES, type StructureKind } from "../structures.js";
import type { Board, RunState, Structure } from "../types.js";
import { CAMP_UNIT, unitStats, type UnitKind } from "./units.js";
import { hashString } from "./hash.js";
import { NO_BONUS, resolveEffects } from "../effects.js";

/** What a battle needs from one player: the board and what stands on it. */
export interface BattleSide {
  readonly board: Board;
  readonly structures: readonly Structure[];
}

/** The part of a run a battle reads. */
export function sideOf(state: RunState): BattleSide {
  return { board: state.board, structures: state.structures };
}

export type Side = "a" | "b";
/** Where a unit or bolt came from: a structure uid, or "hearth" for the Longhearth. */
export type Source = number | "hearth";

export interface Unit {
  /** Index among all units: side a first, then side b. */
  readonly id: number;
  readonly side: Side;
  /** Order within its own side; every tie is broken by this so both sides are treated alike. */
  readonly local: number;
  readonly kind: UnitKind;
  readonly source: Source;
  /** Level of the structure that sent it: Health and Damage scale x1 / x2 / x3. */
  readonly level: number;
  readonly maxHp: number;
  /** Damage per hit: base x level, plus effect bonuses (0.9.0). */
  readonly damage: number;
  /** Flat reduction of every hit it takes: base plus effect bonuses. */
  readonly armor: number;
  /** Health mended per action (healers): base plus effect bonuses. */
  readonly heal: number;
  /** Carried from effects now; live rules in 0.10.0. */
  readonly crit: number;
  readonly regen: number;
  hp: number;
  x: number;
  y: number;
  cooldown: number;
}

export interface Tower {
  readonly side: Side;
  readonly local: number;
  readonly source: number;
  readonly kind: StructureKind;
  /** Damage scales x1 / x2 / x3 with the structure's level. */
  readonly level: number;
  /** Damage per bolt: base x level, plus effect bonuses (0.9.0). */
  readonly damage: number;
  readonly x: number;
  readonly y: number;
  cooldown: number;
}

export type BattleEvent =
  | { t: number; e: "hit"; src: number; dst: number; dmg: number }
  | { t: number; e: "bolt"; tower: Side; src: number; dst: number; dmg: number }
  | { t: number; e: "heal"; src: number; dst: number; amount: number }
  | { t: number; e: "frost"; dst: number; dmg: number }
  | { t: number; e: "death"; dst: number };

export interface SourceStats {
  side: Side;
  source: Source;
  damageDealt: number;
  damageTaken: number;
  healing: number;
  kills: number;
}

export interface BattleResult {
  readonly seed: number;
  /** "draw" when both sides still stand at the cap or both fall on the same tick. */
  readonly winner: Side | "draw";
  readonly ticks: number;
  /** Units alive at the end, per side. */
  readonly survivors: { a: number; b: number };
  /** Every unit at the end, with its final position. */
  readonly units: readonly { id: number; side: Side; kind: UnitKind; source: Source; maxHp: number; hp: number; x: number; y: number }[];
  readonly stats: readonly SourceStats[];
  readonly events: readonly BattleEvent[];
  readonly hash: string;
}

const B = RULES.battle;

/**
 * Integer square root (floor) of a non-negative integer. Math.sqrt is correctly rounded, so flooring it is exact
 * for every n below 2^52; battlefield squared distances stay far below that (under 2^26).
 */
export function isqrt(n: number): number {
  return Math.floor(Math.sqrt(n));
}

/** Battlefield position of a hex. Side a sits below the centre line with its front up; side b is a's point mirror. */
export function hexToField(side: Side, board: Board, q: number, r: number): { x: number; y: number } {
  const half = B.hexUnits / 2;
  const row = (B.hexUnits * 87) / 100; // 0.87 hex per row, the pointy-top row pitch
  const offset = (board.radius + B.gapHexes) * row;
  const x = half * (2 * q + r);
  const y = offset + r * row;
  return side === "a" ? { x, y } : { x: -x, y: -y };
}

const dist2 = (a: { x: number; y: number }, b: { x: number; y: number }): number => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;

/** Deploy one side: the Hearthwarden first, then each camp's units in structure order, then towers. */
function deploy(side: Side, s: BattleSide, firstId: number): { units: Unit[]; towers: Tower[] } {
  const units: Unit[] = [];
  const towers: Tower[] = [];
  const { bonus } = resolveEffects(s);
  const add = (kind: UnitKind, source: Source, q: number, r: number, level: number, slot: number) => {
    const st = unitStats(kind);
    const b = (typeof source === "number" ? bonus.get(source) : undefined) ?? NO_BONUS;
    const p = hexToField(side, s.board, q, r);
    const spread = (B.hexUnits * 3) / 10;
    const dx = slot === 0 ? 0 : slot === 1 ? -spread : spread;
    const hp = st.hp * level + b.hp;
    units.push({
      id: firstId + units.length, side, local: units.length, kind, source, level, maxHp: hp, hp,
      damage: st.damage * level + b.damage, armor: st.armor + b.armor, heal: st.heal > 0 ? st.heal + b.mending : 0, crit: b.crit, regen: b.regen,
      x: p.x + (side === "a" ? dx : -dx), y: p.y, cooldown: 0,
    });
  };
  const hearth = s.board.tiles[s.board.hearth]!;
  add("hearthwarden", "hearth", hearth.q, hearth.r, 1, 0);
  const ordered = [...s.structures].sort((x, y) => x.uid - y.uid);
  for (const st of ordered) {
    const t = s.board.tiles[st.tile];
    if (!t) continue;
    const kind = CAMP_UNIT[st.kind];
    const count = STRUCTURES[st.kind].fixedUnits ?? st.kin;
    if (kind) for (let i = 0; i < count; i++) add(kind, st.uid, t.q, t.r, st.level, i);
    if (st.kind === "watch-fire") {
      const p = hexToField(side, s.board, t.q, t.r);
      towers.push({
        side, local: towers.length, source: st.uid, kind: st.kind, level: st.level,
        damage: B.towers["watch-fire"].damage * st.level + (bonus.get(st.uid)?.damage ?? 0), x: p.x, y: p.y, cooldown: 0,
      });
    }
  }
  return { units, towers };
}

/** Nearest living unit of `side` to point p. Units are scanned in local order, so ties go to the lower local index. */
export function nearest(units: readonly Unit[], side: Side, p: { x: number; y: number }): Unit | undefined {
  let best: Unit | undefined;
  let bd = Infinity;
  for (const u of units) {
    if (u.side !== side || u.hp <= 0) continue;
    const d = dist2(u, p);
    if (d < bd) { best = u; bd = d; }
  }
  return best;
}

/** Most hurt living ally (largest missing Health), ties to the nearer one, then (scan order) the lower local index. */
export function mostHurt(units: readonly Unit[], healer: Unit, withinRange: number | null): Unit | undefined {
  let best: Unit | undefined;
  let bm = 0;
  let bd = Infinity;
  for (const u of units) {
    if (u.side !== healer.side || u.hp <= 0 || u.hp >= u.maxHp) continue;
    const d = dist2(u, healer);
    if (withinRange !== null && d > withinRange * withinRange) continue;
    const m = u.maxHp - u.hp;
    if (m > bm || (m === bm && d < bd)) { best = u; bm = m; bd = d; }
  }
  return best;
}

/**
 * Step from `u` toward `p` by at most `speed`, stopping just inside `range` of it. "In range" is the exact test
 * `dist2 <= range^2`, so the step aims one unit past the floor distance: a unit can never stall just outside range.
 * Truncation toward zero keeps the step mirror-exact for side b.
 */
export function stepToward(u: Unit, p: { x: number; y: number }, speed: number, range: number): { x: number; y: number } {
  const dx = p.x - u.x;
  const dy = p.y - u.y;
  const d2 = dx * dx + dy * dy;
  if (d2 <= range * range) return { x: u.x, y: u.y };
  const len = isqrt(d2);
  const step = Math.min(speed, len - range + 2);
  return { x: u.x + Math.trunc((dx * step) / len), y: u.y + Math.trunc((dy * step) / len) };
}

const other = (s: Side): Side => (s === "a" ? "b" : "a");

/** A battle in progress: step it tick by tick (the viewer) or run it to the end (`battle`). */
export interface BattleSim {
  readonly units: readonly Readonly<Unit>[];
  readonly towers: readonly Readonly<Tower>[];
  /** Ticks simulated so far. */
  readonly tick: number;
  readonly done: boolean;
  /** Simulate one tick and return its events; nothing once done. */
  step(): BattleEvent[];
  /** The result; complete once `done`. */
  result(): BattleResult;
}

/** Simulate a battle to the end. Pure: the same seed and sides always give the same result, in Node and the browser. */
export function battle(seed: number, a: BattleSide, b: BattleSide): BattleResult {
  const sim = createBattle(seed, a, b);
  while (!sim.done) sim.step();
  return sim.result();
}

export function createBattle(seed: number, a: BattleSide, b: BattleSide): BattleSim {
  const da = deploy("a", a, 0);
  const db = deploy("b", b, da.units.length);
  const units = [...da.units, ...db.units];
  const towers = [...da.towers, ...db.towers];
  const events: BattleEvent[] = [];
  const stats = new Map<string, SourceStats>();
  const statOf = (side: Side, source: Source): SourceStats => {
    const key = `${side}:${source}`;
    let s = stats.get(key);
    if (!s) { s = { side, source, damageDealt: 0, damageTaken: 0, healing: 0, kills: 0 }; stats.set(key, s); }
    return s;
  };
  for (const u of units) statOf(u.side, u.source);
  for (const t of towers) statOf(t.side, t.source);

  const alive = (side: Side) => units.some((u) => u.side === side && u.hp > 0);
  let tick = 0;
  const done = () => tick >= B.maxTicks || !alive("a") || !alive("b");
  function step(): BattleEvent[] {
    if (done()) return [];
    const from = events.length;
    tick++;
    // 1. Decide every action from the state at the start of the tick.
    // `from` is null for Rising Frost, which nobody gets credit for.
    const damage = new Map<number, { amount: number; from: { side: Side; source: Source } | null }[]>();
    const healing = new Map<number, number>();
    const moves: { u: Unit; x: number; y: number }[] = [];
    const hurt = (dst: Unit, amount: number, from: { side: Side; source: Source } | null) => {
      const list = damage.get(dst.id) ?? [];
      list.push({ amount, from });
      damage.set(dst.id, list);
    };
    for (const u of units) {
      if (u.hp <= 0) continue;
      const st = unitStats(u.kind);
      if (u.cooldown > 0) u.cooldown--;
      if (u.heal > 0) {
        const target = mostHurt(units, u, st.range);
        if (target && u.cooldown === 0) {
          healing.set(target.id, (healing.get(target.id) ?? 0) + u.heal);
          events.push({ t: tick, e: "heal", src: u.id, dst: target.id, amount: u.heal });
          statOf(u.side, u.source).healing += u.heal;
          u.cooldown = st.attackTicks;
        } else if (!target) {
          const goal = mostHurt(units, u, null) ?? nearest(units, other(u.side), u);
          if (goal) moves.push({ u, ...stepToward(u, goal, st.speed, goal.side === u.side ? st.range / 2 : st.range) });
        }
        continue;
      }
      const target = nearest(units, other(u.side), u);
      if (!target) continue;
      if (dist2(u, target) <= st.range * st.range) {
        if (u.cooldown === 0) {
          const dmg = Math.max(1, u.damage - target.armor);
          hurt(target, dmg, { side: u.side, source: u.source });
          events.push({ t: tick, e: "hit", src: u.id, dst: target.id, dmg });
          u.cooldown = st.attackTicks;
        }
      } else {
        moves.push({ u, ...stepToward(u, target, st.speed, st.range) });
      }
    }
    for (const t of towers) {
      if (t.cooldown > 0) t.cooldown--;
      if (t.cooldown > 0) continue;
      const tw = B.towers["watch-fire"];
      const target = nearest(units, other(t.side), t);
      if (!target || dist2(t, target) > tw.range * tw.range) continue;
      const dmg = Math.max(1, t.damage - target.armor);
      hurt(target, dmg, { side: t.side, source: t.source });
      events.push({ t: tick, e: "bolt", tower: t.side, src: t.source, dst: target.id, dmg });
      t.cooldown = tw.attackTicks;
    }
    // Rising Frost: from frostStartTick, once a second, a growing share of max Health, ignoring Armor.
    if (tick >= B.frostStartTick && (tick - B.frostStartTick) % B.ticksPerSecond === 0) {
      const pct = B.frostBasePercent + B.frostStepPercent * ((tick - B.frostStartTick) / B.ticksPerSecond);
      for (const u of units) {
        if (u.hp <= 0) continue;
        const dmg = Math.max(1, Math.floor((u.maxHp * pct) / 100));
        hurt(u, dmg, null);
        events.push({ t: tick, e: "frost", dst: u.id, dmg });
      }
    }
    // 2. Apply everything at once.
    for (const m of moves) { m.u.x = m.x; m.u.y = m.y; }
    for (const u of units) {
      const hits = damage.get(u.id) ?? [];
      const taken = hits.reduce((s, h) => s + h.amount, 0);
      const before = u.hp;
      u.hp = Math.max(0, Math.min(u.maxHp, u.hp - taken + (healing.get(u.id) ?? 0)));
      statOf(u.side, u.source).damageTaken += taken;
      for (const h of hits) if (h.from) statOf(h.from.side, h.from.source).damageDealt += h.amount;
      if (before > 0 && u.hp === 0) {
        events.push({ t: tick, e: "death", dst: u.id });
        // The kill goes to the hit that landed last in decision order (units by id, then towers).
        const killer = [...hits].reverse().find((h) => h.from !== null)?.from;
        if (killer) statOf(killer.side, killer.source).kills++;
      }
    }
    return events.slice(from);
  }
  function result(): BattleResult {
    const aliveA = alive("a");
    const aliveB = alive("b");
    const winner: Side | "draw" = aliveA === aliveB ? "draw" : aliveA ? "a" : "b";
    const body = {
      seed,
      winner,
      ticks: tick,
      survivors: { a: units.filter((u) => u.side === "a" && u.hp > 0).length, b: units.filter((u) => u.side === "b" && u.hp > 0).length },
      units: units.map((u) => ({ id: u.id, side: u.side, kind: u.kind, source: u.source, maxHp: u.maxHp, hp: u.hp, damage: u.damage, armor: u.armor, heal: u.heal, x: u.x, y: u.y })),
      // Copies: a result taken mid-battle stays as it was while the simulation goes on.
      stats: [...stats.values()].map((s) => ({ ...s })),
      events: [...events],
    };
    return { ...body, hash: hashString(JSON.stringify(body)) };
  }
  return {
    units, towers, step, result,
    get tick() { return tick; },
    get done() { return done(); },
  };
}
