import { boardNeighbors } from "./board.js";
import { RULES } from "./rules.js";
import { STRUCTURES, priceOf, type StructureKind } from "./structures.js";
import type { Board, Result, RunState, Structure } from "./types.js";

export type Command =
  | { type: "buy"; kind: StructureKind; tile: number }
  | { type: "move"; uid: number; tile: number }
  | { type: "sell"; uid: number }
  | { type: "buyKin" }
  | { type: "colonize"; tile: number }
  | { type: "staff"; uid: number }
  | { type: "unstaff"; uid: number }
  | { type: "nextRound" };

export type CommandError =
  | "unknown-command"
  | "unknown-structure"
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
  for (const s of state.structures) {
    const tile = state.board.tiles[s.tile]!;
    let silver = 0;
    if (s.kind === "field") silver = RULES.income.field;
    if (s.kind === "woodshed" && boardNeighbors(state.board, s.tile).some((n) => state.board.tiles[n]?.feature === "grove")) silver = RULES.income.woodshed;
    if (s.kind === "quarry" && tile.type === "scree") silver = RULES.income.quarry + Math.min(s.kin, STRUCTURES.quarry.kinCap);
    if (silver > 0) lines.push({ source: STRUCTURES[s.kind].name, silver, insight: 0 });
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
      const info = STRUCTURES[cmd.kind];
      if (!info) return fail("unknown-structure");
      const err = placeError(state, cmd.tile);
      if (err) return fail(err);
      const price = priceOf(cmd.kind);
      if (state.silver < price) return fail("not-enough-silver");
      const s: Structure = { uid: state.nextUid, kind: cmd.kind, tile: cmd.tile, level: 1, kin: 0 };
      return ok({ ...state, silver: state.silver - price, structures: [...state.structures, s], nextUid: state.nextUid + 1 });
    }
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
      return ok({ ...state, round: state.round + 1, silver: state.silver + income.silver, insight: state.insight + income.insight });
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
