// 0.4.0 build loop through real input (0.7.0: cards come from the shop): cards dragged or tapped onto hexes, structures dragged to move or sell,
// Kin bought, hexes colonized, camps staffed, rounds advanced. Mouse on desktop, touch on mobile.
import { expect, test, type Game } from "./support/fixtures.ts";

/** The six colonized hexes around the Longhearth, nearest the front first. */
async function ring(game: Game): Promise<number[]> {
  const b = (await game.call("state")).board;
  return b.tiles.filter((t) => t.colonized && t.id !== b.hearth).sort((a, c) => a.r - c.r || a.q - c.q).map((t) => t.id);
}

test("run start: HUD shows round 1, 10 Silver, 4 Insight, 2 Kin, and a shop of 4 cards", async ({ game }) => {
  await game.open({ seed: 1234, offering: ["spear-camp"] });
  await expect.poll(() => game.hud()).toEqual({ round: 1, silver: 10, insight: 4, kin: 2 });
  await expect(game.testId("kin-price")).toHaveText("3");
  await expect(game.page.locator("[data-testid^=shop-]")).toHaveCount(4);
  const card = game.testId(await game.card("spear-camp"));
  await expect(card).toContainText("Spear Camp");
  await expect(card).toContainText("3 Silver");
  await expect(card).toHaveAttribute("data-rarity", "common");
  await expect(game.testId("reroll-price")).toHaveText("1");
  await expect(game.testId("lock")).toHaveAttribute("aria-pressed", "false");
});

test("drag a card onto a colonized hex builds it; tap-to-place builds too", async ({ game }) => {
  await game.open({ seed: 1234, offering: ["spear-camp", "field"] });
  const [a, b] = await ring(game);
  await game.dragCardToHex("spear-camp", a!);
  await expect.poll(async () => (await game.call("state")).structures).toHaveLength(1);
  expect((await game.call("state")).structures[0]).toMatchObject({ kind: "spear-camp", tile: a, level: 1, kin: 0 });
  await expect(game.testId("hud-silver")).toHaveText("7");
  await expect(game.testId("inspect-title")).toHaveText("Spear Camp");
  await game.expectInspectMatches(a!);

  const field = await game.card("field");
  await game.press(field);
  await expect(game.testId(field)).toHaveAttribute("aria-pressed", "true");
  await game.tapHex(b!);
  await expect(game.testId("hud-silver")).toHaveText("4");
  expect((await game.call("state")).structures.map((s) => s.kind)).toEqual(["spear-camp", "field"]);
  expect((await game.call("stats")).structureTokens).toBe(2);
  await expect(game.testId("hud-message")).toHaveText("");
  await expect(game.testId(field)).toHaveText("Sold");
});

test("refusals show their reason and change nothing", async ({ game }) => {
  await game.open({ seed: 1234, offering: ["field"] });
  const st = await game.call("state");
  const outside = st.board.tiles.find((t) => !t.colonized && !t.feature && Math.abs(t.q) + Math.abs(t.r) === 2)!;
  await game.dragCardToHex("field", outside.id);
  await expect(game.testId("hud-message")).toHaveText(/colonized hexes/);
  await game.dragCardToHex("field", st.board.hearth);
  await expect(game.testId("hud-message")).toHaveText(/already stands there/);
  const after = await game.call("state");
  expect(after.silver).toBe(10);
  expect(after.structures).toEqual([]);
  expect((await game.call("log")).commands).toEqual([]);
});

test("drag a structure to move it, then onto the sell zone to sell it", async ({ game }) => {
  await game.open({ seed: 1234, offering: ["quarry"] });
  const [a, b] = await ring(game);
  await game.dragCardToHex("quarry", a!);
  await expect(game.testId("hud-silver")).toHaveText("7");
  await game.dragHex(a!, b!);
  await expect.poll(async () => (await game.call("state")).structures[0]?.tile).toBe(b);
  const camera = await game.call("camera");
  await game.dragHex(b!, await game.centerOf("sell-zone"));
  await expect.poll(async () => (await game.call("state")).structures).toHaveLength(0);
  await expect(game.testId("hud-silver")).toHaveText("8");
  expect(await game.call("camera"), "dragging a structure does not pan").toEqual(camera);
});

test("buy Kin, colonize a hex, staff and unstaff a camp, sell it with its Kin", async ({ game }) => {
  await game.open({ seed: 1234, offering: ["sling-camp"] });
  const st = await game.call("state");
  const [a] = await ring(game);
  await game.press("buy-kin");
  await expect.poll(() => game.hud()).toMatchObject({ silver: 7, kin: 3 });
  await expect(game.testId("kin-price")).toHaveText("5");

  const frontier = st.board.tiles.find((t) => !t.colonized && !t.feature && Math.max(Math.abs(t.q), Math.abs(t.r), Math.abs(t.q + t.r)) === 2)!;
  await game.call("setCamera", { zoom: 1 });
  await game.call("fit");
  await game.tapHex(frontier.id);
  await expect(game.testId("action-colonize")).toBeVisible();
  await game.press("action-colonize");
  await expect(game.testId("inspect-colonized")).toHaveText("colonized");
  await expect.poll(() => game.hud()).toMatchObject({ kin: 2 });

  await game.dragCardToHex("sling-camp", a!);
  await expect(game.testId("inspect-kin")).toHaveText("0 / 3");
  // Two quick presses in a row must both count (mobile browsers can swallow the second tap's click).
  await game.press("action-staff");
  await game.press("action-staff");
  await expect(game.testId("inspect-kin")).toHaveText("2 / 3");
  await game.press("action-staff");
  await expect(game.testId("hud-message")).toHaveText(/No free Kin/);
  await game.press("action-unstaff");
  await expect(game.testId("inspect-kin")).toHaveText("1 / 3");
  await expect.poll(() => game.hud()).toMatchObject({ kin: 1, silver: 4 });
  await game.press("action-sell");
  await expect.poll(() => game.hud()).toMatchObject({ kin: 2, silver: 5 });
  await expect(game.testId("inspect-structure")).toHaveText("nothing");
});

test("next round pays the Longhearth and every Field level: a second Field merges into the first and pays double", async ({ game }) => {
  await game.open({ seed: 1234, offering: ["field", "field"] });
  const [a, b] = await ring(game);
  await game.dragCardToHex("field", a!);
  await expect(game.testId(await game.card("field"))).toContainText("Merge → Lv 2");
  await game.dragCardToHex("field", b!);
  await expect(game.testId("hud-silver")).toHaveText("4");
  expect((await game.call("state")).structures).toMatchObject([{ kind: "field", tile: a, level: 2 }]);
  await game.press("next-round");
  await expect.poll(() => game.hud()).toEqual({ round: 2, silver: 16, insight: 8, kin: 2 });
});
