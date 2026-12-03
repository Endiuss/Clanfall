---
name: ship-feature
description: Lead/producer agent workflow for taking one roadmap version from docs/PLAN.md to a merged, tagged release. Use when starting any new version or feature.
---
# Ship a feature (one version)

1. Pick the next unshipped version in `docs/PLAN.md`. Restate its acceptance criteria.
2. `tools/new-feature.sh <slug> "<changelog note>"` (patch fixes: add `patch`).
3. Split the work by role (see the team table in `docs/PLAN.md`) and hand each role agent its skill and paths. Run independent roles in parallel; core-sim lands first when others depend on new rules.
4. Each role ends with `npm run ci:local` green.
5. `tools/pr-draft.sh "<title>"`. The PR stays draft while QA tests.
6. QA agent runs its skill (`qa-mutation`) and attaches evidence to the PR.
7. `tools/pr-ready.sh` (runs `ci:full`, flips to ready). CodeRabbit reviews once.
8. `review-liaison` agent handles the review. Re-request with `@coderabbitai review` only after fixes.
9. Ask the human to squash-merge. After merge, `release-devops` runs `tools/release.sh`.
10. Tick the version in `docs/PLAN.md`.

Gate: never skip steps 4, 6, 7. A version that misses its criteria ships as the next PATCH, not as a partial MINOR.
