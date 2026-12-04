// 0.8.1: the shop is a column on the right that shows all four cards and both buttons whole, with no scroll bar,
// and the board fits beside it (desktop and phone).
import { expect, test } from "./support/fixtures.ts";

test("the shop column fits the screen: no scroll bar, every card and button fully visible, right of the board", async ({ game, page }) => {
  await game.open({ seed: 1234 });
  const vp = page.viewportSize()!;
  const tray = await game.testId("tray").boundingBox();
  expect(tray).not.toBeNull();
  expect(Math.round(tray!.x + tray!.width)).toBe(vp.width);
  expect(tray!.height).toBeGreaterThan(vp.height / 2);
  const overflow = await game.testId("tray").evaluate((el) => ({ v: el.scrollHeight - el.clientHeight, h: el.scrollWidth - el.clientWidth }));
  expect(overflow, "nothing scrolls inside the shop").toEqual({ v: 0, h: 0 });
  for (const id of ["reroll", "lock", "shop-0", "shop-1", "shop-2", "shop-3"]) {
    const b = (await game.testId(id).boundingBox())!;
    expect(b.x, id).toBeGreaterThanOrEqual(tray!.x);
    expect(b.x + b.width, id).toBeLessThanOrEqual(vp.width + 0.5);
    expect(b.y, id).toBeGreaterThanOrEqual(tray!.y);
    expect(b.y + b.height, id).toBeLessThanOrEqual(vp.height + 0.5);
    expect(b.height, id).toBeGreaterThanOrEqual(30);
  }
  // Every colonized hex is visible left of the shop, so the player can reach it.
  const st = await game.call("state");
  for (const t of st.board.tiles.filter((x) => x.colonized)) {
    const c = await game.call("hexCenter", t.id);
    expect(c.x, `hex ${t.id}`).toBeLessThan(tray!.x);
    expect(c.x, `hex ${t.id}`).toBeGreaterThan(0);
  }
  // The page itself never scrolls either.
  expect(await page.evaluate(() => [document.documentElement.scrollWidth <= innerWidth, document.documentElement.scrollHeight <= innerHeight])).toEqual([true, true]);
});
