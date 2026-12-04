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
  await game.open({ seed: 1234, offering: ["spear-camp", "field", "quarry"] });
  const b = (await game.call("state")).board;
  const ring = b.tiles.filter((t) => t.colonized && t.id !== b.hearth).sort((x, y) => x.r - y.r || x.q - y.q).map((t) => t.id);
  for (const [i, kind] of (["spear-camp", "field", "quarry"] as const).entries()) await game.call("command", { type: "buy", slot: (await game.call("state")).shop.offers.indexOf(kind), tile: ring[i]! });
  await game.call("command", { type: "staff", uid: 1 });
  await game.call("select", ring[0]!);
  await expect(game.testId("inspect-title")).toHaveText("Spear Camp");
  await expect(page).toHaveScreenshot("settlement.png", shot(game));
});

test("battle preview of a golden fixture", async ({ game, page }) => {
  await page.goto("./?debug=1&seed=1234&battle=0");
  await page.waitForFunction(() => window.__game?.ready === true && window.__game.battleView().phase === "preview");
  await expect(page).toHaveScreenshot("battle-preview.png", shot(game));
});

test("battle results", async ({ game, page }) => {
  await page.goto("./?debug=1&seed=1234&battle=0");
  await page.waitForFunction(() => window.__game?.ready === true && window.__game.battleView().phase === "preview");
  await game.press("battle-skip");
  await expect(game.testId("battle-results")).toBeVisible();
  await expect(page).toHaveScreenshot("battle-results.png", shot(game));
});
