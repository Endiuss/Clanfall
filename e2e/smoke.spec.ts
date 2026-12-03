import { readFileSync } from "node:fs";
import { HUD_FIELDS, expect, test } from "./support/fixtures.ts";

// The repo's VERSION file: a server that shows anything else is serving stale code.
const REPO_VERSION = readFileSync("VERSION", "utf8").trim();

test("boots clean: canvas, HUD, controls and version, no console errors", async ({ game, page }) => {
  await game.open();
  await expect(game.testId("board")).toBeVisible();
  for (const f of HUD_FIELDS) await expect(game.testId(`hud-${f}`)).toHaveText(/^\d+$/);
  await expect(game.testId("end-turn")).toBeEnabled();
  await expect(game.testId("jobs-panel")).toBeVisible();
  for (const job of ["farmer", "woodcutter", "miner"]) {
    await expect(game.testId(`job-${job}-inc`)).toBeVisible();
    await expect(game.testId(`job-${job}-dec`)).toBeVisible();
  }
  const version = await page.evaluate(() => window.__game!.version);
  expect(version, "the served game is not the version in the repo (stale server?)").toBe(REPO_VERSION);
  await expect(game.testId("version")).toHaveText(`Clanfall ${version}`);
  await game.expectHudMatchesState();
  expect((await game.call("stats")).boardChildren).toBe(36);
});

test("starting HUD for a seeded match", async ({ game }) => {
  await game.open({ seed: 1234 });
  expect(await game.hud()).toEqual({ turn: 0, food: 30, wood: 20, gold: 0, renown: 0, "claim-cost": 10, queued: 0 });
  await expect(game.testId("jobs-idle")).toHaveText("0");
  await expect(game.testId("job-farmer-count")).toHaveText("5");
});

test("the same seed draws the same map", async ({ game }) => {
  await game.open({ seed: 77 });
  const a = (await game.call("state")).tiles.map((t) => t.biome);
  await game.open({ seed: 77 });
  const b = (await game.call("state")).tiles.map((t) => t.biome);
  expect(b).toEqual(a);
});
