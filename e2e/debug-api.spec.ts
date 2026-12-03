// The window.__game contract that agents rely on. If one of these breaks, the skill's recipes break.
import { readFileSync } from "node:fs";
import { expect, replayInNode, test } from "./support/fixtures.ts";
import type { OrderLog } from "../apps/client/src/debug-api.ts";

test("replaying the sample fixture in the browser matches tools/replay.ts", async ({ game }, testInfo) => {
  await game.open();
  const log = JSON.parse(readFileSync("tools/fixtures/sample-match.json", "utf8")) as OrderLog;
  const browserHash = await game.call("replay", log);
  expect(browserHash).toBe(replayInNode(log, testInfo.outputPath("sample-match.json")));
  // The replayed match is now on screen with the log's first player as the local user.
  expect(await game.call("me")).toBe("alice");
  await expect(game.testId("hud-turn")).toHaveText("2");
  await game.expectHudMatchesState();
});

test("seed, queue, end turn with rival orders, export the log, replay it", async ({ game }, testInfo) => {
  await game.open();
  await game.call("newMatch", 99);
  expect(await game.call("queue", { type: "claim", tile: 1 })).toEqual({ ok: true });
  expect(await game.call("queue", { type: "claim", tile: 30 })).toEqual({ ok: false, error: "tile-not-adjacent" });
  const out = await game.call("endTurn", [{ type: "claim", tile: 34 }, { type: "claim", tile: 0 }]);
  expect(out.turn).toBe(1);
  expect(out.rejected).toEqual([{ player: "rival", index: 1, error: "tile-owned" }]);
  expect(await game.call("advanceTurns", 3)).toBe(4);
  const log = await game.call("orderLog");
  expect(log.seed).toBe(99);
  expect(log.turns).toHaveLength(4);
  expect(await game.call("hash")).toBe(replayInNode(log, testInfo.outputPath("order-log.json")));
});

test("clearQueue drops queued orders", async ({ game }) => {
  await game.open();
  await game.call("queue", { type: "claim", tile: 1 });
  await expect(game.testId("hud-queued")).toHaveText("1");
  await game.call("clearQueue");
  await expect(game.testId("hud-queued")).toHaveText("0");
  await game.expectHudMatchesState();
});

test("tileCenter rejects tiles that are not on the board", async ({ game, page }) => {
  await game.open();
  await expect(page.evaluate(() => window.__game!.tileCenter(36))).rejects.toThrow(/no tile 36/);
});
