// The battle screen's state machine, pure so it can be unit tested without Pixi or a DOM.
import type { BattlePhase } from "./debug-api.ts";

export type BattleAction = "preview" | "start" | "pause" | "resume" | "skip" | "end" | "exit";

/** The phase after an action, or the same phase when the action does not apply there. */
export function nextPhase(phase: BattlePhase, action: BattleAction): BattlePhase {
  switch (action) {
    case "preview": return "preview";
    case "start": return phase === "preview" ? "playing" : phase;
    case "pause": return phase === "playing" ? "paused" : phase;
    case "resume": return phase === "paused" ? "playing" : phase;
    case "skip":
    case "end": return phase === "preview" || phase === "playing" || phase === "paused" ? "done" : phase;
    case "exit": return "idle";
  }
}

/** Simulation ticks to run this frame at a speed, carrying the fraction over; never more than `cap` per frame. */
export function ticksFor(acc: number, ms: number, ticksPerSecond: number, speed: number, cap = 40): { ticks: number; acc: number } {
  let a = acc + (ms / 1000) * ticksPerSecond * speed;
  const ticks = Math.min(cap, Math.floor(a));
  a -= ticks;
  return { ticks, acc: Math.min(a, 1) };
}
