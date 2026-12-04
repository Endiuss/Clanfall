#!/usr/bin/env bash
# Start a harness change (agent skills, hooks, CI scripts, flow tools, agent docs): never a game version.
# Usage: tools/new-harness.sh <slug> "<one-line harness changelog note>" [minor|patch|major]
# Branch harness/<slug>, bumps harness/VERSION and harness/CHANGELOG.md only. See harness/README.md.
set -euo pipefail
slug="${1:?slug required, e.g. server-verify-skill}"; note="${2:?changelog note required}"; kind="${3:-minor}"
git fetch origin main 2>/dev/null || true
# Start from main without checking it out (another worktree may hold it), and stop if it cannot be found.
[ -z "$(git status --porcelain)" ] || { echo "working tree not clean: commit or set your changes aside first"; exit 1; }
start=main
git rev-parse --verify --quiet origin/main >/dev/null && git merge-base --is-ancestor main origin/main && start=origin/main
git switch --detach "$start"
version=$(node scripts/bump-version.mjs --harness "$kind" "$note")
git switch -c "harness/${slug}"
git add harness/VERSION harness/CHANGELOG.md
git commit -m "chore(harness): start harness ${version} ${slug}" --no-verify
echo "on harness/${slug} at harness ${version}; change only paths listed in harness/paths.txt"
