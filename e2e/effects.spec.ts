// 0.9.0 effects through real input: the drag preview's numbers are the numbers the battle deploys with (acceptance 3),
// inspect lists what a structure gives and gets, and shop cards carry their tags as chips.
import { STRUCTURES, type StructureKind } from "@clanfall/core";
import { expect, test, type Game } from "./support/fixtures.ts";
import type { DragPreviewLine, FightUnit } from "../apps/client/src/debug-api.ts";

/** Two colonized, neighbouring build hexes and one colonized hex next to neither. */
async function spots(game: Game): Promise<{ a: number; b: number; far: number }> {
  const board = (await game.call("state")).board;
  const open = board.tiles.filter((t) => t.colonized && !t.feature && t.id !== board.hearth).sort((x, y) => x.r - y.r || x.q - y.q);
  const near = (x: { q: number; r: number }, y: { q: number; r: number }) => Math.max(Math.abs(x.q - y.q), Math.abs(x.r - y.r), Math.abs(x.q + x.r - y.q - y.r)) === 1;
  for (const a of open) for (const b of open) {
    if (!near(a, b)) continue;
    const far = open.find((c) => c !== a && c !== b && !near(c, a) && !near(c, b));
    if (far) return { a: a.id, b: b.id, far: far.id };
  }
  throw new Error("no spots");
}

/** Every preview line must match what side a deploys with: each unit's stat minus its base is the line's bonus. */
function expectBattleMatches(lines: DragPreviewLine[], units: FightUnit[]): void {
  for (const l of lines) {
    for (const u of units.filter((x) => x.source === l.uid)) {
      if (u.kind === "tower") {
        expect(u.damage - u.base.damage, `tower ${l.uid} damage`).toBe(l.bonus.damage);
        continue;
      }
      expect({ hp: u.hp - u.base.hp, damage: u.damage - u.base.damage, armor: u.armor - u.base.armor, crit: u.crit, regen: u.regen }, `unit of ${l.uid}`)
        .toEqual({ hp: l.bonus.hp, damage: l.bonus.damage, armor: l.bonus.armor, crit: l.bonus.crit, regen: l.bonus.regen });
      if (u.base.heal > 0) expect(u.heal - u.base.heal).toBe(l.bonus.mending);
    }
  }
}

async function holdCard(game: Game, kind: StructureKind, hex: number) {
  return game.dragAndHold(await game.centerOf(await game.card(kind)), await game.call("hexCenter", hex));
}

test("dragging a Field next to a staffed Spear Camp previews +20 Health, and the battle deploys with exactly that", async ({ game }, testInfo) => {
  await game.open({ seed: 1, offering: ["spear-camp", "field"] });
  const { a, b } = await spots(game);
  await game.dragCardToHex("spear-camp", a);
  const spear = (await game.call("state")).structures[0]!;
  await expect.poll(() => game.call("selected")).toBe(a); // buying selects the new structure
  await game.press("action-staff");
  await expect.poll(async () => (await game.call("state")).structures[0]!.kin).toBe(1);

  const release = await holdCard(game, "field", b);
  await expect.poll(async () => (await game.call("preview"))?.tile).toBe(b);
  const preview = (await game.call("preview"))!;
  await testInfo.attach("preview.png", { body: await game.page.screenshot({ path: testInfo.outputPath("preview.png") }), contentType: "image/png" });
  expect(preview.lines.find((l) => l.placed)).toMatchObject({ tile: b, silver: 1, text: "+1 Silver" });
  expect(preview.lines.find((l) => l.uid === spear.uid)).toMatchObject({ tile: a, placed: false, text: "+20 HP" });
  await release();
  await expect.poll(async () => (await game.call("state")).structures.length).toBe(2);
  expect(await game.call("preview")).toBeNull();

  const field = (await game.call("state")).structures.find((s) => s.kind === "field")!;
  const after = preview.lines.map((l) => (l.placed ? { ...l, uid: field.uid } : l));
  const units = await game.call("fightUnits");
  // The staffed Spear Camp must deploy, or the comparison below would check nothing for it.
  expect(units.filter((u) => u.source === spear.uid), "Spear Camp units in battle").toHaveLength(1);
  expectBattleMatches(after, units);

  await expect.poll(() => game.call("selected")).toBe(b); // the drop selects the new Field
  await game.expectInspectMatches(b);
  await expect(game.testId("inspect-gives")).toContainText("+20 Health to Spear Camp");
  await game.tapHex(a);
  await game.expectInspectMatches(a);
  await expect(game.testId("inspect-gets")).toContainText("+20 Health from Field");
});

test("moving the Field away previews what the Spear Camp loses, and the battle agrees", async ({ game }) => {
  await game.open({ seed: 1, offering: ["spear-camp", "field"] });
  const { a, b, far } = await spots(game);
  await game.dragCardToHex("spear-camp", a);
  await game.dragCardToHex("field", b);
  const st = await game.call("state");
  const spear = st.structures.find((s) => s.kind === "spear-camp")!;
  await game.call("command", { type: "staff", uid: spear.uid });

  const release = await game.dragAndHold(await game.call("hexCenter", b), await game.call("hexCenter", far));
  await expect.poll(async () => (await game.call("preview"))?.tile).toBe(far);
  const preview = (await game.call("preview"))!;
  expect(preview.lines.find((l) => l.uid === spear.uid)).toMatchObject({ text: "-20 HP" });
  await release();
  await expect.poll(async () => (await game.call("state")).structures.find((s) => s.kind === "field")!.tile).toBe(far);
  const units = await game.call("fightUnits");
  const spearUnit = units.find((u) => u.source === spear.uid)!;
  expect(spearUnit.hp).toBe(spearUnit.base.hp);
});

test("no preview over a hex nothing can stand on", async ({ game }) => {
  await game.open({ seed: 1, offering: ["field"] });
  const board = (await game.call("state")).board;
  const release = await holdCard(game, "field", board.hearth);
  await game.page.waitForTimeout(100);
  expect(await game.call("preview")).toBeNull();
  await release();
});

test("shop cards show their tags as chips", async ({ game }) => {
  await game.open({ seed: 1234 });
  const offers = (await game.call("state")).shop.offers;
  for (const [slot, kind] of offers.entries()) {
    if (!kind) continue;
    const chips = game.testId(`shop-${slot}`).locator(".chip");
    const tags = await chips.evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset["tag"]));
    expect(tags).toEqual([...STRUCTURES[kind].tags]);
  }
});
