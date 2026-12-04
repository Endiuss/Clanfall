import { boardNeighbors } from "./board.js";
import { RULES } from "./rules.js";
import { restock, rerollPrice } from "./shop.js";
import { STRUCTURES, priceOf, type StructureKind } from "./structures.js";
import type { Board, Result, RunState, Structure } from "./types.js";

export type Command =
  /** Buy the offer in a shop slot: a copy of a structure you own merges into it (no tile needed), else it is placed on `tile`. */
  | { type: "buy"; slot: number; tile?: number }
  | { type: "reroll" }
  | { type: "lock" }
  | { type: "move"; uid: number; tile: number }
  | { type: "sell"; uid: number }
  | { type: "buyKin" }
  | { type: "colonize"; tile: number }
  | { type: "staff"; uid: number }
  | { type: "unstaff"; uid: number }
  | { type: "nextRound" };

export type CommandError =
  | "unknown-command"
  | "no-such-offer"
  | "no-such-structure"
  | "no-such-tile"
  | "tile-not-colonized"
  | "tile-occupied"
  | "tile-is-feature"
  | "tile-already-colonized"
  | "tile-not-adjacent"
  | "not-enough-silver"
  | "no-free-kin"
  | "kin-cap-reached"
  | "no-kin-to-remove"
  | "takes-no-kin";

const fail = (error: CommandError): Result<RunState, CommandError> => ({ ok: false, error });
const ok = (value: RunState): Result<RunState, CommandError> => ({ ok: true, value });

/** Silver a new Kin costs after `bought` Kin were bought earlier in the run. */
export function kinPrice(bought: number): number {
  return RULES.economy.kinBase + RULES.economy.kinStep * bought;
}

/** Silver back for selling a structure of this level: half of what its copies cost, rounded down. */
export function sellValue(s: Structure): number {
  return Math.floor((priceOf(s.kind) * s.level * RULES.economy.sellRefundPercent) / 100);
}

/**
 * The structure a bought copy merges into: the highest-level copy of that kind below the max level, ties to the
 * lowest uid. None when every copy is at max level, so the copy is placed as a new level-1 structure (0.7.0 Q4).
 */
export function mergeTarget(state: RunState, kind: StructureKind): Structure | undefined {
  let best: Structure | undefined;
  for (const s of state.structures) {
    if (s.kind !== kind || s.level >= RULES.maxLevel) continue;
    if (!best || s.level > best.level) best = s;
  }
  return best;
}

export function structureAt(state: RunState, tile: number): Structure | undefined {
  return state.structures.find((s) => s.tile === tile);
}

/** Why a structure cannot stand on this tile, or null if it can (ignoring the structure `except`). */
function placeError(state: RunState, tile: number, except?: number): CommandError | null {
  const t = state.board.tiles[tile];
  if (!t) return "no-such-tile";
  if (t.feature) return "tile-is-feature";
  if (!t.colonized) return "tile-not-colonized";
  if (tile === state.board.hearth) return "tile-occupied";
  const other = structureAt(state, tile);
  if (other && other.uid !== except) return "tile-occupied";
  return null;
}

function withStructure(state: RunState, s: Structure): RunState {
  return { ...state, structures: state.structures.map((x) => (x.uid === s.uid ? s : x)) };
}

function colonized(board: Board, tile: number): Board {
  return { ...board, tiles: board.tiles.map((t) => (t.id === tile ? { ...t, colonized: true } : t)) };
}

/** Income for the coming round, line by line, from the Longhearth and every structure that pays. */
export function incomeOf(state: RunState): { silver: number; insight: number; lines: { source: string; silver: number; insight: number }[] } {
  const lvl = state.hearthLevel - 1;
  const lines = [{ source: "Longhearth", silver: RULES.hearth.silver[lvl] ?? 0, insight: RULES.hearth.insight[lvl] ?? 0 }];
  const inc = RULES.income;
  const neighbours = (s: Structure) => boardNeighbors(state.board, s.tile);
  const builtNext = (s: Structure, tag: string) =>
    neighbours(s).filter((n) => { const o = structureAt(state, n); return o !== undefined && (STRUCTURES[o.kind].tags as readonly string[]).includes(tag); }).length;
  const featureNext = (s: Structure, f: string) => neighbours(s).some((n) => state.board.tiles[n]?.feature === f);
  for (const s of state.structures) {
    const tile = state.board.tiles[s.tile]!;
    let silver = 0;
    let insight = 0;
    if (s.kind === "field") silver = inc.field;
    if (s.kind === "woodshed" && featureNext(s, "grove")) silver = inc.woodshed;
    if (s.kind === "quarry" && tile.type === "scree") silver = inc.quarry + Math.min(s.kin, STRUCTURES.quarry.kinCap);
    if (s.kind === "market-square") silver = inc.marketSquare + inc.marketPerTrade * builtNext(s, "trade");
    if (s.kind === "hunting-blind") silver = tile.type === "thicket" ? inc.huntingBlindThicket : inc.huntingBlind;
    if (s.kind === "mead-hall") insight = inc.meadHallPerLevy * builtNext(s, "levy");
    if (s.kind === "rune-stone" && featureNext(s, "crag")) insight = inc.runeStone;
    // Level 2 and 3 pay x2 and x3 (the a/b/c table of the effect language replaces this in 0.9.0).
    silver *= s.level;
    insight *= s.level;
    if (silver > 0 || insight > 0) lines.push({ source: STRUCTURES[s.kind].name, silver, insight });
  }
  return {
    silver: lines.reduce((n, l) => n + l.silver, 0),
    insight: lines.reduce((n, l) => n + l.insight, 0),
    lines,
  };
}

/** Validate and apply one command. Pure: never mutates `state`; an invalid command returns why. */
export function applyCommand(state: RunState, cmd: Command): Result<RunState, CommandError> {
  switch (cmd.type) {
    case "buy": {
      const kind = Number.isInteger(cmd.slot) ? state.shop.offers[cmd.slot] : undefined;
      if (!kind) return fail("no-such-offer");
      const price = priceOf(kind);
      const target = mergeTarget(state, kind);
      if (!target) {
        const err = placeError(state, cmd.tile ?? -1);
        if (err) return fail(err);
      }
      if (state.silver < price) return fail("not-enough-silver");
      const offers = state.shop.offers.map((o, i) => (i === cmd.slot ? null : o));
      const paid = { ...state, silver: state.silver - price, shop: { ...state.shop, offers } };
      if (target) return ok(withStructure(paid, { ...target, level: target.level + 1 }));
      const s: Structure = { uid: state.nextUid, kind, tile: cmd.tile!, level: 1, kin: 0 };
      return ok({ ...paid, structures: [...state.structures, s], nextUid: state.nextUid + 1 });
    }
    case "reroll": {
      const price = rerollPrice(state.shop.rerolls);
      if (state.silver < price) return fail("not-enough-silver");
      return ok(restock({ ...state, silver: state.silver - price }, { rerolls: state.shop.rerolls + 1 }));
    }
    case "lock":
      return ok({ ...state, shop: { ...state.shop, locked: !state.shop.locked } });
    case "move": {
      const s = state.structures.find((x) => x.uid === cmd.uid);
      if (!s) return fail("no-such-structure");
      const err = placeError(state, cmd.tile, s.uid);
      if (err) return fail(err);
      return ok(withStructure(state, { ...s, tile: cmd.tile }));
    }
    case "sell": {
      const s = state.structures.find((x) => x.uid === cmd.uid);
      if (!s) return fail("no-such-structure");
      return ok({
        ...state,
        silver: state.silver + sellValue(s),
        kinFree: state.kinFree + s.kin,
        structures: state.structures.filter((x) => x.uid !== s.uid),
      });
    }
    case "buyKin": {
      const price = kinPrice(state.kinBought);
      if (state.silver < price) return fail("not-enough-silver");
      return ok({ ...state, silver: state.silver - price, kinFree: state.kinFree + 1, kinBought: state.kinBought + 1 });
    }
    case "colonize": {
      const t = state.board.tiles[cmd.tile];
      if (!t) return fail("no-such-tile");
      if (t.colonized) return fail("tile-already-colonized");
      if (t.feature) return fail("tile-is-feature");
      if (!boardNeighbors(state.board, t.id).some((n) => state.board.tiles[n]?.colonized)) return fail("tile-not-adjacent");
      if (state.kinFree < 1) return fail("no-free-kin");
      return ok({ ...state, kinFree: state.kinFree - 1, board: colonized(state.board, t.id) });
    }
    case "staff": {
      const s = state.structures.find((x) => x.uid === cmd.uid);
      if (!s) return fail("no-such-structure");
      const cap = STRUCTURES[s.kind].kinCap;
      if (cap === 0) return fail("takes-no-kin");
      if (s.kin >= cap) return fail("kin-cap-reached");
      if (state.kinFree < 1) return fail("no-free-kin");
      return ok({ ...withStructure(state, { ...s, kin: s.kin + 1 }), kinFree: state.kinFree - 1 });
    }
    case "unstaff": {
      const s = state.structures.find((x) => x.uid === cmd.uid);
      if (!s) return fail("no-such-structure");
      if (s.kin < 1) return fail("no-kin-to-remove");
      return ok({ ...withStructure(state, { ...s, kin: s.kin - 1 }), kinFree: state.kinFree + 1 });
    }
    case "nextRound": {
      const income = incomeOf(state);
      const next = { ...state, round: state.round + 1, silver: state.silver + income.silver, insight: state.insight + income.insight };
      // A locked shop survives exactly one round start (0.7.0); otherwise the shop is redrawn.
      if (state.shop.locked) return ok({ ...next, shop: { ...state.shop, locked: false, rerolls: 0 } });
      return ok(restock(next));
    }
    default:
      return fail("unknown-command");
  }
}

/** Apply commands in order, skipping invalid ones; returns the state and the index and reason of each refusal. */
export function applyAll(state: RunState, cmds: readonly Command[]): { state: RunState; rejected: { index: number; error: CommandError }[] } {
  let s = state;
  const rejected: { index: number; error: CommandError }[] = [];
  cmds.forEach((c, index) => {
    const r = applyCommand(s, c);
    if (r.ok) s = r.value;
    else rejected.push({ index, error: r.error });
  });
  return { state: s, rejected };
}
