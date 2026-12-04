// The window.__game contract that agents rely on. If one of these breaks, the skill's recipes break.
import { readFileSync } from "node:fs";
import { expect, replayInNode, test } from "./support/fixtures.ts";
import type { RunLog } from "../apps/client/src/debug-api.ts";

test("replaying the sample run in the browser matches tools/replay.ts", async ({ game }, testInfo) => {
  await game.open();
  const log = JSON.parse(readFileSync("tools/fixtures/sample-run.json", "utf8")) as RunLog;
  const browserHash = await game.call("replay", log);
  expect(browserHash).toBe(replayInNode(log, testInfo.outputPath("sample-run.json")));
  await expect(game.testId("hud-seed")).toHaveText(String(log.seed));
});

test("newRun, log and hash agree with Node", async ({ game }, testInfo) => {
  await game.open();
  await game.call("newRun", 99);
  const log = await game.call("log");
  expect(log).toEqual({ seed: 99, commands: [] });
  expect(await game.call("hash")).toBe(replayInNode(log, testInfo.outputPath("run-99.json")));
});

test("select, inspect and camera calls", async ({ game }) => {
  await game.open();
  const { hearth } = (await game.call("state")).board;
  await game.call("select", hearth);
  expect((await game.call("inspect"))?.title).toBe("Longhearth");
  await game.call("select", null);
  expect(await game.call("inspect")).toBeNull();
  await game.call("setCamera", { zoom: 0.01 });
  expect((await game.call("camera")).zoom).toBe(0.4);
  await game.call("fit");
  expect((await game.call("camera")).zoom).toBeGreaterThan(0.4);
});

test("hexCenter rejects hexes that are not on the board", async ({ game, page }) => {
  await game.open();
  await expect(page.evaluate(() => window.__game!.hexCenter(61))).rejects.toThrow(/no hex 61/);
});
