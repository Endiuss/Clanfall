// Visual regression. Baselines live in e2e/__screenshots__, one per project and OS.
// After an intended visual change: npm run e2e:update-snapshots, then review the new PNGs in the diff.
import { expect, test } from "./support/fixtures.ts";

const shot = (game: { testId(id: string): import("@playwright/test").Locator }) => ({
  // The version label changes every release; mask it so baselines survive version bumps.
  mask: [game.testId("version")],
  fullPage: true,
});

test("seeded board at match start", async ({ game, page }) => {
  await game.open({ seed: 1234 });
  await expect(page).toHaveScreenshot("board-start.png", shot(game));
});

test("board after claims, job changes and two turns", async ({ game, page }) => {
  await game.open({ seed: 1234 });
  await game.press("job-farmer-dec");
  await game.press("job-woodcutter-inc");
  await game.tapTile(1);
  await game.press("end-turn");
  await game.tapTile(6);
  await game.tapTile(2);
  await game.press("end-turn");
  await expect(game.testId("hud-turn")).toHaveText("2");
  await expect(page).toHaveScreenshot("board-turn-2.png", shot(game));
});

test("refused tap shows the reason", async ({ game, page }) => {
  await game.open({ seed: 1234 });
  await game.tapTile(35);
  await expect(game.testId("hud-message")).toHaveText("tile-owned");
  await expect(page).toHaveScreenshot("board-refused.png", shot(game));
});
