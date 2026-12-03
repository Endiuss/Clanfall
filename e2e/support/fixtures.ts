// Shared e2e fixtures. Every spec imports `test` and `expect` from here, never from @playwright/test directly.
//   game          drives the real page: open a seeded match, tap tiles (touch on mobile, mouse on desktop),
//                 read the HUD, call the window.__game debug API.
//   consoleGuard  (automatic) fails any test that logs a console error, throws a page error or loses a request.
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test as base, expect, type Page } from "@playwright/test";
import type { ClanfallDebugApi, OrderLog } from "../../apps/client/src/debug-api.ts";

type Api = ClanfallDebugApi;
type Method = { [K in keyof Api]: Api[K] extends (...a: never[]) => unknown ? K : never }[keyof Api];

export const HUD_FIELDS = ["turn", "food", "wood", "gold", "renown", "claim-cost", "queued"] as const;
export type HudField = (typeof HUD_FIELDS)[number];

export class Game {
  constructor(readonly page: Page, readonly touch: boolean) {}

  /** Open a seeded match with the debug API on and wait for the first frame. */
  async open({ seed = 1234 }: { seed?: number } = {}): Promise<void> {
    await this.page.goto(`./?debug=1&seed=${seed}`);
    await this.page.waitForFunction(() => window.__game?.ready === true);
  }

  /** Call a `window.__game` method in the page. Arguments and result travel as JSON. */
  call<M extends Method>(method: M, ...args: Parameters<Api[M]>): Promise<Awaited<ReturnType<Api[M]>>> {
    return this.page.evaluate(
      ({ method, args }) => (window.__game![method] as (...a: unknown[]) => unknown)(...args),
      { method, args: args as unknown[] },
    ) as Promise<Awaited<ReturnType<Api[M]>>>;
  }

  /** Tap a board tile the way this device would: a touch tap on mobile, a mouse click on desktop. */
  async tapTile(tile: number): Promise<void> {
    const { x, y } = await this.call("tileCenter", tile);
    if (this.touch) await this.page.touchscreen.tap(x, y);
    else await this.page.mouse.click(x, y);
  }

  testId(id: string) {
    return this.page.getByTestId(id);
  }

  /** Press a DOM control (end turn, job +/-) as this device would. */
  async press(testId: string): Promise<void> {
    const el = this.testId(testId);
    if (this.touch) await el.tap();
    else await el.click();
  }

  async hud(): Promise<Record<HudField, number>> {
    const out = {} as Record<HudField, number>;
    for (const f of HUD_FIELDS) out[f] = Number(await this.testId(`hud-${f}`).textContent());
    return out;
  }

  /** The HUD must show exactly the previewed state: what the user sees is what the sim holds. */
  async expectHudMatchesState(): Promise<void> {
    const [s, queued, me] = await Promise.all([this.call("preview"), this.call("queued"), this.call("me")]);
    const clan = s.clans.find((c) => c.id === me)!;
    const owned = s.tiles.filter((t) => t.owner === me).length;
    await expect.poll(() => this.hud()).toEqual({
      turn: s.turn, food: clan.resources.food, wood: clan.resources.wood, gold: clan.resources.gold,
      renown: clan.resources.renown, "claim-cost": owned * 10, queued: queued.length,
    });
  }
}

/** Replay an order log with the real `tools/replay.ts` in Node and return its state hash. */
export function replayInNode(log: OrderLog, file: string): string {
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
