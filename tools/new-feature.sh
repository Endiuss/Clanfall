#!/usr/bin/env bash
# Start a GAME feature: branch from up-to-date main, bump the game MINOR version, stub the CHANGELOG entry.
# Game paths only (code, assets, wiki, game tests). Harness work uses tools/new-harness.sh; fixes use tools/new-fix.sh.
# Usage: tools/new-feature.sh <slug> "<one-line changelog note>" [minor|patch]
set -euo pipefail
slug="${1:?slug required, e.g. raids}"; note="${2:?changelog note required}"; kind="${3:-minor}"
git fetch origin main 2>/dev/null || true
git switch main && (git pull --ff-only 2>/dev/null || true)
version=$(node scripts/bump-version.mjs "$kind" "$note")
branch="feat/v${version}-${slug}"
[ "$kind" = patch ] && branch="fix/v${version}-${slug}"
git switch -c "$branch"
node scripts/new-version-docs.mjs "$version" "$([ "$kind" = patch ] && echo fix || echo feature)" "$slug" "$note"
git add VERSION CHANGELOG.md "docs/versions/${version}" package.json packages/*/package.json apps/*/package.json
git commit -m "chore: start v${version} ${slug}" --no-verify
echo "on $branch at v$version; write docs/versions/${version}/intent.md, put its questions in its Questions section and in chat, then specs.md, then derive plan.md; code only when the plan is ready"
