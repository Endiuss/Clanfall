# Plan: v0.2.0 Game wiki and content catalog

- Version: 0.2.0
- Date: 2026-12-04
- Status: done
- Derived from: intent.md, specs.md

Specs and plan written after the work, when the intent + specs -> plan rule arrived (2026-12-04).

## Steps

1. core-sim: catalog with tests (done).
2. tools: wiki generator, writer and drift test (done).
3. docs: roadmap, gameplay, assets, version docs (done).

## Verification

- `npm run ci:full` green: 42 tests, 40 e2e, mutation 95.4%.
- `npm run wiki:check` green.
- `tools/test-build.sh` green: http://localhost:4300/v0.2.0/ (2026-12-03).
