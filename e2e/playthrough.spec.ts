// Scripted full match, played only through the UI a user has: job buttons, taps on the board, End turn.
// The debug API is used to read state, never to act. After every turn the HUD must match the sim and
// the core invariants must hold; at the end the order log must replay to the same hash in Node.
import type { MatchState } from "@clanfall/core";
import { expect, replayInNode, test } from "./support/fixtures.ts";

const TURNS = 12;
const SEEDS = [1234, 20261203];

function invariants(s: MatchState, me: string): void {
  for (const c of s.clans) {
    for (const [k, v] of Object.entries(c.resources)) expect(Number.isInteger(v) && v >= 0, `${c.id}.${k} = ${v}`).toBe(true);
    const working = c.jobs.farmer + c.jobs.woodcutter + c.jobs.miner;
    expect(working, `${c.id} jobs <= villagers`).toBeLessThanOrEqual(c.villagers);
  }
  // My territory stays one connected region grown from the capital (tile 0).
  const mine = new Set(s.tiles.filter((t) => t.owner === me).map((t) => t.id as number));
  const seen = new Set<number>([0]);
  const stack = [0];
  while (stack.length) for (const n of s.tiles[stack.pop()!]!.neighbors) if (mine.has(n) && !seen.has(n)) { seen.add(n); stack.push(n); }
  expect(seen.size, "territory connected").toBe(mine.size);
}

/** Unowned tiles next to my territory, lowest id first: the player's simple greedy plan. */
function frontier(s: MatchState, me: string): number[] {
  return s.tiles
    .filter((t) => t.owner === null && t.neighbors.some((n) => s.tiles[n]!.owner === me))
    .map((t) => t.id as number)
    .sort((a, b) => a - b);
}

for (const seed of SEEDS) {
  test(`full match, seed ${seed}: ${TURNS} turns of jobs, claims and end turn`, async ({ game }, testInfo) => {
    test.setTimeout(120_000);
    await game.open({ seed });
    const me = await game.call("me");

    // Turn 0: move two farmers to woodcutting, as a player would with the +/- buttons.
    for (let i = 0; i < 2; i++) { await game.press("job-farmer-dec"); await game.press("job-woodcutter-inc"); }
    await expect(game.testId("job-woodcutter-count")).toHaveText("2");
    await expect(game.testId("job-farmer-count")).toHaveText("3");

    let claims = 0;
    for (let turn = 0; turn < TURNS; turn++) {
      await expect(game.testId("hud-turn")).toHaveText(String(turn));
      // Claim while the HUD says we can afford it.
      for (;;) {
        const hud = await game.hud();
        const next = frontier(await game.call("preview"), me)[0];
        if (next === undefined || hud.wood < hud["claim-cost"]) break;
        await game.tapTile(next);
        await expect(game.testId("hud-queued")).toHaveText(String(hud.queued + 1));
        claims++;
      }
      await game.expectHudMatchesState();
      invariants(await game.call("preview"), me);

      await game.press("end-turn");
      await expect(game.testId("hud-turn")).toHaveText(String(turn + 1));
      await expect(game.testId("hud-queued")).toHaveText("0");
      const s = await game.call("state");
      invariants(s, me);
      await game.expectHudMatchesState();
    }

    const end = await game.call("state");
    const owned = end.tiles.filter((t) => t.owner === me).length;
    const clan = end.clans.find((c) => c.id === me)!;
    expect(owned).toBe(claims + 1);
    expect(owned, "a greedy player holds several tiles after 12 turns").toBeGreaterThanOrEqual(6);
    expect(clan.resources.renown).toBeGreaterThan(0);

    // Determinism: the browser's final state is bit-for-bit what tools/replay.ts computes from the log.
    const log = await game.call("orderLog");
    expect(log.turns).toHaveLength(TURNS);
    const file = testInfo.outputPath(`playthrough-${seed}.json`);
    expect(await game.call("hash"), "browser hash == tools/replay.ts hash").toBe(replayInNode(log, file));
    await testInfo.attach(`order-log-${seed}.json`, { path: file, contentType: "application/json" });
    await testInfo.attach(`final-board-${seed}.png`, { body: await game.page.screenshot(), contentType: "image/png" });
  });
}
