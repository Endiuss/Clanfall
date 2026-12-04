# Clanfall: rules for every AI agent

Clanfall is an asynchronous 1v1 PVP strategy game with incremental economy (clan territory,
villager jobs, seasonal turns), in the spirit of Northgard's PVP. All engineering is done by AI agents;
a human (the producer) approves merges and releases. The full plan is in `docs/PLAN.md` (30 feature versions to 1.0.0); the gameplay target is
`docs/design/GAMEPLAY.md`, assets `docs/ASSETS.md`, agent tools and producer inputs `harness/TOOLS.md`; the agent workflow (team, PR flow,
testing, local CI) is in `harness/README.md`.

**Working directory: `D:\Clanfall`.** All work, by every agent and subagent, happens in `D:\Clanfall` or in a lane
worktree inside it (`D:\Clanfall\.claude\worktrees\<lane>`, via `tools/lane.sh`). Never `D:\Any-Project-Pipeline`,
never `D:\Clanfall-lanes`, never another folder. Claude Code hooks in `.claude/settings.json` enforce it (`CLAUDE.md`).

**Delegated work goes only to the role agents** in `.claude/agents/`, one per role in the team table (`harness/README.md`).
The lead (main session, `ship-feature`) hands each piece to the role that owns its files; the guard hook refuses any
other subagent and logs every delegation (`node scripts/agent-log.mjs`).

## Stack (fixed by the job spec)
HTML5 + TypeScript, PixiJS v8 (Canvas/WebGL/WebGPU), Vite, Git/GitHub, TexturePacker + Spine
(+ Adobe Animate exports), Node backend API with analytics, Vitest + fast-check + Stryker.

## Layout
| Path | Owner role | Rule |
| --- | --- | --- |
| `packages/core` | core-sim | Deterministic, pure, no DOM, no I/O. Client and server both run it. |
| `apps/client` | client-rendering | PixiJS view + input. Never decides outcomes. |
| `apps/server` | pvp-backend | Authoritative turn broker, order log, analytics. |
| `assets/` | asset-pipeline | `raw/` sources, `packed/` generated atlases (not committed). |
| `tools/` | all | Scripts agents run: replay, balance, wiki, feature/fix/PR/release flow. |
| `docs/wiki/` | generated | Player wiki built by `npm run wiki` from `packages/core/src/catalog.ts` + `RULES`. Never edit by hand. |
| `.claude/skills/` | all | One skill per role. Load yours before working. |
| `.claude/agents/` | all | One subagent per role; it preloads its skill and states the working directory. |

## Non-negotiables
1. **Determinism.** In `packages/core`: no `Math.random`, `Date`, `performance.now`, floats in state, or input mutation. Use `rng.ts`. Balance numbers only in `rules.ts`.
2. **Game is game, harness is harness.** Agent tooling (paths in `harness/paths.txt`: `.claude/`, hooks, `scripts/`,
   `tools/*.sh`, CI/MCP/review config, `AGENTS.md`, `CLAUDE.md`, `harness/`) is versioned on its own (`harness/VERSION`,
   `harness/CHANGELOG.md`, tags `harness-vX.Y.Z`) via `tools/new-harness.sh <slug> "<note>"` on a `harness/<slug>`
   branch. It never bumps the game `VERSION`. The version gate refuses a branch that mixes the two.
3. **Intent + specs -> plan -> code.** Each game version (feature or fix) has `docs/versions/<version>/intent.md` (full
   ticket), `specs.md` (how) and `plan.md` (derived from both). Ask the producer about gaps in the intent in chat and
   record the dated answers in its Questions table. No code until intent and specs are agreed and the plan is ready
   (`harness/README.md`). The version gate and `tools/pr-ready.sh` enforce it.
4. **One game feature = one version.** Start with `tools/new-feature.sh <slug> "<note>"`. It bumps `VERSION` (0.MINOR.0), every `package.json`, and `CHANGELOG.md`. `npm run version:check` enforces this.
   **Every bug fix is its own PATCH version**: `tools/new-fix.sh <slug> "<intent>"`, then fill the fix template
   (Symptom, Cause, Change, Test, Risk) in `CHANGELOG.md`; `tools/pr-ready.sh` refuses while a TODO remains.
5. **Tests first for rules.** Behavior tests + a property test for every invariant you add. Mutation score must stay at or above 80 (break threshold); aim for 90.
6. **Local CI before GitHub.** `npm run ci:local` on every commit (pre-commit hook), `npm run ci:full` (adds Stryker and the Playwright e2e suite) before push (pre-push hook). Install hooks with `npm run hooks:install`.
7. **PRs start as drafts.** CodeRabbit skips drafts. Flow: draft PR -> test locally -> `tools/pr-ready.sh` -> one CodeRabbit review -> fix -> human merges (squash) -> `tools/release.sh` tags `vX.Y.Z`.
8. **Wiki never drifts.** Player-facing names and text live in `packages/core/src/catalog.ts`; after changing it or
   `rules.ts`, run `npm run wiki`. A test fails when `docs/wiki/` is stale. Every game version that affects the game
   updates the wiki; otherwise its intent states `- Wiki impact: none, because <reason>` (version gate).
9. **Every finished version gets a verified test link.** Run `tools/test-build.sh`: it builds the version, serves it
   at `http://localhost:4300/v<version>/`, runs the full e2e suite against that URL and checks the dev server on 5173
   reports the same version. E2E is mandatory. Report the link, commit and e2e result; without them the version is not done.
10. **Work in parallel lanes.** Independent work runs at the same time in separate worktrees (`tools/lane.sh new <branch>`,
   inside `D:\Clanfall\.claude\worktrees\`; remove only with `tools/lane.sh rm`), each with its own ports. Merge order is still version order (`harness/README.md`, Parallel lanes).
11. **Stay in your lane.** Change files outside your role's paths only when the feature needs it, and say so in the PR.

## Commands
```
npm install && npm run hooks:install
npm run dev            # client on http://localhost:5173
npm run dev:server     # API on http://localhost:8787
npm test               # unit + property tests
npm run mutation       # Stryker, incremental; report in reports/mutation/index.html
npm run ci:local       # version gate, typecheck, tests, build, bundle budget
npm run ci:full        # + mutation + Playwright e2e (pre-push runs this)
npm run wiki           # regenerate docs/wiki from game data (wiki:check to verify)
npm run e2e            # Playwright: desktop + mobile, visual, playthrough, perf (see verify-client skill)
npx tsx tools/replay.ts tools/fixtures/sample-match.json
npx tsx tools/balance.ts 200 20
```

## Testing skills (pstack)
- `/tdd` for every rule or bug with a cheap local test.
- `/blast-radius` on any change to `packages/core` or the server API before marking ready.
- `/interrogate` on new systems (combat, matchmaking, persistence) before the PR leaves draft.
- Client surface: `.claude/skills/verify-client` (Playwright + CDP + `window.__game` + Chrome DevTools MCP). Load it before claiming any client change works.
- `/create-verification-skill` once per surface still missing (server); `/maintain-verification-skill` each MINOR.
- `/create-formal-verification-skill` or `/statechart` for the turn state machine and reconnect logic.
- `/prove-it-works` principle: attach evidence (screenshot, replay hash, report) to the PR.
