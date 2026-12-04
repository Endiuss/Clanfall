# Specs: v0.1.0 Testable client

- Version: 0.1.0
- Date: 2026-12-04
- Status: shipped
- Intent: intent.md

Built before the intent rule existed; harness parts are harness 1.0.0.

## 3. Client
`window.__game` debug API (dev server or `?debug=1`): read state, queue orders, end turn, stats. `?seed=` URL parameter. `data-testid` on every HUD field and control. Job +/- panel. Refusal reasons shown in the HUD. Version label from `package.json`. Board tiles created once and redrawn (fixes a ~150 KB/turn heap leak).

## 7. Test plan
Playwright projects desktop (1280x720, mouse) and mobile (Pixel 7, touch): smoke, input, debug API, visual baselines, perf (FPS, heap, throttled CPU and network via CDP), 12-turn playthrough on seeds 1234 and 20261203 whose order log replays to the same hash in `tools/replay.ts`.
