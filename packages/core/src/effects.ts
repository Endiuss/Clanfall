// The effect language: what structures do to their neighbours, themselves and the treasury, as data.
// Every effect is one record; `resolveEffects` turns a settlement into per-structure stat bonuses and income lines,
// and `effectText` writes the rules text from the same record, so cards, inspect and wiki can never disagree.
//
// Shapes (0.9.0; timer and trigger shapes arrive with status effects in 0.10.0):
//   give     neighbouring structures' units (optionally only those with a tag) get X
//   collect  this structure's own units (or tower) get X per neighbouring structure with a tag
//   count    X per structure with a tag anywhere in the settlement, per empty colonized hex, or per N Silver held
//   tile     works only on a tile type / next to a feature, or doubles there, or adds an extra amount there
//   round    the amount grows every round the structure stands (X per round)
//   income   Silver or Insight paid at the start of each round
import { boardNeighbors } from "./board.js";
import { CAMP_UNIT } from "./battle/units.js";
import { STRUCTURES, type StructureKind, type Tag } from "./structures.js";
import type { Board, BoardTile, Feature, Structure, TileType } from "./types.js";

/** Battle stats an effect can raise. crit and regen are carried now and become live rules in 0.10.0. */
export type Stat = "hp" | "damage" | "armor" | "crit" | "regen" | "mending";
export const STATS: readonly Stat[] = ["hp", "damage", "armor", "crit", "regen", "mending"];
export type Currency = "silver" | "insight";

/** A value by structure level: [level 1, level 2, level 3]. */
export type ByLevel = readonly [number, number, number];

/** What the amount is multiplied by. */
export type Per =
  | { readonly neighbour: Tag }
  | { readonly owned: Tag }
  | { readonly emptyHex: true }
  | { readonly silver: number }
  | { readonly kin: true; readonly max: number };

/** Where the effect works: only there, doubled there, or with an extra amount there. */
export type Where =
  | { readonly on: TileType; readonly mode: "only" | "double" }
  | { readonly nextTo: Feature; readonly mode: "only" | "double" }
  | { readonly on: TileType; readonly mode: "extra"; readonly extra: ByLevel };

export type Effect =
  | { readonly shape: "give"; readonly stat: Stat; readonly amount: ByLevel; readonly to?: Tag; readonly per?: Per; readonly where?: Where; readonly growth?: true }
  | { readonly shape: "self"; readonly stat: Stat; readonly amount: ByLevel; readonly per?: Per; readonly where?: Where }
  | { readonly shape: "income"; readonly currency: Currency; readonly amount: ByLevel; readonly per?: Per; readonly where?: Where };

/** Stat bonuses a structure's units (or tower) receive, summed over every source. */
export type StatBlock = Record<Stat, number>;
export const NO_BONUS: StatBlock = { hp: 0, damage: 0, armor: 0, crit: 0, regen: 0, mending: 0 };

/** The part of a settlement effects read. `silver` is only needed for "per Silver held". */
export interface EffectInput {
  readonly board: Board;
  readonly structures: readonly Structure[];
  readonly silver?: number;
}

/** One effect's resolved contribution, for inspect, previews and tests. */
export interface Grant {
  readonly from: number;
  /** uid of the structure whose units get it, or null for income. */
  readonly to: number | null;
  readonly stat: Stat | Currency;
  readonly amount: number;
}

export interface Resolved {
  /** By structure uid: what its units or tower get from every effect. */
  readonly bonus: ReadonlyMap<number, StatBlock>;
  readonly grants: readonly Grant[];
  /** Income by source structure uid. */
  readonly income: ReadonlyMap<number, { silver: number; insight: number }>;
}

/** Does this structure field units or a tower, so stat effects can land on it? */
export function fights(kind: StructureKind): boolean {
  return CAMP_UNIT[kind] !== undefined || STRUCTURES[kind].role === "tower";
}

const hasTag = (s: Structure, tag: Tag): boolean => (STRUCTURES[s.kind].tags as readonly Tag[]).includes(tag);

function multiplier(per: Per | undefined, s: Structure, input: EffectInput, around: readonly Structure[]): number {
  if (!per) return 1;
  if ("neighbour" in per) return around.filter((o) => hasTag(o, per.neighbour)).length;
  if ("owned" in per) return input.structures.filter((o) => hasTag(o, per.owned)).length;
  if ("emptyHex" in per) {
    const used = new Set(input.structures.map((o) => o.tile));
    return input.board.tiles.filter((t) => t.colonized && !t.feature && t.id !== input.board.hearth && !used.has(t.id)).length;
  }
  if ("silver" in per) return Math.floor((input.silver ?? 0) / per.silver);
  return Math.min(s.kin, per.max);
}

/** Is a tile condition met for a structure on this tile? */
function placeHolds(where: Where, tile: BoardTile, board: Board): boolean {
  if ("nextTo" in where) return boardNeighbors(board, tile.id).some((n) => board.tiles[n]?.feature === where.nextTo);
  return tile.type === where.on;
}

/** The integer value of one effect of one structure, before it is handed to receivers. */
export function effectValue(e: Effect, s: Structure, input: EffectInput, around: readonly Structure[]): number {
  const lvl = Math.min(Math.max(s.level, 1), 3) - 1;
  const tile = input.board.tiles[s.tile]!;
  let v = e.amount[lvl]! * multiplier(e.per, s, input, around);
  if (e.shape === "give" && e.growth) v *= s.age ?? 0;
  if (e.where) {
    const here = placeHolds(e.where, tile, input.board);
    if (e.where.mode === "only" && !here) return 0;
    if (e.where.mode === "double" && here) v *= 2;
    if (e.where.mode === "extra" && here) v += e.where.extra[lvl]!;
  }
  return v;
}

/** Resolve every effect of a settlement. Pure and order-independent: the result does not depend on the order of `structures`. */
export function resolveEffects(input: EffectInput): Resolved {
  const byTile = new Map(input.structures.map((s) => [s.tile, s]));
  const bonus = new Map<number, StatBlock>();
  const income = new Map<number, { silver: number; insight: number }>();
  const grants: Grant[] = [];
  const add = (uid: number, stat: Stat, v: number) => {
    const b = bonus.get(uid) ?? { ...NO_BONUS };
    b[stat] += v;
    bonus.set(uid, b);
  };
  const sorted = [...input.structures].sort((a, b) => a.uid - b.uid);
  for (const s of sorted) {
    const around = boardNeighbors(input.board, s.tile).map((n) => byTile.get(n)).filter((o): o is Structure => o !== undefined)
      .sort((a, b) => a.uid - b.uid);
    for (const e of STRUCTURES[s.kind].effects) {
      const v = effectValue(e, s, input, around);
      if (v === 0) continue;
      if (e.shape === "income") {
        const cur = income.get(s.uid) ?? { silver: 0, insight: 0 };
        cur[e.currency] += v;
        income.set(s.uid, cur);
        grants.push({ from: s.uid, to: null, stat: e.currency, amount: v });
      } else if (e.shape === "self") {
        if (!fights(s.kind)) continue;
        add(s.uid, e.stat, v);
        grants.push({ from: s.uid, to: s.uid, stat: e.stat, amount: v });
      } else {
        for (const o of around) {
          if (!fights(o.kind) || (e.to && !hasTag(o, e.to))) continue;
          add(o.uid, e.stat, v);
          grants.push({ from: s.uid, to: o.uid, stat: e.stat, amount: v });
        }
      }
    }
  }
  return { bonus, grants, income };
}

/** The settlement as it would be with a structure moved to `tile` (uid given) or a new one of `kind` placed there. */
export function withPlacement(input: EffectInput, what: { uid: number } | { kind: StructureKind; level?: number }, tile: number): EffectInput {
  if ("uid" in what) return { ...input, structures: input.structures.map((s) => (s.uid === what.uid ? { ...s, tile } : s)) };
  const uid = Math.max(0, ...input.structures.map((s) => s.uid)) + 1;
  return { ...input, structures: [...input.structures, { uid, kind: what.kind, tile, level: what.level ?? 1, kin: 0 }] };
}

/** What one structure gives and gets, in rules words, for the inspect panel and drag previews. */
export function effectSummary(r: Resolved, uid: number, structures: readonly Structure[]): { gives: string[]; gets: string[] } {
  const name = (u: number) => STRUCTURES[structures.find((s) => s.uid === u)!.kind].name;
  const label = (stat: Stat | Currency, n: number) =>
    stat === "silver" ? `${n} Silver a round` : stat === "insight" ? `${n} Insight a round` : stat === "crit" ? `+${n}% Crit` : `+${n} ${STAT_LABEL[stat]}`;
  const gives: string[] = [];
  const mine = r.grants.filter((g) => g.from === uid);
  for (const g of mine.filter((x) => x.to === null)) gives.push(`Pays ${label(g.stat, g.amount)}`);
  // Sum what each neighbour gets of a stat first, so two grants to one neighbour read as one amount, not two neighbours.
  const perRecipient = new Map<string, { stat: Stat | Currency; to: number; amount: number }>();
  for (const g of mine) {
    if (g.to === null || g.to === uid) continue;
    const key = `${g.stat}:${g.to}`;
    const cur = perRecipient.get(key);
    if (cur) cur.amount += g.amount;
    else perRecipient.set(key, { stat: g.stat, to: g.to, amount: g.amount });
  }
  const byStat = new Map<string, number[]>();
  for (const g of perRecipient.values()) byStat.set(`${g.stat}:${g.amount}`, [...(byStat.get(`${g.stat}:${g.amount}`) ?? []), g.to]);
  for (const [k, to] of byStat) {
    const [stat, n] = k.split(":") as [Stat, string];
    gives.push(`${label(stat, Number(n))} to ${to.length === 1 ? name(to[0]!) : `${to.length} neighbours`}`);
  }
  const gets = r.grants.filter((g) => g.to === uid).map((g) => `${label(g.stat, g.amount)} from ${g.from === uid ? "itself" : name(g.from)}`);
  return { gives, gets };
}

const STAT_LABEL: Record<Stat, string> = { hp: "Health", damage: "Damage", armor: "Armor", crit: "Crit", regen: "Regen", mending: "Mending" };

/** One hex's line in a drag preview: what the structure there would have, or would gain, with the placement. */
export interface PreviewLine {
  readonly tile: number;
  readonly uid: number;
  /** True for the structure being placed or moved: its line is its whole bonus, not a change. */
  readonly placed: boolean;
  readonly bonus: StatBlock;
  readonly silver: number;
  readonly insight: number;
}

/**
 * What placing (or moving) a structure on `tile` would do: the placed structure's whole bonus and income there, and
 * for every other structure the change to its bonus and income. Lines with no change are left out; the placed
 * structure's line is always there. Values are the ones the battle and the income step would use.
 */
export function placementPreview(input: EffectInput, what: { uid: number } | { kind: StructureKind; level?: number }, tile: number): PreviewLine[] {
  const before = resolveEffects(input);
  const next = withPlacement(input, what, tile);
  const after = resolveEffects(next);
  const placedUid = "uid" in what ? what.uid : Math.max(0, ...input.structures.map((s) => s.uid)) + 1;
  const lines: PreviewLine[] = [];
  for (const s of [...next.structures].sort((a, b) => a.uid - b.uid)) {
    const placed = s.uid === placedUid;
    const a = after.bonus.get(s.uid) ?? NO_BONUS;
    const b = placed ? NO_BONUS : (before.bonus.get(s.uid) ?? NO_BONUS);
    const ai = after.income.get(s.uid) ?? { silver: 0, insight: 0 };
    const bi = placed ? { silver: 0, insight: 0 } : (before.income.get(s.uid) ?? { silver: 0, insight: 0 });
    const bonus = { ...NO_BONUS };
    for (const k of STATS) bonus[k] = a[k] - b[k];
    const line = { tile: s.tile, uid: s.uid, placed, bonus, silver: ai.silver - bi.silver, insight: ai.insight - bi.insight };
    if (placed || line.silver !== 0 || line.insight !== 0 || STATS.some((k) => bonus[k] !== 0)) lines.push(line);
  }
  return lines;
}
