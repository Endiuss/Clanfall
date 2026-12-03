# Harness changelog

The AI-agent harness around the game (see `harness/README.md`). Versioned separately from the game:
semver, tags `harness-vX.Y.Z`. Game changes are in the root `CHANGELOG.md`.

## [Unreleased]

## [1.1.0] - 2026-12-03
- Every game version has a dated intent (docs/versions/<version>/intent.md).

## [1.0.0] - 2026-12-03
- Split the harness from the game. `harness/paths.txt` lists harness paths; `scripts/check-version.mjs` refuses branches that mix game and harness changes, keeps the game `VERSION` untouched on `harness/*` branches and requires a `harness/VERSION` bump and changelog section there.
- `harness/VERSION`, this changelog, `harness/README.md` (agent team, branch/PR flow, testing strategy, local CI, moved out of `docs/PLAN.md`) and `harness/TOOLS.md` (agent tools and what the producer must provide).
- `scripts/bump-version.mjs --harness`; `tools/new-harness.sh`; `tools/release.sh --harness` tags `harness-vX.Y.Z`; `tools/pr-draft.sh` and `tools/pr-ready.sh` pick the right version file and changelog by branch.
- Fix workflow for the game: `tools/new-fix.sh` starts each bug fix as its own game patch version and writes the fix template (Symptom, Cause, Change, Test, Risk); `tools/pr-ready.sh` refuses while a TODO remains and now runs the e2e suite, matching `ci:full`.
- Baseline carried in from before the split (shipped inside game 0.0.0 and 0.1.0): `AGENTS.md`, `CLAUDE.md`, role skills, git hooks, `scripts/local-ci.sh` with `--e2e`, bundle budget, Stryker config, CodeRabbit config, GitHub workflow, PR/release scripts, Chrome DevTools MCP in `.mcp.json`, and the `verify-client` skill.
