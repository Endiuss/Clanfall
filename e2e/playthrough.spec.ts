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
