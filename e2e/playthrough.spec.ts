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

// Acceptance 3 of 0.4.0: build a 6-structure settlement over three rounds with real input, then replay it in Node.
test("settlement: six structures over three rounds, staffed camp, colonized hex, replay matches", async ({ game }, testInfo) => {
  test.setTimeout(120_000);
  await game.open({ seed: 1234 });
  const b = (await game.call("state")).board;
  const ring = b.tiles.filter((t) => t.colonized && t.id !== b.hearth).sort((x, y) => x.r - y.r || x.q - y.q).map((t) => t.id);
  const plan = ["spear-camp", "sling-camp", "field", "quarry", "woodshed", "herb-hut"] as const;

  for (const [i, kind] of plan.slice(0, 3).entries()) await game.dragCardToHex(kind, ring[i]!);
  await expect(game.testId("hud-silver")).toHaveText("1");
  await game.press("next-round");
  await expect(game.testId("hud-round")).toHaveText("2");
  for (const [i, kind] of plan.slice(3).entries()) {
    await game.press(`card-${kind}`);
    await game.tapHex(ring[i + 3]!);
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
  expect(st.structures.map((s) => s.kind).sort()).toEqual([...plan].sort());
  expect(new Set(st.structures.map((s) => s.tile)).size).toBe(6);
  expect(st.board.tiles.filter((t) => t.colonized)).toHaveLength(8);
  expect(st.silver).toBeGreaterThanOrEqual(0);
  const log = await game.call("log");
  expect(log.commands.length).toBeGreaterThanOrEqual(12);
  expect(await game.call("hash"), "browser hash == tools/replay.ts hash").toBe(replayInNode(log, testInfo.outputPath("settlement.json")));
  await testInfo.attach("settlement.png", { body: await game.page.screenshot(), contentType: "image/png" });
});
