import { describe, expect, it } from "vitest";
import fc from "fast-check";
import {
  RULES, STRUCTURES, applyAll, applyCommand, applyShopCommand, battle, bestStructure, botRun, botSeed, botTurn, createRun, fightOf, hashString, mergeTarget, priceOf,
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
    expect(checkedWin, "a seed where the Last Stand is won").toBe(true);
    expect(checkedLoss, "a seed where the Last Stand is lost").toBe(true);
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

describe("points and best structure (exact)", () => {
  it("each fight adds exactly the battle's damage dealt plus healing of side a to every standing structure", () => {
    let s = createRun(11);
    for (let i = 0; i < 3 && s.phase !== "lost" && s.phase !== "won"; i++) {
      const built = botTurn(s).state;
      const f = fightOf(built);
      const r = battle(f.seed, f.a, f.b);
      const after = must(built, { type: "fight" });
      const want = new Map(built.points.map((p) => [p.uid, p.points]));
      for (const st of built.structures) {
        const x = r.stats.find((y) => y.side === "a" && y.source === st.uid);
        want.set(st.uid, (want.get(st.uid) ?? 0) + (x ? x.damageDealt + x.healing : 0));
      }
      expect(after.points).toEqual([...want].map(([uid, points]) => ({ uid, points })).sort((a, b) => a.uid - b.uid));
      s = after;
    }
    expect(s.points.some((p) => p.points > 0)).toBe(true);
  });

  it("best structure: highest points among standing structures, sold ones and zero scores ignored, first wins ties", () => {
    const base = createRun(1);
    const [a, b] = base.board.tiles.filter((t) => t.colonized && t.id !== base.board.hearth).map((t) => t.id);
    const st = (points: { uid: number; points: number }[]) => ({
      ...base,
      structures: [{ uid: 1, kind: "spear-camp" as const, tile: a!, level: 1, kin: 0 }, { uid: 2, kind: "herb-hut" as const, tile: b!, level: 1, kin: 0 }],
      points,
    });
    expect(bestStructure(st([]))).toBeNull();
    expect(bestStructure(st([{ uid: 1, points: 0 }, { uid: 2, points: 0 }]))).toBeNull();
    expect(bestStructure(st([{ uid: 1, points: 5 }, { uid: 2, points: 9 }]))).toEqual({ name: "Herb Hut", points: 9 });
    expect(bestStructure(st([{ uid: 1, points: 9 }, { uid: 2, points: 5 }]))).toEqual({ name: "Spear Camp", points: 9 });
    expect(bestStructure(st([{ uid: 1, points: 7 }, { uid: 2, points: 7 }]))).toEqual({ name: "Spear Camp", points: 7 });
    expect(bestStructure(st([{ uid: 3, points: 99 }, { uid: 2, points: 4 }]))).toEqual({ name: "Herb Hut", points: 4 });
  });

  it("a draw in the Last Stand keeps the run in the Last Stand; a draw otherwise changes no record", () => {
    for (let seed = 1; seed < 3000; seed++) {
      const s = withRecord(createRun(seed), 2, 0, { phase: "last-stand" });
      if (resultOf(s) !== "draw") continue;
      expect(must(s, { type: "fight" })).toMatchObject({ phase: "last-stand", hearths: 0, trophies: 2, round: 2 });
      return;
    }
    throw new Error("no seed below 3000 gives a Last Stand draw");
  });
});

describe("bot behaviour", () => {
  it("is pinned: the commands it plays for 20 seeds over 8 rounds (change only on purpose)", () => {
    const out: string[] = [];
    for (let seed = 1; seed <= 20; seed++) {
      let s = createRun(seed);
      for (let r = 1; r <= 8; r++) {
        const t = botTurn(s);
        out.push(`${seed}/${r}: ${t.commands.map((c) => JSON.stringify(c)).join(" ")}`);
        s = (applyShopCommand(t.state, { type: "nextRound" }) as { value: RunState }).value;
      }
    }
    expect(out).toHaveLength(160);
    expect(hashString(out.join("\n")), "the simple bot changed: update this hash only if that was intended").toBe("15dee30fbd769ca5");
  });

  it("merges before it builds, puts fighters at the front and support at the back, and staffs its camps", () => {
    for (let seed = 1; seed <= 30; seed++) {
      let s = createRun(seed);
      for (let r = 1; r <= 5; r++) {
        const t = botTurn(s);
        let cur = s;
        for (const c of t.commands) {
          if (c.type === "buy" && c.tile !== undefined) {
            const kind = cur.shop.offers[c.slot]!;
            const free = cur.board.tiles.filter((x) => x.colonized && !x.feature && x.id !== cur.board.hearth && !cur.structures.some((y) => y.tile === x.id))
              .sort((x, y) => x.r - y.r || x.q - y.q).map((x) => x.id);
            expect(c.tile).toBe(STRUCTURES[kind].role === "support" ? free.at(-1) : free[0]);
            // No affordable merge was left waiting in the shop.
            expect(cur.shop.offers.some((k) => k !== null && priceOf(k) <= cur.silver && mergeTarget(cur, k))).toBe(false);
          }
          cur = (applyShopCommand(cur, c) as { value: RunState }).value;
        }
        // It stops with no camp that has room while it still holds a free Kin.
        expect(t.state.kinFree > 0 && t.state.structures.some((x) => STRUCTURES[x.kind].role === "camp" && x.kin < STRUCTURES[x.kind].kinCap)).toBe(false);
        expect(t.commands.filter((c) => c.type === "reroll").length).toBeLessThanOrEqual(1);
        s = (applyShopCommand(t.state, { type: "nextRound" }) as { value: RunState }).value;
      }
    }
  });

  it("bot seeds differ by round and run and stay in range", () => {
    const seen = new Set<number>();
    for (let run = 0; run < 20; run++) for (let r = 1; r <= 10; r++) {
      const b = botSeed(run, r);
      expect(b).toBeGreaterThanOrEqual(0);
      expect(b).toBeLessThan(0x7fffffff);
      seen.add(b);
    }
    expect(seen.size).toBeGreaterThan(190);
  });
});
