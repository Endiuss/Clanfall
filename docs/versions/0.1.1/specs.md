# Specs: v0.1.1 Never show a stale game version

- Version: 0.1.1
- Date: 2026-12-04
- Status: shipped
- Intent: intent.md

Fix written the same day the producer reported it.

## 3. Client
`apps/client/vite.config.ts` imports `package.json` (JSON import attribute) instead of reading it with `readFileSync`, so it is a config dependency and a version bump restarts the dev server. `__APP_VERSION__` define unchanged.

## 7. Test plan
`e2e/smoke.spec.ts` reads the repo `VERSION` and asserts `window.__game.version` equals it.
