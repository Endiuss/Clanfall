---
name: verify-client
description: Drive and test the real Clanfall client in a browser as a user would, on desktop (mouse) and mobile (touch). Use before saying any client change works, to reproduce a bug, to attach evidence to a PR, to update visual baselines, or to measure FPS, memory, network and load time with Chrome DevTools.
---
# Verify the client as a user

Project verification skill for `apps/client` (the role pstack's `/create-verification-skill` produces;
keep it current with `/maintain-verification-skill` each MINOR). Principle: `/prove-it-works`. A client
change is not done until you have seen it work in a real browser, on both projects, with evidence.

## 0. What exists

| Piece | Where | What it is for |
| --- | --- | --- |
| Playwright suite | `e2e/*.spec.ts`, `playwright.config.ts` | Repeatable checks. Projects: `desktop` (1280x720, mouse), `mobile` (Pixel 7, touch), `perf` (CDP) |
| Fixtures | `e2e/support/fixtures.ts` | `game` (open, tapHex, press, drag, dragCardToHex, dragHex, pinch, endRound, hud, expectInspectMatches, call) and an automatic console-error guard |
| CDP helpers | `e2e/support/cdp.ts` | CPU/network throttling, heap/DOM metrics, network totals, FPS, Chrome traces |
| Debug API | `window.__game`, contract in `apps/client/src/debug-api.ts` | Read state, apply commands, start or replay runs, battles, hex coordinates, camera, previews |
| Test ids | `data-testid` on every HUD field and control | HUD `hud-round hud-silver hud-insight hud-kin hud-trophies hud-hearths hud-seed hud-message`, `buy-kin fight new-run`, shop `tray shop-<slot> reroll lock`, `inspect-*` and `action-*`, `sell-zone`, battle `battle-*`, `speed-<1|2|4>`, `results-*`, end `end-*`, `board` (canvas), `version` (full list: `apps/client/index.html`) |
| Chrome DevTools MCP | `.mcp.json` (`chrome-devtools`) | Interactive DevTools for an agent: console, network, traces with insights, CPU/network emulation, heap snapshots, Lighthouse |

The debug API is on in the dev server and in builds opened with `?debug=1`. `?seed=<int>` fixes the run.

## 1. Run the suite

```
npm run e2e                                  # desktop + mobile + perf on a fresh dev server (:5180)
npx playwright test --project=desktop        # one project (perf alone: --project=perf --no-deps)
npx playwright test input.spec.ts -g "tap"   # one file / one test
E2E_TARGET=preview npx playwright test       # against the built bundle (build first); what local CI runs
E2E_BASE_URL=http://localhost:5173 npx playwright test   # against a server you already run
npm run e2e:report                           # HTML report: traces, videos, screenshots of failures
```
PowerShell: `$env:E2E_TARGET="preview"; npx playwright test`. First time on a machine:
`npx playwright install chromium`.

Local CI runs it: `bash scripts/local-ci.sh --e2e`, `npm run ci:full`, and the pre-push hook.
Outputs (not committed) are under `reports/e2e/`: `html/`, `results/`, `perf/*.json`, `traces/*.json`.

## 2. Test a change as a user

1. Write or extend a spec first (`/tdd`): import `test, expect` from `./support/fixtures.ts`.
2. Act only through what a user has: `game.tapHex(id)` (touch tap on mobile, mouse click on desktop, on the
   real canvas), `game.dragCardToHex(kind, id)`, `game.press("<testid>")` for DOM controls. Use `game.call(...)` to **read** state or to set up
   a position you cannot reach quickly by hand, never as a shortcut for the behaviour under test.
3. Assert what the user sees (`expect(game.testId("hud-silver")).toHaveText("7")`) and that it matches the sim
   (`await game.hud()` against `await game.call("state")`, `await game.expectInspectMatches(id)`).
4. Run it on both projects. A test that only passes on one is a bug in the game or in the test.
5. Any new HUD element or control gets a `data-testid` in the same change, and a line in the table above.
6. A new debug API method goes in `debug-api.ts` (contract) and `debug.ts`, with a test in `debug-api.spec.ts`.

Recipe, build a Field from the shop on a seeded run:
```ts
test("build", async ({ game }) => {
  await game.open({ seed: 1, offering: ["field"] });
  const hex = (await game.call("state")).board.tiles.find((t) => t.colonized && !t.feature && t.id !== 0)!.id;
  await game.dragCardToHex("field", hex);
  await expect.poll(async () => (await game.call("state")).structures.length).toBe(1);
  await game.expectInspectMatches(hex);
});
```

## 3. Debug API cheatsheet (`window.__game`)

| Call | Returns / does |
| --- | --- |
| `state()`, `hash()`, `log()` | run state (copy); its sha256, same as `tools/replay.ts` prints; the command log in that format |
| `command(cmd)` | apply one command as the UI would (`{ok}` or `{ok:false,error}`) |
| `newRun(seed)`, `replay(log)` | start a fresh run; start one from `log.seed`, apply its commands and return the final hash |
| `seedOffering(kinds, from?)`, `autoShop()` | first seed whose opening shop offers those kinds; play this round's shop as the bot |
| `battle(seed, a, b)`, `pendingFight()`, `fightUnits()` | headless battle result; the battle Fight opens now; side a's deployed units |
| `battleView()`, `previewBattle(seed, a, b)` | battle screen state; open the battle screen for any two sides |
| `hexCenter(id)`, `select(id)`, `selected()`, `inspect()` | page coordinates of a hex for real taps; selection and the inspect panel |
| `camera()`, `setCamera(c)`, `fit()` | read, set and reset the camera |
| `preview()` | the drag preview on screen now, or null |
| `stats()` | Pixi FPS, frames, board children, renderer |

Determinism check from any test: `expect(await game.call("hash")).toBe(replayInNode(await game.call("log"), file))`.
To reproduce a bug report: save its command log as JSON, `game.call("replay", log)`, then look.

## 4. Visual regression

Baselines: `e2e/__screenshots__/<spec>/<name>-<project>-<platform>.png` (committed). The version label is
masked. After an intended visual change: `npm run e2e:update-snapshots`, open the new PNGs and check them,
then commit them with the change. Never update baselines to make an unexplained diff go away: open the
`-diff.png` in `reports/e2e/results/` first. Baselines are per OS; a Linux run needs its own set.

## 5. Performance and DevTools

Automated (`e2e/perf.spec.ts`, numbers in `reports/e2e/perf/`): desktop FPS >= 55, throttled phone
(4x CPU, slow 4G) FPS >= 30 and, on the built bundle, first playable frame < 15 s; heap growth < 1 MB over
40 turns after warm-up; a Chrome trace of five turns in `reports/e2e/traces/` (open in DevTools
Performance > Load profile, or ui.perfetto.dev). Add a CDP check with the helpers in `e2e/support/cdp.ts`.

Interactive, with the `chrome-devtools` MCP server (approve it once when Claude Code asks; it runs headless
in a throwaway profile). Start the client (`cd apps/client; npx vite --port 5181 --strictPort --bypass-lock`), then:
1. `list_pages` and use that `pageId` on every call. `navigate_page` to `http://localhost:5181/?seed=1234`.
2. `evaluate_script` with `() => window.__game.stats()` or any debug API call; `take_screenshot`, `take_snapshot`.
3. `list_console_messages`, `list_network_requests` for errors and payloads.
4. `emulate` with `cpuThrottlingRate: 4`, `networkConditions: "Slow 4G"`, a mobile viewport; then
   `performance_start_trace` with `reload: true` and `performance_analyze_insight` on what it reports.
5. `take_heapsnapshot` before and after a run of turns to find what a leak retains.

Why not `ChromeDevTools/devtools-frontend`: that repository is the source of the DevTools UI itself (built
with gn/ninja, for people changing DevTools). It has no automation API. Agents get DevTools' capabilities
through the Chrome DevTools Protocol: Playwright's CDP sessions for repeatable tests, and the Chrome DevTools
MCP server (from the same Chrome DevTools team) for interactive work.

## 6. Evidence for the PR

Attach: the tail of `npx playwright test` (or `ci:full`), `reports/e2e/perf/*.json` numbers, screenshots of the
changed screens on desktop and mobile, and the playthrough hash line. Mark nothing as verified that you did
not run; if a project or test was skipped, say which and why.

## Gate

Both functional projects green, perf budgets met, no console errors, visual diffs explained. Related pstack
skills: `/tdd`, `/prove-it-works`, `/blast-radius` (core or API changes), `/interrogate` (new systems),
`/create-verification-skill` and `/maintain-verification-skill` (this skill).
