# Specs: v0.8.1 Vertical shop

- Version: 0.8.1
- Date: 2026-12-04
- Status: agreed
- Intent: intent.md

## 1. Data model

None.

## 2. Rules and algorithms

None. `CameraControl.fit(box, top, maxZoom, bottom, right)` gains `right`: the board is fitted and centred in the
screen minus that width.

## 3. Client

- CSS variables `--shop-w` (188 px; 104 px at 600 px wide or less) and `--shop-top` (64 px; 96 px on phones).
- `#tray`: fixed column `right: 0`, `top: var(--shop-top)`, `bottom: 0`, `overflow: hidden`, flex column; controls row
  (column on phones), then four cards `flex: 1 1 0` with a 150 px cap; `touch-action: none` (no strip to scroll).
- Card meta split into `.price` and `.tags`; phones hide `.tags` and `.text`.
- Inspect panel sits left of the shop (desktop right edge at the shop, bottom 12 px; phones from the left edge to the
  shop). Sell zone bottom-left on desktop, top-left under the HUD on phones.
- `fit()` reserves `--shop-w` on the right instead of a 104 px bottom strip.
- A card drag is cancelled only when released over the shop's rectangle (was: anywhere below the strip's top edge).

## 4. Server, tools and data

None.

## 5. Catalog and wiki

`board.md` controls and `shop.md` say where the shop is.

## 6. Assets

None.

## 7. Test plan

- e2e `layout.spec.ts` (desktop + mobile): shop flush right, taller than half the screen, no scroll overflow inside it or
  on the page, Reroll, Lock and the 4 cards inside the screen and at least 30 px tall, every colonized hex left of it.
- All build, shop, run, playthrough, viewer and battle specs pass; visual baselines updated.

## 8. Files touched, by lane

One lane: `apps/client/index.html`, `apps/client/src/main.ts`, `apps/client/src/camera.ts`, `e2e`, `tools/wiki-content.ts`, `docs/wiki`.

## 9. Risks

- Very short landscape phones: the four cards get short; their 30 px floor is checked only on the tested sizes.
