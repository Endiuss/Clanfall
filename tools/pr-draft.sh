#!/usr/bin/env bash
# Push the current branch and open a DRAFT PR (CodeRabbit ignores drafts).
# Usage: tools/pr-draft.sh "<title>"   Env: PR_BASE (default main; e.g. release/v0.9.0 for work stacked on it),
#        PR_ASSIGNEE (GitHub login to assign).
# Uses the gh CLI when installed, otherwise scripts/github-pr.mjs (GitHub API with git's stored credential).
# Pushes to the remote named "github" when there is one, else "origin".
# Game branches (feat/, fix/) use VERSION + CHANGELOG.md; harness/ branches use harness/VERSION + harness/CHANGELOG.md.
set -euo pipefail
title="${1:?title required}"
base="${PR_BASE:-main}"
branch=$(git rev-parse --abbrev-ref HEAD)
remote=$(git remote | grep -qx github && echo github || echo origin)
if [[ "$branch" == harness/* ]]; then
  version=$(cat harness/VERSION); log=harness/CHANGELOG.md; prefix="harness ${version}"
else
  version=$(cat VERSION); log=CHANGELOG.md; prefix="v${version}"
fi
git push -u "$remote" "$branch"
body_file=$(mktemp)
cat > "$body_file" <<MD
## ${prefix}

$(awk "/^## \[${version}\]/{f=1;next} /^## \[/{f=0} f" "$log")

## Gates
- [ ] \`npm run ci:full\` passed locally (harness self-check, typecheck, tests, build, bundle budget, mutation, e2e)
- [ ] Feature tested in the browser (desktop + mobile viewport), or n/a for harness-only changes
- [ ] Verification skill run, evidence attached
- [ ] Marked ready for review -> CodeRabbit review addressed
MD
if command -v gh >/dev/null 2>&1; then
  gh pr create --draft --base "$base" --title "${prefix}: ${title}" --body-file "$body_file" ${PR_ASSIGNEE:+--assignee "$PR_ASSIGNEE"}
else
  node scripts/github-pr.mjs create --draft --base "$base" --title "${prefix}: ${title}" --body-file "$body_file" ${PR_ASSIGNEE:+--assignee "$PR_ASSIGNEE"}
fi
rm -f "$body_file"
