// Fixes from the CodeRabbit review of PR #1 (v0.9.0), checked through real input where a user has it.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "./support/fixtures.ts";
import type { RunLog } from "../apps/client/src/debug-api.ts";

const FIX = "packages/core/test/fixtures";
const golden = JSON.parse(readFileSync(join(FIX, "battles.json"), "utf8")) as { seed: number; a: string; b: string }[];
const board = (name: string) => JSON.parse(readFileSync(join(FIX, "boards", `${name}.json`), "utf8")) as RunLog;

test("on a short landscape screen the whole battlefield stays in view", async ({ game, page }) => {
  await page.setViewportSize({ width: 640, height: 360 });
  await game.open();
  const g = golden[0]!;
  await game.call("previewBattle", g.seed, board(g.a), board(g.b));
  const f = (await game.call("battleView")).field;
  expect(f.top, "top row").toBeGreaterThanOrEqual(0);
  expect(f.bottom, "bottom row").toBeLessThanOrEqual(360);
  expect(f.left).toBeGreaterThanOrEqual(0);
  expect(f.right).toBeLessThanOrEqual(640);
});

test("battle effects are pooled: a long battle reuses them instead of creating new ones", async ({ game }) => {
  await game.open();
  const g = golden[0]!;
  await game.call("previewBattle", g.seed, board(g.a), board(g.b));
  await game.press("battle-start");
  await game.press("speed-4");
  await expect.poll(async () => (await game.call("battleView")).fx.pooled, { timeout: 20_000 }).toBeGreaterThan(0);
});

test("a new run fights its first battle at 1x, whatever the last run used", async ({ game }) => {
  await game.open();
  await game.press("fight");
  await game.press("speed-4");
  expect((await game.call("battleView")).speed).toBe(4);
  await game.press("battle-skip");
  await game.press("battle-back");
  // The New run button sits on the end screen; reaching it takes a whole run, so start the next run directly.
  await game.call("newRun", 99);
  await game.press("fight");
  expect((await game.call("battleView")).speed).toBe(1);
  await expect(game.testId("speed-1")).toHaveAttribute("aria-pressed", "true");
});

test("blocked storage does not stop the game from starting or battles from opening", async ({ game, page }) => {
  await page.addInitScript(() => {
    for (const m of ["getItem", "setItem", "removeItem"] as const) {
      Storage.prototype[m] = () => { throw new DOMException("blocked", "SecurityError"); };
    }
  });
  await game.open();
  await game.press("fight");
  expect((await game.call("battleView")).phase).toBe("preview");
  await game.press("speed-2");
  expect((await game.call("battleView")).speed).toBe(2);
});

test("the results panel scrolls instead of overflowing a small screen", async ({ game, page }) => {
  await page.setViewportSize({ width: 640, height: 360 });
  await game.open();
  await game.press("fight");
  await game.press("battle-skip");
  const panel = game.testId("battle-results");
  await expect(panel).toBeVisible();
  const box = (await panel.boundingBox())!;
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.y + box.height).toBeLessThanOrEqual(360);
  await expect(panel).toHaveCSS("overflow-y", "auto");
});

test("shop cards work from the keyboard: Tab to a card, Enter arms tap-to-place", async ({ game, page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "keyboard input is a desktop concern");
  await game.open();
  await game.testId("shop-0").focus();
  await expect(game.testId("shop-0")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(game.testId("shop-0")).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press(" ");
  await expect(game.testId("shop-0")).toHaveAttribute("aria-pressed", "false");
});

test("inspect shows a merged structure's own level in its rules text", async ({ game }) => {
  const seed = await game.open({ seed: 1, offering: ["spear-camp", "spear-camp"] });
  expect(seed).toBeGreaterThan(0);
  const b = (await game.call("state")).board;
  const hex = b.tiles.find((t) => t.colonized && !t.feature && t.id !== b.hearth)!.id;
  await game.dragCardToHex("spear-camp", hex);
  const before = await game.testId("inspect-text").textContent();
  await game.press((await game.card("spear-camp")));
  await expect.poll(async () => (await game.call("state")).structures[0]!.level).toBe(2);
  await game.call("select", hex);
  await expect(game.testId("inspect-text")).not.toHaveText(before ?? "");
  await expect(game.testId("inspect-text")).toContainText("10%");
});
