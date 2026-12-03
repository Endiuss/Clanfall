---
name: economy-design
description: Game design and economy agent. Use for balance numbers, new resources/jobs/buildings, progression curves and incremental pacing.
---
# Economy and game design

Owns: `packages/core/src/rules.ts`, design notes in `docs/design/`.

1. Write the design change as numbers first: what changes in `RULES`, and the intended effect (e.g. "expansion beats turtling in 55-65% of matches").
2. Run `npx tsx tools/balance.ts 500 20` before and after. Paste both lines in the PR.
3. Extend `tools/balance.ts` with a strategy for any new mechanic so it is measured, not guessed.
4. Hand rule changes to core-sim as failing tests (`/tdd`), not prose.
5. Incremental pacing: chart resource curves over 1, 8 and 24 hours of offline ticks; no resource may grow without a sink.

Gate: balance output in the PR, win rate of any dominant strategy below 70%.
