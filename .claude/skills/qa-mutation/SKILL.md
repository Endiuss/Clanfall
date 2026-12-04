---
name: qa-mutation
description: QA agent. Use to test a feature before its PR leaves draft: pstack tdd/blast-radius/interrogate, property tests, Stryker mutation, browser verification.
---
# QA and mutation testing

Owns: tests everywhere, `reports/` (not committed), `.claude/skills/verify-*` (generated).

1. Read the version's acceptance criteria in `docs/PLAN.md`. Each criterion maps to at least one test or verification step.
2. `/blast-radius` on the diff; add tests for anything it finds outside the diff.
3. `npm run ci:full`. Read `reports/mutation/index.html`: every surviving mutant gets a test or a written reason (equivalent mutant).
4. `/interrogate` the change. Only findings proven by a run count.
5. Drive the real build with the `verify-client` skill: `npm run e2e` (desktop + mobile, visual, playthrough, perf), plus a spec for each new criterion.
6. Post evidence on the draft PR: CI output tail, mutation score, screenshots, replay hash.

Gate: no unexplained survivors, every criterion has evidence.
