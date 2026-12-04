// Real input on the canvas: mouse on the desktop project, touch on the mobile project.
import { expect, test } from "./support/fixtures.ts";

test("tapping the Longhearth opens the inspect panel; tapping it again closes it", async ({ game }) => {
  await game.open({ seed: 1234 });
  const { hearth } = (await game.call("state")).board;
  await game.tapHex(hearth);
  await expect(game.testId("inspect-title")).toHaveText("Longhearth");
  await expect(game.testId("inspect-colonized")).toHaveText("colonized");
  await game.expectInspectMatches(hearth);
  await game.tapHex(hearth);
  await expect(game.testId("inspect-panel")).toBeHidden();
  expect(await game.call("selected")).toBeNull();
});

test("inspect shows tile type, feature and colonized state for any hex", async ({ game }) => {
  await game.open({ seed: 1234 });
  const b = (await game.call("state")).board;
  const outer = b.tiles.find((t) => !t.colonized && !t.feature && Math.abs(t.q) + Math.abs(t.r) <= 3)!;
  await game.tapHex(outer.id);
  await expect(game.testId("inspect-colonized")).toHaveText("uncolonized");
  await expect(game.testId("inspect-structure")).toHaveText("nothing");
  await game.expectInspectMatches(outer.id);
  const feature = b.tiles.find((t) => t.feature);
  if (feature) {
    await game.call("setCamera", { zoom: 0.6 });
    await game.tapHex(feature.id);
    await expect(game.testId("inspect-feature")).not.toHaveText("none");
    await game.expectInspectMatches(feature.id);
  }
  await game.press("inspect-close");
  await expect(game.testId("inspect-panel")).toBeHidden();
});

test("dragging pans the board and does not select a hex", async ({ game }) => {
  await game.open();
  const before = await game.call("camera");
  const box = (await game.testId("board").boundingBox())!;
  const from = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  await game.drag(from, { x: from.x - 80, y: from.y + 60 });
  await expect.poll(async () => (await game.call("camera")).x).toBeLessThan(before.x - 40);
  expect((await game.call("camera")).y).toBeGreaterThan(before.y + 20);
  expect(await game.call("selected")).toBeNull();
});

test("zoom: wheel on desktop, pinch on touch, clamped", async ({ game, page }) => {
  await game.open();
  const z0 = (await game.call("camera")).zoom;
  const box = (await game.testId("board").boundingBox())!;
  // The visible board is the part left of the shop column (0.8.1); fingers pinch there, not over the shop.
  const shopLeft = (await game.testId("tray").boundingBox())!.x;
  const centre = { x: box.x + (shopLeft - box.x) / 2, y: box.y + box.height / 2 };
  if (game.touch) {
    await game.pinch(centre, 80, 200);
    await expect.poll(async () => (await game.call("camera")).zoom).toBeGreaterThan(z0 * 1.5);
    await game.pinch(centre, 240, 60);
    await expect.poll(async () => (await game.call("camera")).zoom).toBeLessThan(z0);
  } else {
    await page.mouse.move(centre.x, centre.y);
    await page.mouse.wheel(0, -400);
    await expect.poll(async () => (await game.call("camera")).zoom).toBeGreaterThan(z0 * 1.3);
    for (let i = 0; i < 10; i++) await page.mouse.wheel(0, 2000);
    await expect.poll(async () => (await game.call("camera")).zoom).toBe(0.4);
  }
  await game.call("setCamera", { zoom: 99 });
  expect((await game.call("camera")).zoom).toBe(3);
});

test("after zooming and panning, taps still land on the right hex", async ({ game }) => {
  await game.open();
  const b = (await game.call("state")).board;
  await game.call("setCamera", { zoom: 2.2 });
  await game.tapHex(b.hearth);
  await game.expectInspectMatches(b.hearth);
  const ring = b.tiles.find((t) => t.colonized && t.id !== b.hearth)!;
  await game.tapHex(ring.id);
  await game.expectInspectMatches(ring.id);
});

test("the board refits when the viewport rotates and taps still land", async ({ game, page }) => {
  await game.open();
  const vp = page.viewportSize()!;
  const { hearth } = (await game.call("state")).board;
  const before = await game.call("hexCenter", hearth);
  await page.setViewportSize({ width: vp.height, height: vp.width });
  await expect.poll(() => game.call("hexCenter", hearth)).not.toEqual(before);
  await game.tapHex(hearth);
  await game.expectInspectMatches(hearth);
});
