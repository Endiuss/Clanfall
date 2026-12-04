// 0.7.0 shop through real input: reroll ladder, lock across a round, tap-to-merge, sold slots, uncommon cards.
import { expect, replayInNode, test } from "./support/fixtures.ts";

test("reroll redraws the shop and climbs the price ladder 1, 2, 4", async ({ game }) => {
  await game.open({ seed: 1234 });
  await game.press("reroll");
  await expect.poll(() => game.hud()).toMatchObject({ silver: 9 });
  await expect(game.testId("reroll-price")).toHaveText("2");
  await game.press("reroll");
  await expect.poll(() => game.hud()).toMatchObject({ silver: 7 });
  await expect(game.testId("reroll-price")).toHaveText("4");
  const st = await game.call("state");
  expect(st.shop.rerolls).toBe(2);
  expect(st.shop.offers.every((o) => o !== null)).toBe(true);
  for (const [slot, kind] of st.shop.offers.entries()) await expect(game.testId(`shop-${slot}`)).toHaveAttribute("data-kind", kind!);
});

test("a reroll you cannot afford is refused and changes nothing", async ({ game }) => {
  await game.open({ seed: 1234 });
  for (const silver of [9, 7, 3]) {
    await game.press("reroll");
    await expect.poll(() => game.hud()).toMatchObject({ silver });
  }
  const before = await game.call("state");
  await game.press("reroll");
  await expect(game.testId("hud-message")).toHaveText(/Not enough Silver/);
  expect(await game.call("state")).toEqual(before);
});

test("lock keeps the offers through one round start, then unlocks", async ({ game }) => {
  await game.open({ seed: 1234 });
  const offers = (await game.call("state")).shop.offers;
  await game.press("lock");
  await expect(game.testId("lock")).toHaveAttribute("aria-pressed", "true");
  await game.press("next-round");
  await expect(game.testId("hud-round")).toHaveText("2");
  const st = await game.call("state");
  expect(st.shop.offers).toEqual(offers);
  expect(st.shop.locked).toBe(false);
  await expect(game.testId("lock")).toHaveAttribute("aria-pressed", "false");
  await expect(game.testId("reroll-price")).toHaveText("1");
});

test("tapping a copy of something you own merges it: level 2, the slot reads Sold, the run replays", async ({ game }, testInfo) => {
  await game.open({ seed: 1234, offering: ["spear-camp", "spear-camp"] });
  const b = (await game.call("state")).board;
  const ring = b.tiles.filter((t) => t.colonized && t.id !== b.hearth).sort((x, y) => x.r - y.r || x.q - y.q).map((t) => t.id);
  await game.dragCardToHex("spear-camp", ring[0]!);
  await expect(game.testId("hud-silver")).toHaveText("7");
  const second = await game.card("spear-camp");
  await expect(game.testId(second)).toContainText("Merge → Lv 2");
  await game.press(second);
  await expect(game.testId("hud-silver")).toHaveText("4");
  await expect(game.testId(second)).toHaveText("Sold");
  await expect(game.testId("hud-message")).toHaveText(/level 2/);
  const st = await game.call("state");
  expect(st.structures).toMatchObject([{ kind: "spear-camp", tile: ring[0], level: 2 }]);
  expect((await game.call("stats")).structureTokens).toBe(1);
  await game.expectInspectMatches(ring[0]!);
  expect(await game.call("hash")).toBe(replayInNode(await game.call("log"), testInfo.outputPath("merge.json")));
});

test("an uncommon offer has a green frame and builds like any other", async ({ game }) => {
  await game.open({ seed: 1234, offering: ["rune-stone"] });
  const b = (await game.call("state")).board;
  const [a] = b.tiles.filter((t) => t.colonized && t.id !== b.hearth).sort((x, y) => x.r - y.r || x.q - y.q).map((t) => t.id);
  const card = await game.card("rune-stone");
  await expect(game.testId(card)).toHaveAttribute("data-rarity", "uncommon");
  await expect(game.testId(card)).toHaveCSS("border-color", "rgb(79, 176, 106)");
  await game.dragCardToHex("rune-stone", a!);
  await expect.poll(async () => (await game.call("state")).structures).toMatchObject([{ kind: "rune-stone", tile: a }]);
  await game.expectInspectMatches(a!);
});
