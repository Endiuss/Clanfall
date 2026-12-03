#!/usr/bin/env bash
# Push the current branch and open a DRAFT PR (CodeRabbit ignores drafts).
# Usage: tools/pr-draft.sh "<title>"   (needs gh CLI, signed in)
# Game branches (feat/, fix/) use VERSION + CHANGELOG.md; harness/ branches use harness/VERSION + harness/CHANGELOG.md.
set -euo pipefail
title="${1:?title required}"
branch=$(git rev-parse --abbrev-ref HEAD)
if [[ "$branch" == harness/* ]]; then
  version=$(cat harness/VERSION); log=harness/CHANGELOG.md; prefix="harness ${version}"
else
  version=$(cat VERSION); log=CHANGELOG.md; prefix="v${version}"
fi
git push -u origin "$branch"
body=$(cat <<MD
## ${prefix}

$(awk "/^## \[${version}\]/{f=1;next} /^## \[/{f=0} f" "$log")

## Gates
- [ ] \`npm run ci:full\` passed locally (typecheck, tests, build, bundle budget, mutation, e2e)
- [ ] Feature tested in the browser (desktop + mobile viewport), or n/a for harness-only changes
- [ ] Verification skill run, evidence attached
- [ ] Marked ready for review -> CodeRabbit review addressed
MD
)
gh pr create --draft --base main --title "${prefix}: ${title}" --body "$body"
