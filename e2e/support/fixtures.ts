// Shared e2e fixtures. Every spec imports `test` and `expect` from here, never from @playwright/test directly.
//   game          drives the real page: open a seeded run, tap hexes (touch on mobile, mouse on desktop),
//                 read the HUD, call the window.__game debug API.
//   consoleGuard  (automatic) fails any test that logs a console error, throws a page error or loses a request.
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test as base, expect, type Page } from "@playwright/test";
import type { StructureKind } from "@clanfall/core";
import type { ClanfallDebugApi, RunLog } from "../../apps/client/src/debug-api.ts";

type Api = ClanfallDebugApi;
type Method = { [K in keyof Api]: Api[K] extends (...a: never[]) => unknown ? K : never }[keyof Api];

export class Game {
  constructor(readonly page: Page, readonly touch: boolean) {}

  /** Open a seeded run with the debug API on and wait for the first frame. With `offering`, the seed is the first one
   *  at or after `seed` whose opening shop offers those structures (the shop is random; tests never rig it). Returns the seed. */
  async open({ seed = 1234, offering }: { seed?: number; offering?: StructureKind[] } = {}): Promise<number> {
    await this.page.goto(`./?debug=1&seed=${seed}`);
    await this.page.waitForFunction(() => window.__game?.ready === true);
    if (!offering) return seed;
    const found = await this.call("seedOffering", offering, seed);
    if (found === seed) return seed;
    await this.page.goto(`./?debug=1&seed=${found}`);
    await this.page.waitForFunction(() => window.__game?.ready === true);
    return found;
  }

  /** The test id of the first shop card offering a structure. */
  async card(kind: StructureKind): Promise<string> {
    const slot = (await this.call("state")).shop.offers.indexOf(kind);
    if (slot < 0) throw new Error(`the shop does not offer ${kind}`);
    return `shop-${slot}`;
  }

  /** Call a `window.__game` method in the page. Arguments and result travel as JSON. */
  call<M extends Method>(method: M, ...args: Parameters<Api[M]>): Promise<Awaited<ReturnType<Api[M]>>> {
    return this.page.evaluate(
      ({ method, args }) => (window.__game![method] as (...a: unknown[]) => unknown)(...args),
      { method, args: args as unknown[] },
    ) as Promise<Awaited<ReturnType<Api[M]>>>;
  }

  /** Tap a board hex the way this device would: a touch tap on mobile, a mouse click on desktop. */
  async tapHex(id: number): Promise<void> {
    const { x, y } = await this.call("hexCenter", id);
    if (this.touch) await this.page.touchscreen.tap(x, y);
    else await this.page.mouse.click(x, y);
  }

  /** Drag on the canvas from one point to another: mouse drag, or one-finger touch drag over CDP. */
  async drag(from: { x: number; y: number }, to: { x: number; y: number }, steps = 8): Promise<void> {
    if (!this.touch) {
      await this.page.mouse.move(from.x, from.y);
      await this.page.mouse.down();
      await this.page.mouse.move(to.x, to.y, { steps });
      await this.page.mouse.up();
      return;
    }
    await this.touches([[from]], ...Array.from({ length: steps }, (_, i) => [[lerp(from, to, (i + 1) / steps)]]));
  }

  /** Drag to a point and keep holding there (mouse button or finger down). Returns the release. */
  async dragAndHold(from: { x: number; y: number }, to: { x: number; y: number }, steps = 12): Promise<() => Promise<void>> {
    if (!this.touch) {
      await this.page.mouse.move(from.x, from.y);
      await this.page.mouse.down();
      await this.page.mouse.move(to.x, to.y, { steps });
      return () => this.page.mouse.up();
    }
    const s = await this.page.context().newCDPSession(this.page);
    await s.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ ...from, id: 0 }] });
    for (let i = 1; i <= steps; i++) await s.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ ...lerp(from, to, i / steps), id: 0 }] });
    return async () => {
      await s.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await s.detach();
    };
  }

  /** Two-finger pinch around a centre, from one finger spread to another (CSS px). */
  async pinch(centre: { x: number; y: number }, fromSpread: number, toSpread: number, steps = 8): Promise<void> {
    const at = (s: number) => [{ x: centre.x - s / 2, y: centre.y }, { x: centre.x + s / 2, y: centre.y }];
    await this.touches([at(fromSpread)], ...Array.from({ length: steps }, (_, i) => [at(fromSpread + ((toSpread - fromSpread) * (i + 1)) / steps)]));
  }

  /** Raw touch sequence over CDP: first frame starts, the rest move, then all fingers lift. */
  private async touches(...frames: { x: number; y: number }[][][]): Promise<void> {
    const s = await this.page.context().newCDPSession(this.page);
    const points = (ps: { x: number; y: number }[]) => ps.map((p, id) => ({ x: p.x, y: p.y, id }));
    const flat = frames.map((f) => f[0]!);
    await s.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: points(flat[0]!) });
    for (const f of flat.slice(1)) await s.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: points(f) });
    await s.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await s.detach();
  }

  /** Centre of a DOM element in page CSS px. */
  async centerOf(testId: string): Promise<{ x: number; y: number }> {
    await this.testId(testId).scrollIntoViewIfNeeded();
    const b = await this.testId(testId).boundingBox();
    if (!b) throw new Error(`${testId} is not visible`);
    return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  }

  /** Drag a shop card onto a hex: mouse on desktop, one finger on touch. Scrolls the tray to the card first, as a player would. */
  async dragCardToHex(kind: StructureKind, hex: number): Promise<void> {
    await this.drag(await this.centerOf(await this.card(kind)), await this.call("hexCenter", hex), 12);
  }

  /** End the round as a player does (0.8.0): Fight, skip the battle, Back to the settlement, which applies the result. */
  async endRound(): Promise<void> {
    await this.press("fight");
    await expect.poll(async () => (await this.call("battleView")).phase).toBe("preview");
    await this.press("battle-skip");
    await expect(this.testId("battle-back")).toBeVisible();
    await this.press("battle-back");
    await expect.poll(async () => (await this.call("battleView")).phase).toBe("idle");
  }

  /** Drag whatever stands on one hex to another hex, or to a page point (the sell zone). */
  async dragHex(from: number, to: number | { x: number; y: number }): Promise<void> {
    const start = await this.call("hexCenter", from);
    await this.drag(start, typeof to === "number" ? await this.call("hexCenter", to) : to, 12);
  }

  async hud(): Promise<{ round: number; silver: number; insight: number; kin: number }> {
    const n = async (id: string) => Number(await this.testId(id).textContent());
    return { round: await n("hud-round"), silver: await n("hud-silver"), insight: await n("hud-insight"), kin: await n("hud-kin") };
  }

  testId(id: string) {
    return this.page.getByTestId(id);
  }

  /** Press a DOM control as this device would. */
  async press(testId: string): Promise<void> {
    const el = this.testId(testId);
    if (this.touch) await el.tap();
    else await el.click();
  }

  /** The inspect panel must show exactly what the debug API reports for the selected hex. */
  async expectInspectMatches(id: number): Promise<void> {
    const info = await this.call("inspect");
    expect(info?.id).toBe(id);
    await expect(this.testId("inspect-panel")).toBeVisible();
    for (const f of ["title", "type", "feature", "colonized", "structure", "kin", "coords", "text"] as const) {
      await expect(this.testId(`inspect-${f}`)).toHaveText(info![f]);
    }
    for (const list of ["gives", "gets"] as const) {
      await expect(this.testId(`inspect-${list}`).locator("li")).toHaveText(info![list]);
    }
  }
}

const lerp = (a: { x: number; y: number }, b: { x: number; y: number }, t: number) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

/** Replay a run log with the real `tools/replay.ts` in Node and return its state hash. */
export function replayInNode(log: RunLog, file: string): string {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(log, null, 1));
  const out = execFileSync(process.execPath, ["--import", "tsx", join("tools", "replay.ts"), file], { encoding: "utf8" });
  const hash = /state sha256 ([0-9a-f]{64})/.exec(out)?.[1];
  if (!hash) throw new Error(`tools/replay.ts printed no hash:\n${out}`);
  return hash;
}

export interface Problem {
  kind: "console" | "pageerror" | "requestfailed";
  text: string;
}

export const test = base.extend<{ game: Game; consoleGuard: Problem[]; allowedProblems: RegExp[] }>({
  allowedProblems: [[], { option: true }],
  consoleGuard: [async ({ page, allowedProblems }, use, testInfo) => {
    const problems: Problem[] = [];
    page.on("console", (m) => { if (m.type() === "error") problems.push({ kind: "console", text: m.text() }); });
    page.on("pageerror", (e) => problems.push({ kind: "pageerror", text: `${e.name}: ${e.message}` }));
    page.on("requestfailed", (r) => problems.push({ kind: "requestfailed", text: `${r.method()} ${r.url()} ${r.failure()?.errorText ?? ""}` }));
    await use(problems);
    const unexpected = problems.filter((p) => !allowedProblems.some((re) => re.test(p.text)));
    if (problems.length) await testInfo.attach("console-problems.json", { body: JSON.stringify(problems, null, 2), contentType: "application/json" });
    expect(unexpected, "console errors, page errors or failed requests").toEqual([]);
  }, { auto: true }],
  game: async ({ page }, use, testInfo) => {
    await use(new Game(page, testInfo.project.use.hasTouch === true));
  },
});

export { expect };
