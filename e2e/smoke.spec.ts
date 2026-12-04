import { readFileSync } from "node:fs";
import { expect, test } from "./support/fixtures.ts";

// The repo's VERSION file: a server that shows anything else is serving stale code.
const REPO_VERSION = readFileSync("VERSION", "utf8").trim();

test("boots clean: canvas, HUD and version, no console errors", async ({ game, page }) => {
  await game.open({ seed: 1234 });
  await expect(game.testId("board")).toBeVisible();
  await expect(game.testId("hud-seed")).toHaveText("1234");
  await expect(game.testId("inspect-panel")).toBeHidden();
  const version = await page.evaluate(() => window.__game!.version);
  expect(version, "the served game is not the version in the repo (stale server?)").toBe(REPO_VERSION);
  await expect(game.testId("version")).toHaveText(`Clanfall ${version}`);
  expect((await game.call("stats")).boardChildren).toBe(61);
});

test("the same seed draws the same board, another seed a different one", async ({ game }) => {
  await game.open({ seed: 77 });
  const a = (await game.call("state")).board;
  await game.open({ seed: 77 });
  expect((await game.call("state")).board).toEqual(a);
  await game.open({ seed: 78 });
  expect((await game.call("state")).board).not.toEqual(a);
});

test("a new run has 7 colonized hexes around the Longhearth", async ({ game }) => {
  await game.open();
  const b = (await game.call("state")).board;
  expect(b.tiles).toHaveLength(61);
  expect(b.tiles.filter((t) => t.colonized)).toHaveLength(7);
  expect(b.tiles[b.hearth]).toMatchObject({ q: 0, r: 0, colonized: true });
});
