import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { nextPhase, ticksFor, type BattleAction } from "../src/battle-phase.ts";
import type { BattlePhase } from "../src/debug-api.ts";

const PHASES: BattlePhase[] = ["idle", "preview", "playing", "paused", "done"];
const ACTIONS: BattleAction[] = ["preview", "start", "pause", "resume", "skip", "end", "exit"];

describe("battle screen state machine", () => {
  it("follows the transition table", () => {
    const table: Record<BattlePhase, Partial<Record<BattleAction, BattlePhase>>> = {
      idle: { preview: "preview", start: "idle", pause: "idle", resume: "idle", skip: "idle", end: "idle", exit: "idle" },
      preview: { preview: "preview", start: "playing", pause: "preview", resume: "preview", skip: "done", end: "done", exit: "idle" },
      playing: { preview: "preview", start: "playing", pause: "paused", resume: "playing", skip: "done", end: "done", exit: "idle" },
      paused: { preview: "preview", start: "paused", pause: "paused", resume: "playing", skip: "done", end: "done", exit: "idle" },
      done: { preview: "preview", start: "done", pause: "done", resume: "done", skip: "done", end: "done", exit: "idle" },
    };
    for (const p of PHASES) for (const a of ACTIONS) expect(nextPhase(p, a), `${p} + ${a}`).toBe(table[p][a]);
  });

  it("any action sequence that ends with skip from a started battle lands on done, and exit always returns to idle", () => {
    fc.assert(fc.property(fc.array(fc.constantFrom(...ACTIONS)), (seq) => {
      let p: BattlePhase = "preview";
      for (const a of seq) p = nextPhase(p, a);
      expect(nextPhase(p, "exit")).toBe("idle");
      if (p !== "idle") expect(nextPhase(p, "skip")).toBe("done");
    }));
  });
});

describe("ticks per frame", () => {
  it("runs 20 ticks a second at 1x, twice as many at 2x, carrying fractions", () => {
    expect(ticksFor(0, 1000, 20, 1)).toEqual({ ticks: 20, acc: 0 });
    expect(ticksFor(0, 1000, 20, 2)).toEqual({ ticks: 40, acc: 0 });
    expect(ticksFor(0, 25, 20, 1)).toEqual({ ticks: 0, acc: 0.5 });
    expect(ticksFor(0.5, 25, 20, 1)).toEqual({ ticks: 1, acc: 0 });
    expect(ticksFor(0, 16.666, 20, 4).ticks).toBe(1);
  });

  it("caps a long frame and drops the backlog instead of piling it up", () => {
    expect(ticksFor(0, 10_000, 20, 4)).toEqual({ ticks: 40, acc: 1 });
    expect(ticksFor(0, 10_000, 20, 4, 10).ticks).toBe(10);
  });

  it("over many frames runs exactly speed x 20 ticks per second when frames are short", () => {
    fc.assert(fc.property(fc.constantFrom(1, 2, 4), fc.array(fc.integer({ min: 1, max: 50 }), { minLength: 1, maxLength: 200 }), (speed, frames) => {
      let acc = 0;
      let total = 0;
      for (const ms of frames) { const r = ticksFor(acc, ms, 20, speed); acc = r.acc; total += r.ticks; }
      const ms = frames.reduce((a, b) => a + b, 0);
      expect(Math.abs(total - (ms / 1000) * 20 * speed)).toBeLessThanOrEqual(1 + 1e-9);
    }));
  });
});
