#!/usr/bin/env bash
# Push the current branch and open a DRAFT PR (CodeRabbit ignores drafts).
# Usage: tools/pr-draft.sh "<title>"   (needs gh CLI, signed in)
set -euo pipefail
title="${1:?title required}"
version=$(cat VERSION)
branch=$(git rev-parse --abbrev-ref HEAD)
git push -u origin "$branch"
body=$(cat <<MD
## v${version}

$(awk "/^## \\[${version}\\]/{f=1;next} /^## \\[/{f=0} f" CHANGELOG.md)

## Gates
- [ ] \`npm run ci:full\` passed locally (typecheck, tests, build, bundle budget, mutation)
- [ ] Feature tested in the browser (desktop + mobile viewport)
- [ ] Verification skill run, evidence attached
- [ ] Marked ready for review -> CodeRabbit review addressed
MD
)
gh pr create --draft --base main --title "v${version}: ${title}" --body "$body"
