// Scripted tour of a whole board, through the input a user has: taps, drags, zoom. The debug API only reads.
// Every colonized hex is inspected and must show the catalog's data; at the end the run log replays to the same hash.
import { expect, replayInNode, test } from "./support/fixtures.ts";

const SEEDS = [1234, 20261204];

for (const seed of SEEDS) {
  test(`board tour, seed ${seed}: inspect every colonized hex, pan, zoom, replay`, async ({ game }, testInfo) => {
    test.setTimeout(120_000);
    await game.open({ seed });
    const b = (await game.call("state")).board;
    for (const t of b.tiles.filter((x) => x.colonized)) {
      await game.tapHex(t.id);
      await game.expectInspectMatches(t.id);
      await expect(game.testId("inspect-colonized")).toHaveText("colonized");
    }
    // Pan so the front row is reachable, then inspect a front hex.
    await game.call("setCamera", { zoom: 0.8 });
    const front = b.tiles.find((t) => t.r === -3 && t.q === 0)!;
    await game.tapHex(front.id);
    await game.expectInspectMatches(front.id);
    await expect(game.testId("inspect-colonized")).toHaveText("uncolonized");

    const log = await game.call("log");
    const file = testInfo.outputPath(`tour-${seed}.json`);
    expect(await game.call("hash"), "browser hash == tools/replay.ts hash").toBe(replayInNode(log, file));
    await testInfo.attach(`board-${seed}.png`, { body: await game.page.screenshot(), contentType: "image/png" });
  });
}

// Acceptance 3 of 0.4.0 (0.7.0: through the shop): build over three rounds with real input, then replay it in Node.
test("settlement: structures over three rounds from the shop, staffed camp, colonized hex, replay matches", async ({ game }, testInfo) => {
  test.setTimeout(120_000);
  await game.open({ seed: 1234, offering: ["spear-camp", "sling-camp", "field"] });
  const b = (await game.call("state")).board;
  const ring = b.tiles.filter((t) => t.colonized && t.id !== b.hearth).sort((x, y) => x.r - y.r || x.q - y.q).map((t) => t.id);
  const first = ["spear-camp", "sling-camp", "field"] as const;

  for (const [i, kind] of first.entries()) await game.dragCardToHex(kind, ring[i]!);
  await expect(game.testId("hud-silver")).toHaveText("1");
  await game.press("next-round");
  await expect(game.testId("hud-round")).toHaveText("2");
  // Round 2: buy every offer we can afford, left to right: tap to merge, or tap then tap a free hex to place.
  let free = 3;
  for (let slot = 0; slot < 4; slot++) {
    const st = await game.call("state");
    const kind = st.shop.offers[slot];
    const card = game.testId(`shop-${slot}`);
    if (!kind || (await card.getAttribute("data-afford")) !== "1" || free >= ring.length) continue;
    const merges = ((await card.textContent()) ?? "").includes("Merge");
    await game.press(`shop-${slot}`);
    if (!merges) await game.tapHex(ring[free++]!);
    await expect(card).toHaveText("Sold");
  }
  await game.tapHex(ring[0]!);
  await game.press("action-staff");
  await expect(game.testId("inspect-kin")).toHaveText("1 / 3");
  await game.press("action-staff");
  await expect(game.testId("inspect-kin")).toHaveText("2 / 3");
  await game.press("next-round");
  await expect(game.testId("hud-round")).toHaveText("3");
  await game.press("buy-kin");
  await expect(game.testId("hud-kin")).toHaveText("1");
  const frontier = b.tiles.find((t) => !t.colonized && !t.feature && Math.max(Math.abs(t.q), Math.abs(t.r), Math.abs(t.q + t.r)) === 2)!;
  await game.tapHex(frontier.id);
  await game.press("action-colonize");

  const st = await game.call("state");
  expect(st.round).toBe(3);
  const bought = (await game.call("log")).commands.filter((c) => c.type === "buy").length;
  expect(bought).toBeGreaterThanOrEqual(4);
  expect(st.structures.reduce((n, s) => n + s.level, 0), "every buy is a structure or a level").toBe(bought);
  for (const kind of first) expect(st.structures.some((s) => s.kind === kind)).toBe(true);
  expect(new Set(st.structures.map((s) => s.tile)).size).toBe(st.structures.length);
  expect(st.board.tiles.filter((t) => t.colonized)).toHaveLength(8);
  expect(st.silver).toBeGreaterThanOrEqual(0);
  const log = await game.call("log");
  expect(log.commands.length).toBeGreaterThanOrEqual(10);
  expect(await game.call("hash"), "browser hash == tools/replay.ts hash").toBe(replayInNode(log, testInfo.outputPath("settlement.json")));
  await testInfo.attach("settlement.png", { body: await game.page.screenshot(), contentType: "image/png" });
});
