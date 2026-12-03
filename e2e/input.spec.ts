// Real input on the canvas and DOM controls: mouse on the desktop project, touch on the mobile project.
import { expect, test } from "./support/fixtures.ts";

test("tapping an adjacent tile queues a claim and pays wood", async ({ game }) => {
  await game.open({ seed: 1234 });
  await game.tapTile(1);
  await expect(game.testId("hud-queued")).toHaveText("1");
  await expect(game.testId("hud-wood")).toHaveText("10");
  await expect(game.testId("hud-claim-cost")).toHaveText("20");
  const s = await game.call("preview");
  expect(s.tiles[1]!.owner).toBe("you");
  await game.expectHudMatchesState();
});

test("tapping a tile that is not adjacent explains why and queues nothing", async ({ game }) => {
  await game.open({ seed: 1234 });
  await game.tapTile(14);
  await expect(game.testId("hud-message")).toHaveText("tile-not-adjacent");
  await expect(game.testId("hud-queued")).toHaveText("0");
});

test("tapping the rival capital is refused", async ({ game }) => {
  await game.open({ seed: 1234 });
  await game.tapTile(35);
  await expect(game.testId("hud-message")).toHaveText("tile-owned");
});

test("job buttons move villagers through idle", async ({ game }) => {
  await game.open({ seed: 1234 });
  await expect(game.testId("job-woodcutter-inc")).toBeDisabled();
  await game.press("job-farmer-dec");
  await expect(game.testId("jobs-idle")).toHaveText("1");
  await expect(game.testId("job-farmer-count")).toHaveText("4");
  await game.press("job-woodcutter-inc");
  await expect(game.testId("job-woodcutter-count")).toHaveText("1");
  await expect(game.testId("jobs-idle")).toHaveText("0");
  await expect(game.testId("job-miner-dec")).toBeDisabled();
  expect(await game.call("queued")).toEqual([
    { type: "assign", job: "farmer", count: 4 },
    { type: "assign", job: "woodcutter", count: 1 },
  ]);
});

test("end turn resolves orders and runs the economy", async ({ game }) => {
  await game.open({ seed: 1234 });
  await game.press("job-farmer-dec");
  await game.press("job-farmer-dec");
  await game.press("job-woodcutter-inc");
  await game.press("job-woodcutter-inc");
  await game.tapTile(1);
  await game.press("end-turn");
  // 12 ticks: wood 20 - 10 claim + 2 woodcutters * 2 * 12; food 30 + (3 * 2 - 5) * 12; renown 2 tiles * 12.
  await expect.poll(() => game.hud()).toEqual({ turn: 1, food: 42, wood: 58, gold: 0, renown: 24, "claim-cost": 20, queued: 0 });
  await game.expectHudMatchesState();
});

test("board resizes with the viewport and taps still land", async ({ game, page }) => {
  await game.open({ seed: 1234 });
  const vp = page.viewportSize()!;
  const before = await game.call("tileCenter", 1);
  await page.setViewportSize({ width: vp.height, height: vp.width }); // rotate
  await expect.poll(() => game.call("tileCenter", 1)).not.toEqual(before);
  await game.tapTile(6);
  await expect(game.testId("hud-queued")).toHaveText("1");
  expect((await game.call("preview")).tiles[6]!.owner).toBe("you");
});
