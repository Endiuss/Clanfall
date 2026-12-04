# CLAUDE.md

**Working directory: `D:\Clanfall`.** Every Clanfall session, subagent, script and test runs there, or in a lane
worktree inside it (`D:\Clanfall\.claude\worktrees\<lane>`, made only by `tools/lane.sh`). Never read, write or run
Clanfall work from `D:\Any-Project-Pipeline`, `D:\Clanfall-lanes` or any other folder: the repo's hooks refuse those
paths. If your session starts anywhere else, the SessionStart hook says STOP: tell the user and reopen in `D:\Clanfall`.
When you start a subagent, put the working directory in its prompt.

**Delegate only to the role agents** in `.claude/agents/` (core-sim, economy-design, client-rendering, asset-pipeline,
pvp-backend, qa-mutation, release-devops, review-liaison): call the Agent tool with `subagent_type` set to the role that
owns the files. The guard refuses general-purpose, forks and any other agent (read-only Explore, Plan,
claude-code-guide and web-fetch stay allowed) and refuses multi-agent Workflows. This applies in subagents too.

Read `AGENTS.md` first; it is the source of truth for every agent. Then load the skill for your role
from `.claude/skills/` (the lead agent uses `ship-feature`).

## The Claude Code setup lives in this repo (harness, `harness/README.md`)

| Piece | Where | What it does |
| --- | --- | --- |
| Project settings | `.claude/settings.json` | Permissions for routine commands, the Chrome DevTools MCP server, and the hooks below |
| SessionStart hook | `.claude/hooks/session-start.mjs` | States the working directory, branch and versions; warns when a session is outside `D:\Clanfall`; installs the git hooks |
| PreToolUse guard | `.claude/hooks/guard.mjs`, rules in `rules.mjs` | Refuses forbidden folders, pushes to `main`, PR merges, raw `git worktree remove`, and any subagent that is not a role agent; logs every delegation to `reports/agents.log` |
| Role subagents | `.claude/agents/<role>.md` | One per role; each preloads its skill and states the working directory. The only agents that take delegated work |
| Delegation log | `node scripts/agent-log.mjs` | Which agent did what, and which delegations were refused |
| Role skills | `.claude/skills/<role>/SKILL.md` | The workflow of each role; `ship-feature` for the lead |
| MCP servers | `.mcp.json` | `chrome-devtools`, run from `node_modules` |
| Git hooks, local CI | `.githooks/`, `scripts/local-ci.sh` | Quick CI on commit, full CI (mutation + e2e) on push |
| Flow tools | `tools/*.sh`, `scripts/*.mjs` | Versions, lanes, PRs (`gh`, or `scripts/github-pr.mjs` without it), test builds, releases |
| Self-check | `scripts/check-harness.mjs`, `scripts/test/` | Runs in local CI: the setup is complete and points nowhere outside the repo |
| Fresh-clone proof | `scripts/verify-fresh-clone.sh [--claude]` | Clones the branch into an empty folder and runs all of the above there |

Personal overrides go in `.claude/settings.local.json` (git-ignored). Nothing else in `~/.claude` is needed by the repo.

## What a machine still needs (not in the repo)

Node 24, Git for Windows (its bash runs the scripts and hooks), Claude Code signed in, `npm ci` in `D:\Clanfall`,
Playwright's Chromium once (`npx playwright install chromium`), a GitHub credential stored by git (or `gh`).
The pstack and CodeRabbit skills are Claude account plugins, not repo files: without them the role skills still work,
but `/tdd`, `/blast-radius`, `/interrogate` and `coderabbit:*` are unavailable. See `harness/TOOLS.md`.

## Claude-specific notes
- Use pstack skills named in `AGENTS.md` for testing and review; `typescript-best-practices` applies to all `.ts`.
- Never push to `main`, never mark a PR ready without `npm run ci:full` passing, never merge: the human merges.
- Keep PRs as drafts until the feature has been tested locally.
- Harness work (skills, hooks, scripts, agent docs, this file) goes on a `harness/<slug>` branch with its own version; never mix it into a game version (`harness/README.md`).
