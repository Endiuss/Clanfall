// 0.5.0: the browser computes the same battles as Node (acceptance 1 of the battle simulator).
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "./support/fixtures.ts";
import type { RunLog } from "../apps/client/src/debug-api.ts";

const FIX = "packages/core/test/fixtures";
const golden = JSON.parse(readFileSync(join(FIX, "battles.json"), "utf8")) as { seed: number; a: string; b: string; winner: string; ticks: number; hash: string }[];
const board = (name: string) => JSON.parse(readFileSync(join(FIX, "boards", `${name}.json`), "utf8")) as RunLog;

function nodeBattle(seed: number, a: string, b: string): string {
  const out = execFileSync(process.execPath, ["--import", "tsx", join("tools", "battle.ts"), "--seed", String(seed), join(FIX, "boards", `${a}.json`), join(FIX, "boards", `${b}.json`)], { encoding: "utf8" });
  const hash = /battle hash ([0-9a-f]{16})/.exec(out)?.[1];
  if (!hash) throw new Error(`tools/battle.ts printed no hash:\n${out}`);
  return hash;
}

test("golden battles: browser, Node CLI and the committed table agree", async ({ game }) => {
  await game.open();
  for (const g of golden) {
    const r = await game.call("battle", g.seed, board(g.a), board(g.b));
    expect(r, `${g.a} vs ${g.b}`).toEqual({ winner: g.winner, ticks: g.ticks, hash: g.hash });
    expect(nodeBattle(g.seed, g.a, g.b)).toBe(g.hash);
  }
});

test("a settlement built with real input fights the same battle in the browser and in Node", async ({ game }) => {
  await game.open({ seed: 4321, offering: ["spear-camp"] });
  const b = (await game.call("state")).board;
  const ring = b.tiles.filter((t) => t.colonized && t.id !== b.hearth).sort((x, y) => x.r - y.r || x.q - y.q).map((t) => t.id);
  await game.dragCardToHex("spear-camp", ring[0]!);
  await game.press("action-staff");
  await game.press("action-staff");
  await expect(game.testId("inspect-kin")).toHaveText("2 / 3");
  const mine = await game.call("log");
  const r = await game.call("battle", 3, mine, board("bare"));
  expect(r.winner).toBe("a");
  const state = await game.call("state");
  const again = await game.call("battle", 3, { board: state.board, structures: state.structures }, board("bare"));
  expect(again).toEqual(r);
});
