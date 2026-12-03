// Performance and DevTools diagnostics over CDP. Runs as its own project after the functional ones.
// Every test writes its numbers to reports/e2e/perf/<name>.json and attaches them to the HTML report.
// Budgets come from docs/PLAN.md (client-rendering gate): 60 FPS desktop, >= 30 FPS on a throttled phone.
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

test("desktop: frame rate, heap and DOM on a fresh match", async ({ game, page }, testInfo) => {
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

test("throttled phone: 4x CPU + slow 4G, load time and frame rate", async ({ browser }, testInfo) => {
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
  const fps = await measureFps(page, 4000);
  // A turn under throttle: the whole board is rebuilt, which is the heaviest thing the client does today.
  const t1 = Date.now();
  await game.press("end-turn");
  await expect(game.testId("hud-turn")).toHaveText("1");
  const turnMs = Date.now() - t1;
  const m = await metrics(s);
  await save("mobile-throttled", { cpuThrottle: 4, network: "slow4g", loadMs, turnMs, fps, metrics: m, transfer: net() }, testInfo);
  await context.close();
  expect(fps.fps, "throttled mobile FPS").toBeGreaterThanOrEqual(30);
  // The dev server ships ~7 MB of unbundled modules, so the load budget only means something for the build.
  if (process.env["E2E_TARGET"] === "preview") expect(loadMs, "time to first playable frame on slow 4G").toBeLessThan(15_000);
});

test("memory: 40 turns of play do not leak board objects", async ({ game, page }, testInfo) => {
  const s = await cdp(page);
  await game.open();
  // Warm up first: JIT, Pixi's lazy event listeners and GPU caches settle in the first turns.
  for (let i = 0; i < 10; i++) await game.press("end-turn");
  const before = await metrics(s, { gc: true });
  for (let i = 0; i < 40; i++) await game.press("end-turn");
  await expect(game.testId("hud-turn")).toHaveText("50");
  const after = await metrics(s, { gc: true });
  const growthMB = Math.round((after.jsHeapUsedMB - before.jsHeapUsedMB) * 100) / 100;
  await save("memory", { before, after, growthMB, pixi: await game.call("stats") }, testInfo);
  // Before the persistent-tile fix this was ~6 MB (about 150 KB per turn).
  expect(growthMB, "heap growth over 40 turns").toBeLessThan(1);
  expect(after.domNodes - before.domNodes, "DOM nodes").toBeLessThanOrEqual(0);
  expect(after.jsEventListeners - before.jsEventListeners, "event listeners").toBeLessThanOrEqual(0);
  expect((await game.call("stats")).boardChildren).toBe(36);
});

test("trace: Chrome Performance trace of five turns", async ({ game, page, browser }, testInfo) => {
  await game.open();
  const path = "reports/e2e/traces/five-turns.json";
  await trace(browser, page, path, async () => {
    for (let i = 0; i < 5; i++) {
      await game.tapTile(1); // claimed on the first turn, refused after: both paths show in the trace
      await game.press("end-turn");
    }
  });
  await expect(game.testId("hud-turn")).toHaveText("5");
  expect(statSync(path).size).toBeGreaterThan(10_000);
  await testInfo.attach("five-turns.trace.json", { path, contentType: "application/json" });
});
