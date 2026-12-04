// Debug only (`?battle=<n>`): the golden battle fixtures from the core tests, so a known battle can be watched.
import { applyAll, createRun, sideOf, type BattleSide, type Command } from "@clanfall/core";
import battles from "../../../packages/core/test/fixtures/battles.json";

const boards = import.meta.glob<{ seed: number; commands: Command[] }>("../../../packages/core/test/fixtures/boards/*.json", { eager: true, import: "default" });

export const GOLDEN = battles as { seed: number; a: string; b: string; winner: string; ticks: number; hash: string }[];

export function goldenSides(n: number): { seed: number; a: BattleSide; b: BattleSide } {
  const g = GOLDEN[n] ?? GOLDEN[0]!;
  const side = (name: string): BattleSide => {
    const log = Object.entries(boards).find(([k]) => k.endsWith(`/${name}.json`))?.[1];
    if (!log) throw new Error(`no board fixture ${name}`);
    return sideOf(applyAll(createRun(log.seed), log.commands).state);
  };
  return { seed: g.seed, a: side(g.a), b: side(g.b) };
}
