# Clanfall harness

The **harness** is everything around the game that lets AI agents build it: agent instructions and
skills, git hooks, local CI and version scripts, PR/release flow tools, MCP and review config, and the
docs about all of that. **Game is game, harness is harness**: harness work never consumes a game version
number and never appears in the game `CHANGELOG.md` or the 30-version roadmap in `docs/PLAN.md`.

## 1. What counts as harness

The list is `harness/paths.txt` (read by `scripts/check-version.mjs`). Today:
`.claude/` (settings, hooks, agents, skills), `.githooks/`, `.github/`, `harness/`, `scripts/`, `tools/*.sh`, `.mcp.json`, `.coderabbit.yaml`,
`stryker.config.json`, `AGENTS.md`, `CLAUDE.md`, `Makefile`.

Everything else is **game**: `packages/`, `apps/`, `assets/`, `docs/` (plan, design, assets, wiki),
game tests (`packages/*/test`, `apps/*/test`, `tools/test`, `e2e/`) and their configs (`vitest.config.ts`,
`playwright.config.ts`), game tools (`tools/*.ts`: replay, balance, wiki) and the package manifests.

## 2. Versioning

| | Game | Harness |
| --- | --- | --- |
| Version file | `VERSION` (+ every `package.json`) | `harness/VERSION` |
| Changelog | `CHANGELOG.md` | `harness/CHANGELOG.md` |
| Scheme | `0.MINOR.PATCH`: 30 features to 0.30.0, then 1.0.0; every fix its own patch | semver from 1.0.0: MAJOR = workflow change agents must relearn, MINOR = new skill/tool/gate, PATCH = fix |
| Branch | `feat/v0.x.0-<slug>`, `fix/v0.x.y-<slug>` | `harness/<slug>` |
| Start with | `tools/new-feature.sh`, `tools/new-fix.sh` | `tools/new-harness.sh` |
| Tag | `vX.Y.Z` (deploys) | `harness-vX.Y.Z` (`tools/release.sh --harness`, no deploy) |

`scripts/check-version.mjs` enforces the split on every commit: a branch may change game paths or
harness paths, never both; a harness branch must leave `VERSION` alone and bump `harness/VERSION`; a game
branch must bump `VERSION` and leave `harness/VERSION` alone. If a game feature needs a harness change
(a new skill, a new gate), land the harness branch first, then rebase the game branch.

### Intent + specs -> plan -> code: no game version without them

Every game version, feature or fix, has three files in `docs/versions/<version>/` (game files), created from
`harness/templates/` by `tools/new-feature.sh` / `tools/new-fix.sh` (`scripts/new-version-docs.mjs`; existing
drafts are kept):

| File | Answers | Status flow |
| --- | --- | --- |
| `intent.md` | What and why: the full ticket, scope, acceptance criteria, wiki impact, and the **Questions** table | draft -> questions-open -> agreed -> shipped |
| `specs.md` | How: data model, rules, client, server, tests, files by lane | draft -> agreed -> shipped |
| `plan.md` | The work, derived from intent + specs: lanes, ordered steps, verification, merge order | draft -> ready -> done |

Order: intent -> questions -> specs -> plan -> code. Questions about gaps in the logic are asked to the
producer **in chat** (the project thread), each with a proposal; the agent records every answer, dated, in the
intent's Questions table, which is the record (`OPEN` until answered). The plan adds no decisions of its own.
Gates: `scripts/check-version.mjs` fails a game branch whose version lacks any of the three dated files, and
fails any change to code (game files outside `docs/` other than version files) unless the intent and specs are
`agreed`, the plan is `ready` and no question is `OPEN`. `tools/pr-ready.sh` checks the same before review.

**Wiki impact.** Every game version that changes anything players see or feel updates `docs/wiki/` (generated
from the catalog with `npm run wiki`; a test fails when it is stale). The intent's `## Wiki impact` section lists
the pages. The version gate fails a game branch that changes no `docs/wiki/` file unless its intent says
`- Wiki impact: none, because <reason>`.

### Done means playable: a test link for every version

When a game version (feature or fix) is finished, the lead agent runs `tools/test-build.sh`. It builds that
version's client into `reports/builds/v<version>/` and serves it at **http://localhost:4300/v<version>/**
(all builds, newest first: http://localhost:4300/). Earlier builds stay up, so the producer can compare versions.
Before it prints the link, the script runs the **full Playwright e2e suite against that exact URL** (desktop,
mobile, perf; the smoke test fails if the served game reports any version other than `VERSION`), and, when
the producer's dev server is up on http://localhost:5173, a smoke run against it too, so it is proven to
serve the same version. E2E is mandatory: no green e2e, no link. The link, the commit and the e2e result go
in the agent's report to the producer, every time. Without them, the version is not done.
Later (once hosting exists, see `harness/TOOLS.md`) the same step also publishes a PR preview URL.

### Parallel lanes

Work runs in parallel wherever the roadmap allows. Each independent piece (a game version whose intent is
agreed, a harness change, intent drafting, asset work) gets its own lane: `tools/lane.sh new <branch>` makes a
git worktree inside the repo folder, `D:\Clanfall\.claude\worktrees\<branch>` (git-ignored, skipped by Stryker), with its own ports (lane N: dev 5200+10N, preview 5202+10N), sharing
`node_modules` with the main checkout. `scripts/local-ci.sh --e2e` and `tools/test-build.sh` use the lane's
ports, so lanes never collide; all test builds still appear on http://localhost:4300/.
Rules that do not change: one agent per lane, no two lanes edit the same files, an agreed intent before code,
e2e and local CI before done, wiki updates, harness separate, and **merge order is version order** (a lane
lands on `main` only after every lower version has landed; it rebases first). `tools/lane.sh list` shows lanes,
`tools/lane.sh rm <branch>` removes one (unlinking the shared `node_modules` first; the guard hook refuses a raw
`git worktree remove`, which once followed the junction and deleted the main checkout's files).

## 3. Claude Code setup (in the repo)

Everything a Claude Code session needs is committed; nothing in `~/.claude` is required (`CLAUDE.md` lists each piece).

- **Working directory `D:\Clanfall`** for every session and subagent. `.claude/hooks/session-start.mjs` (SessionStart)
  states it with the branch and versions, says STOP when a session runs elsewhere, and installs `.githooks`.
  `.claude/hooks/guard.mjs` (PreToolUse, rules in `rules.mjs`) refuses `D:\Any-Project-Pipeline` and `D:\Clanfall-lanes`
  paths, pushes to `main`, PR merges and raw `git worktree remove`, in every permission mode. Another machine (a CI
  runner, a cloud session) sets `CLANFALL_ROOT` to its own checkout.
- **Subagents** in `.claude/agents/<role>.md`, one per role in section 4, each preloading its skill. They are the only
  agents that take delegated work: the guard refuses general-purpose agents, forks and Workflows (read-only Explore, Plan,
  claude-code-guide and web-fetch stay allowed), and logs every delegation to `reports/agents.log`
  (`node scripts/agent-log.mjs` shows which agent did what).
- **Self-check**: `scripts/check-harness.mjs` and `node --test scripts/test/` run in `scripts/local-ci.sh`: settings
  parse, hook files exist, agents and skills match, the working directory is stated, nothing executable points outside
  the repo, shell scripts are LF.
- **Fresh-clone proof**: `scripts/verify-fresh-clone.sh [--claude]` clones the branch into an empty temp folder, runs
  `npm ci`, the self-check, the hooks and local CI, and with `--claude` a headless Claude Code run that must load every
  agent and skill, run the SessionStart hook and be refused by the guard. Run it before a harness PR leaves draft.
- **Version gate base**: `scripts/check-version.mjs` compares with `main` or the `release/*` branch the work stacks on,
  whichever shares more history, so a fresh GitHub clone works while a release PR is still open.
- **PRs without `gh`**: `tools/pr-draft.sh` (env `PR_BASE`, `PR_ASSIGNEE`) and `tools/pr-ready.sh` fall back to
  `scripts/github-pr.mjs`, which uses git's stored GitHub credential. It has no merge command.

## 3b. Agent tools and producer inputs

See `harness/TOOLS.md`.

## 4. AI agent team

Each role is an agent with one skill in `.claude/skills/<role>/SKILL.md`, owned paths, and a gate it must pass.
The lead agent orchestrates with `ship-feature`. The human producer approves merges and releases.

| Role (skill) | Owns | Main tools | Gate |
| --- | --- | --- | --- |
| Lead / producer agent (`ship-feature`) | `docs/PLAN.md` roadmap ticks, task split | `tools/new-feature.sh`, `tools/pr-draft.sh` | All role gates green before ready |
| Game design and economy (`economy-design`) | `core/src/rules.ts`, `docs/design/` | `tools/balance.ts` | No strategy wins > 70% |
| Core simulation (`core-sim`) | `packages/core` | Vitest, fast-check, Stryker, `tools/replay.ts` | Core mutation score >= 90 |
| Client rendering and game feel (`client-rendering`) | `apps/client` | PixiJS, DevTools profiler, verification skill | 60 FPS desktop, >= 30 FPS throttled mobile, bundle budget |
| Asset pipeline (`asset-pipeline`) | `assets/` | TexturePacker CLI, Spine export, Animate export | Texture memory budget |
| Async PVP backend and analytics (`pvp-backend`) | `apps/server` | replay tests, `/statechart`, `/interrogate` | Replay equality, validation at boundary |
| QA and mutation (`qa-mutation`) | tests, verification skills | pstack `/tdd`, `/blast-radius`, `/interrogate`, `/create-verification-skill`, Stryker | Every acceptance criterion has evidence |
| DevOps and release (`release-devops`) | `scripts/`, `.github/`, deploy | local CI, `make act`, `tools/release.sh` | Tag = CHANGELOG + green CI |
| Review liaison (`review-liaison`) | PR conversation | CodeRabbit, `coderabbit:code-review`, `coderabbit:autofix` | Zero unaddressed threads |

Parallelism rule: roles work in parallel inside one version, on one feature branch, each in its own paths.
When two roles must touch the same file, core-sim lands first and the others rebase.

## 5. Branch, PR and review flow

```
main ──●─────────────────────────●── tag v0.3.0 ──▶ deploy
        \                       /
         feat/v0.3.0-hex-map ─●─●─●   (squash merge by the human)
           1. tools/new-feature.sh hex-map "Hex island map with holdings"
           2. role agents commit; pre-commit runs quick CI
           3. tools/pr-draft.sh  -> DRAFT PR (CodeRabbit ignores drafts; Actions do not run)
           4. QA tests the feature locally and posts evidence on the draft
           5. tools/pr-ready.sh  -> full local CI incl. mutation, then "Ready for review"
           6. CodeRabbit reviews once; review-liaison fixes; `@coderabbitai review` once if needed
           7. human squash-merges; tools/release.sh tags vX.Y.Z
```

CodeRabbit (`.coderabbit.yaml`): `auto_review.drafts: false`, `auto_incremental_review: false`, base branches
`main` and `release/*`, path-specific instructions for determinism (core), leaks and input (client), and
hidden-information rules (server). Optional: run `coderabbit:code-review` locally before step 5 to catch issues
without using a PR review.

## 6. Testing strategy

| Level | Tool | When |
| --- | --- | --- |
| Unit / behavior | Vitest | every commit (pre-commit hook) |
| Property | fast-check: replay equality, non-negative integer resources, jobs <= villagers, connected territory | every commit |
| Mutation | Stryker (incremental, break at 80, target 90 for core) | pre-push and before ready |
| Blast radius | pstack `/blast-radius` | any change to core or the API |
| Adversarial | pstack `/interrogate` | new systems, before leaving draft |
| Real game | `verify-client` skill + Playwright e2e (`e2e/`, desktop + mobile, visual regression, full-match playthrough), built with game 0.1.0 (harness 1.0.0 baseline), maintained with `/maintain-verification-skill` | pre-push (`local-ci.sh --e2e`), every client change |
| State machines | pstack `/statechart` or `/create-formal-verification-skill` | match lifecycle (game 0.14.0), movement and combat (0.17.0, 0.18.0) |
| Balance | `tools/balance.ts` bot-vs-bot sweeps | any rules change |
| Performance | `e2e/perf.spec.ts` over CDP (FPS, heap, throttled load, traces), Chrome DevTools MCP for interactive profiling, bundle budget script | pre-push, client changes |

Baseline at 0.0.0: 35 tests, mutation score 94.8% (13 survivors, mostly map generation and turn order; first task for core-sim in 0.2.0).

## 7. Local CI (save GitHub Actions minutes)

- `scripts/local-ci.sh` runs the version gate, typecheck, tests, client build and bundle budget; `--mutation` adds Stryker.
- Git hooks (`npm run hooks:install`): pre-commit = quick CI, pre-push = full CI with mutation and the Playwright e2e suite (`--e2e`).
- E2E runs only locally: GitHub Actions calls `local-ci.sh` without `--e2e`, so it needs no browsers.
- `make act` runs the GitHub workflow in Docker via nektos/act to debug it without pushing.
- `.github/workflows/ci.yml` runs only when a PR is ready for review (never drafts) and on version tags,
  with concurrency cancel and a 10-minute cap. Expected use: a few minutes per version.

