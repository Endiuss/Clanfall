# Harness changelog

The AI-agent harness around the game (see `harness/README.md`). Versioned separately from the game:
semver, tags `harness-vX.Y.Z`. Game changes are in the root `CHANGELOG.md`.

## [Unreleased]

## [1.7.0] - 2026-12-04
- The whole Claude Code setup lives in the repo, and the working directory is `D:\Clanfall` for every session and subagent.
- `.claude/settings.json` (project scope): permissions for routine CI commands, the `chrome-devtools` MCP server enabled, and two hooks.
  SessionStart (`.claude/hooks/session-start.mjs`) states the working directory, branch and versions, says STOP when a session runs outside `D:\Clanfall` (or a lane inside it), and installs `.githooks`.
  PreToolUse (`.claude/hooks/guard.mjs`, rules in `rules.mjs`) refuses paths in `D:\Any-Project-Pipeline` or `D:\Clanfall-lanes`, pushes to `main`, PR merges and raw `git worktree remove`.
- `.claude/agents/`: one subagent per role (core-sim, economy-design, client-rendering, asset-pipeline, pvp-backend, qa-mutation, release-devops, review-liaison), each preloading its skill and stating the working directory. They are the only agents that take delegated work: the guard refuses any other subagent (general-purpose, forks; read-only Explore, Plan, claude-code-guide, web-fetch stay allowed) and multi-agent Workflows, in the main session and in subagents, and logs every delegation to `reports/agents.log` (`node scripts/agent-log.mjs`). `ship-feature` delegates each step to its role.
- Lanes move inside the repo folder: `tools/lane.sh` creates them in `.claude/worktrees/` (git-ignored by `.claude/.gitignore`, skipped by Stryker), never in `../Clanfall-lanes`.
- Lane `node_modules` (`scripts/lane-modules.mjs`): installed packages link to the main checkout, but `@clanfall/*` link to the lane's own workspaces. A single junction to the main `node_modules` made lanes test the main checkout's `@clanfall/core` (another branch's code). `tools/lane.sh rm` removes only the links.
- `scripts/check-harness.mjs` and `scripts/test/hooks.test.mjs` (node --test) run in `scripts/local-ci.sh`: the setup is complete and points nowhere outside the repo.
- `scripts/verify-fresh-clone.sh [--claude]`: clones a branch into an empty folder and runs `npm ci`, the self-check, the hooks and local CI there; `--claude` adds a headless Claude Code run that must load every agent and skill, run SessionStart and be refused by the guard.
- `scripts/check-version.mjs` takes as base `main` or the `release/*` branch the work stacks on (whichever shares more history, local or any remote), so it works in a fresh GitHub clone while a release PR is open.
- `scripts/github-pr.mjs` (create, ready, view; no merge) for PRs without the `gh` CLI; `tools/pr-draft.sh` (`PR_BASE`, `PR_ASSIGNEE`), `pr-ready.sh` and `release.sh` use it and push to the `github` remote when there is one.
- `CLAUDE.md`, `AGENTS.md`, `harness/README.md` (new section 3), `harness/TOOLS.md` (what stays outside the repo) and `ship-feature` updated.
- Review fixes: the guard refuses `Write`/`Edit`/`NotebookEdit` outside the checkout (its lanes, the temp dir and `~/.claude` stay allowed) and pushes to `refs/heads/main`; SessionStart installs `.githooks` only in the approved checkout and never replaces an existing `core.hooksPath`; `check-version.mjs` passes ref names to git as arguments, not shell text; `github-pr.mjs` bounds the credential lookup and reports an unparseable remote; a failing harness self-check now fails local CI.
- Review fixes from PR #1 (harness files): `verify-client` documents the real debug API and test ids; the version gate's "- Version:" regex keeps its backslashes; local CI tests and stops only a preview it started; `serve-builds.mjs` answers 400 to malformed URLs instead of crashing; `tools/lane.sh new` takes the smallest free lane number under a lock; `new-fix.sh` and `new-harness.sh` branch from `main` without checking it out and stop on a dirty tree.

## [1.6.0] - 2026-12-03
- Intent + specs -> plan -> code: every game version has `intent.md`, `specs.md` and `plan.md` in `docs/versions/<version>/`. New templates `harness/templates/specs.md` and `plan.md`; `scripts/new-version-docs.mjs` (was `new-intent.mjs`) creates all three from `tools/new-feature.sh` and `tools/new-fix.sh`.
- Intent questions move to a **Questions** section: asked to the producer in chat, answers recorded in the intent with their date.
- `scripts/check-version.mjs` requires the three dated files, and refuses code changes unless intent and specs are `agreed`, the plan is `ready` and no question is `OPEN`; the wiki-impact check now applies once code changes (docs-only commits such as writing the intent pass). `tools/pr-ready.sh` checks the same.
- AGENTS.md rule 3, `harness/README.md` and `ship-feature` steps 2b/2b' updated.

## [1.5.0] - 2026-12-03
- Parallel lanes: `tools/lane.sh new|list|dev|rm` creates a git worktree per independent piece of work in `../Clanfall-lanes/`, shares `node_modules`, and gives lane N its own ports (dev 5200+10N, preview 5202+10N) in the worktree's git dir (`lane.env`), so no repo file changes. `scripts/local-ci.sh --e2e` runs Playwright against the lane's own preview port and stops it afterwards; `tools/test-build.sh` uses the lane's dev port and publishes builds to the main checkout's `reports/builds`, so :4300 lists every lane. Removal unlinks the shared `node_modules` before removing the worktree. Documented in AGENTS.md rule 10, `harness/README.md` and `ship-feature` step 2c.

## [1.4.0] - 2026-12-03
- E2E is mandatory before a test link: `tools/test-build.sh` runs the full Playwright suite (desktop, mobile, perf) against the served build URL, whose smoke test checks the served version equals `VERSION`; when a Clanfall dev server is up on 5173 it runs the smoke test against it too and fails if it serves another version. The build records its commit in `BUILD_COMMIT`. AGENTS.md rule 9, `harness/README.md` and `ship-feature` step 8b updated.

## [1.3.0] - 2026-12-03
- Test link for every version: `tools/test-build.sh` builds the current game version into `reports/builds/v<version>/` and serves it at `http://localhost:4300/v<version>/` through `scripts/serve-builds.mjs` (dependency-free static server, started in the background if needed; index of all builds at `/`). Part of the definition of done (AGENTS.md rule 9, `harness/README.md`, `ship-feature` step 8b); intent templates carry the test build link.

## [1.2.0] - 2026-12-03
- Wiki impact rule: every game version that affects the game updates `docs/wiki/`. Intent templates get a `## Wiki impact` section; `scripts/check-version.mjs` fails a game branch that has no such section, or changes no `docs/wiki/` file without `- Wiki impact: none, because <reason>` in its intent. Documented in AGENTS.md rule 8, `harness/README.md` and the `ship-feature` skill.

## [1.1.0] - 2026-12-03
- No game version without an intent: every game version (feature or fix) has a dated `docs/versions/<version>/intent.md` with the full ticket, a Status line and an open-questions table for the producer.
- Templates `harness/templates/intent-feature.md` and `intent-fix.md`; `scripts/new-intent.mjs` fills them; `tools/new-feature.sh` and `tools/new-fix.sh` create the intent in the start commit (an existing draft is kept).
- `scripts/check-version.mjs` fails a game branch whose version has no intent with Version, Date and Status lines; `tools/pr-ready.sh` refuses unless the intent is `agreed` with no `OPEN` question.
- AGENTS.md rule 3, `harness/README.md` (Intents) and the `ship-feature` skill (step 2b: ask the producer about gaps before coding).

## [1.0.0] - 2026-12-03
- Split the harness from the game. `harness/paths.txt` lists harness paths; `scripts/check-version.mjs` refuses branches that mix game and harness changes, keeps the game `VERSION` untouched on `harness/*` branches and requires a `harness/VERSION` bump and changelog section there.
- `harness/VERSION`, this changelog, `harness/README.md` (agent team, branch/PR flow, testing strategy, local CI, moved out of `docs/PLAN.md`) and `harness/TOOLS.md` (agent tools and what the producer must provide).
- `scripts/bump-version.mjs --harness`; `tools/new-harness.sh`; `tools/release.sh --harness` tags `harness-vX.Y.Z`; `tools/pr-draft.sh` and `tools/pr-ready.sh` pick the right version file and changelog by branch.
- Fix workflow for the game: `tools/new-fix.sh` starts each bug fix as its own game patch version and writes the fix template (Symptom, Cause, Change, Test, Risk); `tools/pr-ready.sh` refuses while a TODO remains and now runs the e2e suite, matching `ci:full`.
- Baseline carried in from before the split (shipped inside game 0.0.0 and 0.1.0): `AGENTS.md`, `CLAUDE.md`, role skills, git hooks, `scripts/local-ci.sh` with `--e2e`, bundle budget, Stryker config, CodeRabbit config, GitHub workflow, PR/release scripts, Chrome DevTools MCP in `.mcp.json`, and the `verify-client` skill.
