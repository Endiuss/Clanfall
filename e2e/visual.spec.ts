// Visual regression. Baselines live in e2e/__screenshots__, one per project and OS.
// After an intended visual change: npm run e2e:update-snapshots, then review the new PNGs in the diff.
import { expect, test } from "./support/fixtures.ts";

const shot = (game: { testId(id: string): import("@playwright/test").Locator }) => ({
  // The version label changes every release; mask it so baselines survive version bumps.
  mask: [game.testId("version")],
  fullPage: true,
});

test("seeded board at run start", async ({ game, page }) => {
  await game.open({ seed: 1234 });
  await expect(page).toHaveScreenshot("board-start.png", shot(game));
});

test("inspect panel on the Longhearth", async ({ game, page }) => {
  await game.open({ seed: 1234 });
  await game.tapHex((await game.call("state")).board.hearth);
  await expect(game.testId("inspect-title")).toHaveText("Longhearth");
  await expect(page).toHaveScreenshot("inspect-hearth.png", shot(game));
});

test("whole board zoomed out", async ({ game, page }) => {
  await game.open({ seed: 1234 });
  await game.call("setCamera", { zoom: 0.55 });
  await expect(page).toHaveScreenshot("board-zoomed-out.png", shot(game));
});

test("settlement with structures and a staffed camp", async ({ game, page }) => {
  await game.open({ seed: 1234 });
  const b = (await game.call("state")).board;
  const ring = b.tiles.filter((t) => t.colonized && t.id !== b.hearth).sort((x, y) => x.r - y.r || x.q - y.q).map((t) => t.id);
  for (const [i, kind] of (["spear-camp", "field", "quarry"] as const).entries()) await game.call("command", { type: "buy", kind, tile: ring[i]! });
  await game.call("command", { type: "staff", uid: 1 });
  await game.call("select", ring[0]!);
  await expect(game.testId("inspect-title")).toHaveText("Spear Camp");
  await expect(page).toHaveScreenshot("settlement.png", shot(game));
});
