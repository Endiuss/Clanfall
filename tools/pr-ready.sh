#!/usr/bin/env bash
# Run the full local gate, then flip the PR to ready-for-review, which triggers the single CodeRabbit review.
set -euo pipefail
branch=$(git rev-parse --abbrev-ref HEAD)
if [[ "$branch" == harness/* ]]; then version=$(cat harness/VERSION); log=harness/CHANGELOG.md; else version=$(cat VERSION); log=CHANGELOG.md; fi
section=$(awk "/^## \[${version}\]/{f=1;next} /^## \[/{f=0} f" "$log")
if grep -q "TODO" <<<"$section"; then
  echo "${log} [${version}] still has TODO fields (fix template, docs/PLAN.md section 3). Fill them first."; exit 1
fi
if [[ "$branch" != harness/* ]]; then
  intent="docs/versions/${version}/intent.md"
  [ -f "$intent" ] || { echo "no ${intent}: there is no version without an intent"; exit 1; }
  grep -qE "^- Status: (agreed|shipped)" "$intent" || { echo "${intent} is not agreed yet (Status line)"; exit 1; }
  if grep -q "| OPEN |" "$intent"; then echo "${intent} has unanswered questions (OPEN)"; exit 1; fi
fi
bash scripts/local-ci.sh --mutation --e2e
gh pr ready
echo "PR is ready. CodeRabbit reviews once. For a re-review after fixes comment: @coderabbitai review"
