// 0.8.0 a whole run through real input: Fight each round against a bot, Trophies and Hearths, the Last Stand,
// the end screen, New run, and resuming a run after a reload. Shopping in long runs uses the debug autoShop
// (the simple bot's policy through the same commands); every Fight, Skip and Back is a real press.
import { expect, replayInNode, test, type Game } from "./support/fixtures.ts";

async function record(game: Game): Promise<{ trophies: number; hearths: number }> {
  return { trophies: Number(await game.testId("hud-trophies").textContent()), hearths: Number(await game.testId("hud-hearths").textContent()) };
}

test("a round's Fight plays the core's battle and the result lands in the HUD", async ({ game }) => {
  await game.open({ seed: 5 });
  await expect.poll(() => record(game)).toEqual({ trophies: 0, hearths: 4 });
  await expect(game.testId("hud-trophies-goal")).toHaveText("9");
  await game.call("autoShop");
  const expected = await game.call("pendingFight");
  await game.press("fight");
  await expect.poll(async () => (await game.call("battleView")).phase).toBe("preview");
  await game.press("battle-skip");
  await expect.poll(async () => (await game.call("battleView")).result?.hash).toBe(expected.hash);
  await game.press("battle-back");
  await expect(game.testId("hud-round")).toHaveText("2");
  const st = await game.call("state");
  expect(st.history).toEqual([{ round: 1, result: expected.winner === "a" ? "win" : expected.winner === "b" ? "loss" : "draw", lastStand: false, hash: expected.hash }]);
  await expect.poll(() => record(game)).toEqual({ trophies: st.trophies, hearths: st.hearths });
  await expect(game.testId("hud-message")).toHaveText(/Victory|Defeat|Draw/);
});

test("a run that never builds loses every Hearth, plays the Last Stand, and ends in Defeat; New run starts over", async ({ game }, testInfo) => {
  test.setTimeout(120_000);
  await game.open({ seed: 1234 });
  let sawLastStand = false;
  for (let i = 0; i < 20 && !(await game.testId("end-screen").isVisible()); i++) {
    if ((await game.call("state")).phase === "last-stand") {
      sawLastStand = true;
      await expect(game.testId("last-stand")).toBeVisible();
      await expect(game.testId("fight")).toHaveText("Last Stand");
    }
    await game.endRound();
  }
  expect(sawLastStand).toBe(true);
  await expect(game.testId("end-screen")).toBeVisible();
  await expect(game.testId("end-title")).toHaveText("Defeat");
  const st = await game.call("state");
  expect(st.phase).toBe("lost");
  await expect(game.testId("end-record")).toContainText(`${st.trophies} Trophies · 0 Hearths`);
  await expect(game.testId("end-rounds")).toHaveText(String(st.round));
  await expect(game.testId("tray")).toBeHidden();
  expect(await game.call("hash")).toBe(replayInNode(await game.call("log"), testInfo.outputPath("lost.json")));
  await testInfo.attach("defeat.png", { body: await game.page.screenshot(), contentType: "image/png" });

  await game.press("new-run");
  await expect(game.testId("end-screen")).toBeHidden();
  await expect.poll(() => game.hud()).toEqual({ round: 1, silver: 10, insight: 4, kin: 2 });
  await expect.poll(() => record(game)).toEqual({ trophies: 0, hearths: 4 });
  expect((await game.call("log")).commands).toEqual([]);
});

test("a run played with the bot's policy wins 9 Trophies and shows Victory with the best structure", async ({ game }, testInfo) => {
  test.setTimeout(180_000);
  await game.open({ seed: 1 });
  for (let i = 0; i < 30 && !(await game.testId("end-screen").isVisible()); i++) {
    await game.call("autoShop");
    await game.endRound();
  }
  await expect(game.testId("end-title")).toHaveText("Victory!");
  const st = await game.call("state");
  expect(st).toMatchObject({ phase: "won", trophies: 9 });
  await expect(game.testId("end-best")).not.toHaveText("none");
  expect(await game.call("hash")).toBe(replayInNode(await game.call("log"), testInfo.outputPath("won.json")));
  await testInfo.attach("victory.png", { body: await game.page.screenshot(), contentType: "image/png" });
});

test("a reload resumes the run where it was", async ({ game }) => {
  await game.page.goto("./?debug=1");
  await game.page.waitForFunction(() => window.__game?.ready === true);
  await game.call("autoShop");
  await game.endRound();
  await game.call("autoShop");
  const hash = await game.call("hash");
  const log = await game.call("log");
  await game.page.reload();
  await game.page.waitForFunction(() => window.__game?.ready === true);
  expect(await game.call("hash")).toBe(hash);
  expect(await game.call("log")).toEqual(log);
  await expect(game.testId("hud-round")).toHaveText("2");
});
