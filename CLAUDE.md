# CLAUDE.md

Read `AGENTS.md` first; it is the source of truth for every agent. Then load the skill for your role
from `.claude/skills/` (the lead agent uses `ship-feature`).

Claude-specific notes:
- Use pstack skills named in `AGENTS.md` for testing and review; `typescript-best-practices` applies to all `.ts`.
- Never push to `main`, never mark a PR ready without `npm run ci:full` passing, never merge: the human merges.
- Keep PRs as drafts until the feature has been tested locally.
- Harness work (skills, hooks, scripts, agent docs) goes on a `harness/<slug>` branch with its own version; never mix it into a game version (`harness/README.md`).
