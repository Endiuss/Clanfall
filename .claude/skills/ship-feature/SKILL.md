---
name: ship-feature
description: Lead/producer agent workflow for taking one roadmap version from docs/PLAN.md to a merged, tagged release. Use when starting any new version or feature.
---
# Ship a feature (one version)

Work only in `D:\Clanfall`, or in a lane inside it (step 2c). Hand role work to the subagents in `.claude/agents/` and put the working directory in every subagent prompt.

1. Pick the next unshipped game version in `docs/PLAN.md` (harness changes are never a game version: `tools/new-harness.sh`, see `harness/README.md`). Its intent is `docs/versions/<version>/intent.md` (draft written in advance, or created by step 2).
2. `tools/new-feature.sh <slug> "<changelog note>"`. Bug fixes never ride along: each one is its own patch via `tools/new-fix.sh <slug> "<intent>"` with the fix template filled in.
2b. Complete the intent: full ticket, scope, acceptance criteria, wiki impact. List every gap in the logic in its Questions table (`OPEN`) and ask the producer in chat, in full, each with a proposal. Record the dated answers in the table, set the intent to `agreed`.
2b'. Write `specs.md` (how), set it `agreed`; derive `plan.md` (lanes, steps, verification) from intent + specs, set it `ready`. No code before that.
2c. Run independent versions and roles in parallel lanes (`tools/lane.sh new <branch>`, under `D:\Clanfall\.claude\worktrees\`): one worktree and port set per lane; remove a lane only with `tools/lane.sh rm <branch>`. Land lanes on main in version order only.
3. Split the work by role (see the team table in `harness/README.md`) and delegate each piece with the Agent tool, `subagent_type` = the role that owns its files (`core-sim`, `economy-design`, `client-rendering`, `asset-pipeline`, `pvp-backend`; later `qa-mutation`, `review-liaison`, `release-devops`). Never a general-purpose agent or a fork: the guard refuses them. Run independent roles in parallel; core-sim lands first when others depend on new rules. Put in the PR which agent did which part (`node scripts/agent-log.mjs --since <version start>`).
4. Each role ends with `npm run ci:local` green.
5. `tools/pr-draft.sh "<title>"`. The PR stays draft while QA tests.
6. Delegate to the `qa-mutation` agent; it attaches evidence to the PR.
7. `tools/pr-ready.sh` (runs `ci:full`, flips to ready). CodeRabbit reviews once.
8. Delegate the review to the `review-liaison` agent. Re-request with `@coderabbitai review` only after fixes.
8b. Run `tools/test-build.sh` (builds, serves, runs the full e2e suite on the served URL, verifies the 5173 dev server's version; e2e is mandatory) and send the producer the printed link, the commit and the e2e result (`http://localhost:4300/v<version>/`) with what to try. Do this for every finished version, feature or fix.
9. Ask the human to squash-merge. After merge, `release-devops` runs `tools/release.sh`.
10. Tick the version in `docs/PLAN.md`. Its wiki and asset deliverables are part of done: every version that affects the game updates the wiki (catalog + `npm run wiki`), or its intent states why not.

Gate: never skip steps 4, 6, 7. A version that misses its criteria ships as the next PATCH, not as a partial MINOR.
