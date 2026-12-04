#!/usr/bin/env bash
# Start a harness change (agent skills, hooks, CI scripts, flow tools, agent docs): never a game version.
# Usage: tools/new-harness.sh <slug> "<one-line harness changelog note>" [minor|patch|major]
# Branch harness/<slug>, bumps harness/VERSION and harness/CHANGELOG.md only. See harness/README.md.
set -euo pipefail
slug="${1:?slug required, e.g. server-verify-skill}"; note="${2:?changelog note required}"; kind="${3:-minor}"
git fetch origin main 2>/dev/null || true
git switch main && (git pull --ff-only 2>/dev/null || true)
version=$(node scripts/bump-version.mjs --harness "$kind" "$note")
git switch -c "harness/${slug}"
git add harness/VERSION harness/CHANGELOG.md
git commit -m "chore(harness): start harness ${version} ${slug}" --no-verify
echo "on harness/${slug} at harness ${version}; change only paths listed in harness/paths.txt"
