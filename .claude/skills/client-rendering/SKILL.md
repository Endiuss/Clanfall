---
name: client-rendering
description: Client and rendering agent for apps/client (PixiJS v8). Use for scenes, UI, animation, tweening, input (touch + mouse), resizing/DPR and mobile performance.
---
# Client rendering (PixiJS v8)

Owns: `apps/client/**`.

1. The client previews with `@clanfall/core` and renders server state. It never computes authoritative outcomes.
2. Use `eventMode` + pointer events (cover mouse and touch). Test at 360x640 and 1920x1080, DPR 1 and 3, portrait and landscape.
3. Load art through `Assets` bundles from `assets/packed/` (TexturePacker JSON atlases, Spine via `@esotericsoftware/spine-pixi-v8`).
4. No per-frame allocation in the ticker; `destroy()` what you remove; pool sprites for repeated effects.
5. Profile: `npx playwright test --project=perf --no-deps` (FPS, heap, throttled load, trace) and the `chrome-devtools` MCP for deeper digs; record FPS, draw calls (Spector.js or Pixi devtools) and texture memory in the PR.
6. Keep `scripts/bundle-budget.mjs` green.
7. Drive the real game with the `verify-client` skill and attach screenshots. Every new HUD element or control gets a `data-testid`.

Gate: 60 FPS desktop, >= 30 FPS on throttled mobile profile, bundle under budget.
