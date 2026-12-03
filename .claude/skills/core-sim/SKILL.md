---
name: core-sim
description: Simulation engineer agent for packages/core. Use for game rules, turn resolution, RNG, map generation and anything both client and server must agree on.
---
# Core simulation

Owns: `packages/core/**`.

1. Start from a failing behavior test (`/tdd`). Add a fast-check property for every new invariant (non-negative resources, connected territory, replay equality).
2. Pure functions only; return new state. Randomness only through `rng.ts`, threaded through `MatchState.rng`.
3. Integers only in state. If you need fractions, store thousandths.
4. Run `npx stryker run` (incremental). Kill survivors with real behavior tests, or explain an equivalent mutant in the PR.
5. Run `/blast-radius` on the diff: client preview and server replay both depend on you.
6. Prove replay: `npx tsx tools/replay.ts tools/fixtures/sample-match.json` and update the fixture hash note when rules change on purpose.

Gate: mutation score for `packages/core` >= 90, all properties at 100+ runs.
