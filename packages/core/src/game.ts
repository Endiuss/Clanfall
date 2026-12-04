// A whole run: shop commands plus the round's battle against a bot, Trophies, Hearths, the Last Stand and the end.
import { battle, sideOf, type BattleResult, type BattleSide } from "./battle/battle.js";
import { battleSeed } from "./battle/seed.js";
import { botRun, botSeed } from "./bots/simple.js";
import { applyShopCommand, advanceRound, type Command, type CommandError } from "./commands.js";
import { RULES } from "./rules.js";
import { STRUCTURES } from "./structures.js";
import type { Result, RunState } from "./types.js";

/** The opponent met in the current round: the simple bot's board after playing as many rounds itself. */
export function opponentOf(state: RunState): BattleSide {
  return sideOf(botRun(botSeed(state.seed, state.round), state.round));
}

/** The battle `fight` resolves now: the viewer plays exactly this. */
export function fightOf(state: RunState): { seed: number; a: BattleSide; b: BattleSide } {
  return { seed: battleSeed(state.seed, state.round), a: sideOf(state), b: opponentOf(state) };
}

/** Points a structure earned in a battle: damage dealt plus healing. */
function credit(r: BattleResult, state: RunState): { uid: number; points: number }[] {
  return state.structures.map((s) => {
    const st = r.stats.find((x) => x.side === "a" && x.source === s.uid);
    return { uid: s.uid, points: st ? st.damageDealt + st.healing : 0 };
  });
}

function resolveFight(state: RunState): RunState {
  const f = fightOf(state);
  const r = battle(f.seed, f.a, f.b);
  const result = r.winner === "a" ? "win" : r.winner === "b" ? "loss" : "draw";
  const lastStand = state.phase === "last-stand";
  let { trophies, hearths, lastStandUsed } = state;
  let phase: RunState["phase"] = state.phase;
  if (lastStand) {
    if (result === "win") { hearths = 1; lastStandUsed = true; phase = "shop"; }
    else if (result === "loss") phase = "lost";
  } else if (result === "win") {
    trophies++;
    if (trophies >= RULES.run.trophiesToWin) phase = "won";
  } else if (result === "loss") {
    hearths--;
    if (hearths <= 0) phase = lastStandUsed ? "lost" : "last-stand";
  }
  const points = new Map(state.points.map((p) => [p.uid, p.points]));
  for (const c of credit(r, state)) points.set(c.uid, (points.get(c.uid) ?? 0) + c.points);
  const done: RunState = {
    ...state,
    trophies,
    hearths,
    lastStandUsed,
    phase,
    history: [...state.history, { round: state.round, result, lastStand, hash: r.hash }],
    points: [...points].map(([uid, p]) => ({ uid, points: p })).sort((a, b) => a.uid - b.uid),
  };
  return phase === "won" || phase === "lost" ? done : advanceRound(done);
}

/** The structure with the most damage plus healing over the run, by name, or null. */
export function bestStructure(state: RunState): { name: string; points: number } | null {
  let best: { name: string; points: number } | null = null;
  for (const p of state.points) {
    const s = state.structures.find((x) => x.uid === p.uid);
    if (s && p.points > 0 && (!best || p.points > best.points)) best = { name: STRUCTURES[s.kind].name, points: p.points };
  }
  return best;
}

/** Validate and apply one command. Pure: never mutates `state`; an invalid command returns why. */
export function applyCommand(state: RunState, cmd: Command): Result<RunState, CommandError> {
  if (state.phase === "won" || state.phase === "lost") return { ok: false, error: "run-over" };
  if (cmd.type === "fight") return { ok: true, value: resolveFight(state) };
  return applyShopCommand(state, cmd);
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
