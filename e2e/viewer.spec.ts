// 0.6.0 battle viewer through real input: Fight, preview, Fight!, speed, pause, skip, results, back.
import { readFileSync } from "node:fs";
import { expect, test, type Game } from "./support/fixtures.ts";

const golden = JSON.parse(readFileSync("packages/core/test/fixtures/battles.json", "utf8")) as { winner: string; ticks: number; hash: string }[];

async function openBattle(game: Game, n: number): Promise<void> {
  await game.page.goto(`./?debug=1&seed=1234&battle=${n}`);
  await game.page.waitForFunction(() => window.__game?.ready === true && window.__game.battleView().phase === "preview");
}

test("Fight opens the preview of both boards; Fight! plays; the battle ends with results and Back returns", async ({ game }) => {
  await game.open({ seed: 1234, offering: ["spear-camp"] });
  const st = await game.call("state");
  const ring = st.board.tiles.filter((t) => t.colonized && t.id !== st.board.hearth).sort((x, y) => x.r - y.r || x.q - y.q).map((t) => t.id);
  await game.dragCardToHex("spear-camp", ring[0]!);
  await game.press("action-staff");
  await game.press("action-staff");
  await expect(game.testId("inspect-kin")).toHaveText("2 / 3");
  await game.press("fight");
  await expect.poll(async () => (await game.call("battleView")).phase).toBe("preview");
  await expect(game.testId("tray")).toBeHidden();
  await expect(game.testId("battle-start")).toBeVisible();
  const units = (await game.call("battleView")).units;
  expect(units).toBeGreaterThanOrEqual(4);
  await game.press("battle-start");
  await expect.poll(async () => (await game.call("battleView")).phase).toBe("playing");
  await expect.poll(async () => (await game.call("battleView")).tick).toBeGreaterThan(5);
  await game.press("speed-4");
  await expect.poll(async () => (await game.call("battleView")).phase, { timeout: 30_000 }).toBe("done");
  await expect(game.testId("battle-results")).toBeVisible();
  await expect(game.testId("results-winner")).toHaveText(/Victory|Defeat|Draw/);
  await expect(game.testId("results-row-hearth")).toBeVisible();
  await game.press("battle-back");
  await expect.poll(async () => (await game.call("battleView")).phase).toBe("idle");
  await expect(game.testId("tray")).toBeVisible();
  expect((await game.call("state")).structures).toHaveLength(1);
});

test("every golden battle rendered in the viewer ends with the core's winner and hash", async ({ game }) => {
  for (const [n, g] of golden.entries()) {
    await openBattle(game, n);
    await game.press("battle-start");
    await game.press("speed-4");
    await expect.poll(async () => (await game.call("battleView")).phase, { timeout: 30_000 }).toBe("done");
    expect((await game.call("battleView")).result).toEqual({ winner: g.winner, ticks: g.ticks, hash: g.hash });
  }
});

test("pause stops the clock, resume restarts it, skip shows results within a frame", async ({ game }) => {
  await openBattle(game, 0);
  await game.press("battle-start");
  await expect.poll(async () => (await game.call("battleView")).tick).toBeGreaterThan(3);
  await game.press("battle-pause");
  await expect(game.testId("battle-pause")).toHaveText("Resume");
  const t = (await game.call("battleView")).tick;
  await game.page.waitForTimeout(400);
  expect((await game.call("battleView")).tick).toBe(t);
  await game.press("battle-pause");
  await expect.poll(async () => (await game.call("battleView")).tick).toBeGreaterThan(t);
  await game.press("battle-skip");
  const after = await game.page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(window.__game!.battleView().phase))));
  expect(after).toBe("done");
  expect((await game.call("battleView")).result?.hash).toBe(golden[0]!.hash);
  await expect(game.testId("battle-results")).toBeVisible();
  await expect(game.page.locator("[data-best='1']")).toHaveCount(1);
});

test("the chosen speed and the numbers setting are remembered", async ({ game, page }) => {
  await openBattle(game, 0);
  expect((await game.call("battleView")).speed).toBe(1);
  expect((await game.call("battleView")).numbers).toBe(!game.touch);
  await game.press("speed-2");
  await game.press("numbers-toggle");
  await expect(game.testId("speed-2")).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await page.waitForFunction(() => window.__game?.battleView().phase === "preview");
  expect((await game.call("battleView")).speed).toBe(2);
  expect((await game.call("battleView")).numbers).toBe(game.touch);
});
