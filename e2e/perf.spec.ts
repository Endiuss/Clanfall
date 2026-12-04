// Performance and DevTools diagnostics over CDP. Runs as its own project after the functional ones.
// Every test writes its numbers to reports/e2e/perf/<name>.json and attaches them to the HTML report.
// Budgets: 60 FPS desktop, >= 30 FPS on a throttled phone.
import { mkdirSync, statSync, writeFileSync } from "node:fs";
import { devices } from "@playwright/test";
import { NETWORK, cdp, measureFps, metrics, recordNetwork, throttleCpu, throttleNetwork, trace } from "./support/cdp.ts";
import { Game, expect, test } from "./support/fixtures.ts";

const save = async (name: string, data: unknown, testInfo: import("@playwright/test").TestInfo) => {
  mkdirSync("reports/e2e/perf", { recursive: true });
  const body = JSON.stringify(data, null, 2);
  writeFileSync(`reports/e2e/perf/${name}.json`, body);
  await testInfo.attach(`${name}.json`, { body, contentType: "application/json" });
};

test("desktop: frame rate, heap and DOM on a fresh board", async ({ game, page }, testInfo) => {
  const s = await cdp(page);
  const net = await recordNetwork(s);
  await game.open();
  const fps = await measureFps(page, 3000);
  const m = await metrics(s, { gc: true });
  await save("desktop", { fps, metrics: m, network: net(), pixi: await game.call("stats") }, testInfo);
  expect(fps.fps, "desktop FPS").toBeGreaterThanOrEqual(55);
  expect(m.jsHeapUsedMB, "JS heap after GC").toBeLessThan(40);
  expect(net().failed).toEqual([]);
});

test("throttled phone: 4x CPU + slow 4G, load time and frame rate while panning", async ({ browser }, testInfo) => {
  test.setTimeout(120_000);
  const context = await browser.newContext({ ...devices["Pixel 7"] });
  const page = await context.newPage();
  const s = await cdp(page);
  await throttleCpu(s, 4);
  await throttleNetwork(s, NETWORK.slow4g);
  const net = await recordNetwork(s);
  const game = new Game(page, true);
  const t0 = Date.now();
  await game.open();
  const loadMs = Date.now() - t0;
  // Keep the camera moving for the whole sample, so idle frames cannot lift the average.
  let sampling = true;
  const fpsPromise = measureFps(page, 4000).finally(() => { sampling = false; });
  for (let i = 0; sampling; i++) await game.call("setCamera", { x: 150 + (i % 5) * 10, zoom: 0.8 + (i % 4) * 0.2 });
  const fps = await fpsPromise;
  const m = await metrics(s);
  await save("mobile-throttled", { cpuThrottle: 4, network: "slow4g", loadMs, fps, metrics: m, transfer: net() }, testInfo);
  await context.close();
  expect(fps.fps, "throttled mobile FPS").toBeGreaterThanOrEqual(30);
  // The dev server ships unbundled modules, so the load budget only means something for the build.
  if (process.env["E2E_TARGET"] === "preview") expect(loadMs, "time to first playable frame on slow 4G").toBeLessThan(15_000);
});

test("memory: 300 selections and camera moves do not leak", async ({ game, page }, testInfo) => {
  const s = await cdp(page);
  await game.open();
  const run = (n: number) => page.evaluate((n) => {
    const g = window.__game!;
    for (let i = 0; i < n; i++) {
      g.select(i % 61);
      g.setCamera({ zoom: 0.6 + (i % 10) * 0.2, x: 100 + (i % 7) * 20 });
    }
    g.select(null);
  }, n);
  await run(100); // warm up: JIT, Pixi's lazy caches
  const before = await metrics(s, { gc: true });
  await run(300);
  const after = await metrics(s, { gc: true });
  const growthMB = Math.round((after.jsHeapUsedMB - before.jsHeapUsedMB) * 100) / 100;
  await save("memory", { before, after, growthMB, pixi: await game.call("stats") }, testInfo);
  expect(growthMB, "heap growth over 300 operations").toBeLessThan(1);
  expect(after.domNodes - before.domNodes, "DOM nodes").toBeLessThanOrEqual(0);
  expect(after.jsEventListeners - before.jsEventListeners, "event listeners").toBeLessThanOrEqual(0);
  expect((await game.call("stats")).boardChildren).toBe(61);
});

test("trace: Chrome Performance trace of taps, pans and zooms", async ({ game, page, browser }, testInfo) => {
  await game.open();
  const path = "reports/e2e/traces/board-input.json";
  const { hearth } = (await game.call("state")).board;
  await trace(browser, page, path, async () => {
    for (let i = 0; i < 5; i++) {
      await game.tapHex(hearth);
      await page.mouse.wheel(0, i % 2 ? 200 : -200);
    }
  });
  expect(statSync(path).size).toBeGreaterThan(10_000);
  await testInfo.attach("board-input.trace.json", { path, contentType: "application/json" });
});

/** Two armies of 22 units each (44 in all): seven camps with three Kin on both sides. */
async function bigBattle(game: Game): Promise<void> {
  await game.page.evaluate(() => {
    const g = window.__game!;
    const board = g.state().board;
    const near = board.tiles.filter((t) => t.id !== board.hearth && !t.feature && Math.max(Math.abs(t.q), Math.abs(t.r), Math.abs(t.q + t.r)) <= 2).slice(0, 7);
    const kinds = ["spear-camp", "sling-camp", "shieldwall-camp", "herb-hut"] as const;
    const side = { board, structures: near.map((t, i) => ({ uid: i + 1, kind: kinds[i % 4]!, tile: t.id, level: 1, kin: 3 })) };
    g.previewBattle(5, side, side);
  });
  await game.press("battle-start");
  await game.press("speed-4");
}

test("desktop battle: 44 units at 4x hold 60 FPS", async ({ game, page }, testInfo) => {
  await game.open();
  await bigBattle(game);
  await expect.poll(async () => (await game.call("battleView")).units).toBeGreaterThanOrEqual(40);
  const fps = await measureFps(page, 2500);
  await save("battle-desktop", { fps, battle: await game.call("battleView"), pixi: await game.call("stats") }, testInfo);
  expect(fps.fps, "desktop battle FPS").toBeGreaterThanOrEqual(55);
});

test("throttled phone battle: 44 units at 4x hold 30 FPS", async ({ browser }, testInfo) => {
  test.setTimeout(120_000);
  const context = await browser.newContext({ ...devices["Pixel 7"] });
  const page = await context.newPage();
  const s = await cdp(page);
  const game = new Game(page, true);
  await game.open();
  await throttleCpu(s, 4);
  await bigBattle(game);
  const fps = await measureFps(page, 3000);
  await save("battle-mobile-throttled", { cpuThrottle: 4, fps, battle: await game.call("battleView") }, testInfo);
  await context.close();
  expect(fps.fps, "throttled mobile battle FPS").toBeGreaterThanOrEqual(30);
});
