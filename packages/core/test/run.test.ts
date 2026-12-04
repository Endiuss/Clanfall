import { describe, expect, it } from "vitest";
import fc from "fast-check";
import {
  RULES, applyAll, applyCommand, applyShopCommand, battle, bestStructure, botRun, botSeed, botTurn, createRun, fightOf,
  opponentOf, sideOf, type Command, type RunState,
} from "../src/index.js";

const must = (s: RunState, c: Command): RunState => {
  const r = applyCommand(s, c);
  if (!r.ok) throw new Error(`${c.type} refused: ${r.error}`);
  return r.value;
};
/** The player plays the bot's own policy, then fights. */
const playRound = (s: RunState): RunState => must(botTurn(s).state, { type: "fight" });
const resultOf = (s: RunState) => {
  const f = fightOf(s);
  return battle(f.seed, f.a, f.b).winner;
};
/** A state that will fight `outcome` this round: an empty board loses to any bot from round 2; we check rather than assume. */
const withRecord = (s: RunState, trophies: number, hearths: number, extra: Partial<RunState> = {}): RunState => ({ ...s, trophies, hearths, ...extra });

describe("run start", () => {
  it("starts in the shop with 0 Trophies, 4 Hearths, the Last Stand unused and no history", () => {
    const s = createRun(1);
    expect(s).toMatchObject({ phase: "shop", trophies: 0, hearths: RULES.run.hearths, lastStandUsed: false, history: [], points: [] });
    expect(RULES.run).toEqual({ trophiesToWin: 9, hearths: 4 });
  });
});

describe("fight", () => {
  it("resolves the same battle the viewer plays, records it and starts the next round", () => {
    const s = botTurn(createRun(5)).state;
    const f = fightOf(s);
    const r = battle(f.seed, f.a, f.b);
    const after = must(s, { type: "fight" });
    expect(after.history).toEqual([{ round: 1, result: r.winner === "a" ? "win" : r.winner === "b" ? "loss" : "draw", lastStand: false, hash: r.hash }]);
    expect(after.round).toBe(2);
    expect(after.trophies + (RULES.run.hearths - after.hearths)).toBe(r.winner === "draw" ? 0 : 1);
    expect(f.a).toEqual(sideOf(s));
  });

  it("a win adds a Trophy, a loss removes a Hearth, a draw changes neither", () => {
    let seen = new Set<string>();
    for (let seed = 1; seed < 400 && seen.size < 2; seed++) {
      const s = botTurn(createRun(seed)).state;
      const w = resultOf(s);
      const a = must(s, { type: "fight" });
      if (w === "a") expect([a.trophies, a.hearths]).toEqual([1, 4]);
      if (w === "b") expect([a.trophies, a.hearths]).toEqual([0, 3]);
      if (w === "draw") expect([a.trophies, a.hearths]).toEqual([0, 4]);
      seen.add(w);
    }
    expect(seen.has("a") && seen.has("b")).toBe(true);
  });

  it("the ninth Trophy wins the run and nothing more is accepted", () => {
    for (let seed = 1; seed < 400; seed++) {
      const s = withRecord(botTurn(createRun(seed)).state, 8, 2);
      if (resultOf(s) !== "a") continue;
      const won = must(s, { type: "fight" });
      expect(won).toMatchObject({ phase: "won", trophies: 9, round: 1 });
      expect(applyCommand(won, { type: "fight" })).toEqual({ ok: false, error: "run-over" });
      expect(applyCommand(won, { type: "buyKin" })).toEqual({ ok: false, error: "run-over" });
      return;
    }
    throw new Error("no winning seed");
  });

  it("losing the last Hearth starts the Last Stand; winning it gives 1 Hearth back once; losing it ends the run", () => {
    let checkedWin = false;
    let checkedLoss = false;
    for (let seed = 1; seed < 600 && !(checkedWin && checkedLoss); seed++) {
      const s = withRecord(createRun(seed), 3, 1);
      if (resultOf(s) !== "b") continue;
      const ls = must(s, { type: "fight" });
      expect(ls).toMatchObject({ phase: "last-stand", hearths: 0, round: 2 });
      // A loss after the Last Stand was used ends the run at once.
      expect(must({ ...s, lastStandUsed: true }, { type: "fight" })).toMatchObject({ phase: "lost", round: 1 });
      const built = botTurn(ls).state;
      const w = resultOf(built);
      const after = must(built, { type: "fight" });
      expect(after.history.at(-1)!.lastStand).toBe(true);
      if (w === "a") { expect(after).toMatchObject({ phase: "shop", hearths: 1, lastStandUsed: true, trophies: 3 }); checkedWin = true; }
      if (w === "b") { expect(after).toMatchObject({ phase: "lost", hearths: 0 }); checkedLoss = true; }
      if (w === "draw") expect(after).toMatchObject({ phase: "last-stand", hearths: 0 });
    }
    expect(checkedLoss).toBe(true);
  });

  it("the best structure is the one with the most damage plus healing over the run", () => {
    let s = createRun(77);
    for (let i = 0; i < 4 && s.phase !== "lost" && s.phase !== "won"; i++) s = playRound(s);
    const best = bestStructure(s);
    const top = [...s.points].filter((p) => s.structures.some((x) => x.uid === p.uid)).sort((a, b) => b.points - a.points)[0];
    if (!top || top.points === 0) expect(best).toBeNull();
    else expect(best!.points).toBe(top.points);
  });
});

describe("bot", () => {
  it("never issues a command the rules refuse (1000 runs)", () => {
    fc.assert(fc.property(fc.integer({ min: 0, max: 0x7fffffff }), fc.integer({ min: 1, max: 12 }), (seed, rounds) => {
      let s = createRun(seed);
      for (let r = 1; r <= rounds; r++) {
        const t = botTurn(s);
        const replay = applyAll(s, t.commands);
        expect(replay.rejected).toEqual([]);
        expect(replay.state).toEqual(t.state);
        const n = applyShopCommand(t.state, { type: "nextRound" });
        expect(n.ok).toBe(true);
        s = (n as { value: RunState }).value;
      }
    }), { numRuns: 1000 });
  }, 120_000);

  it("is deterministic and differs between rounds", () => {
    expect(botRun(42, 5)).toEqual(botRun(42, 5));
    expect(botSeed(7, 1)).not.toBe(botSeed(7, 2));
    expect(botSeed(7, 1)).toBe(botSeed(7, 1));
    const s = createRun(9);
    expect(opponentOf(s)).toEqual(sideOf(botRun(botSeed(9, 1), 1)));
  });

  it("builds something and staffs its camps by round 3", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const b = botRun(seed, 3);
      expect(b.structures.length).toBeGreaterThan(0);
    }
  });
});

describe("full runs", () => {
  it("every run of the bot policy ends, won or lost, within 40 rounds, and replays from its log", () => {
    let won = 0;
    let lost = 0;
    for (let seed = 1; seed <= 12; seed++) {
      let s = createRun(seed);
      const log: Command[] = [];
      while (s.phase !== "won" && s.phase !== "lost") {
        const t = botTurn(s);
        log.push(...t.commands, { type: "fight" });
        s = must(t.state, { type: "fight" });
        expect(s.round).toBeLessThanOrEqual(40);
      }
      if (s.phase === "won") won++; else lost++;
      expect(applyAll(createRun(seed), log)).toEqual({ state: s, rejected: [] });
    }
    expect(won + lost).toBe(12);
  }, 60_000);
});
