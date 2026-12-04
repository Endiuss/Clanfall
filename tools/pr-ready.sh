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
  d="docs/versions/${version}"
  for f in intent specs plan; do [ -f "$d/$f.md" ] || { echo "no $d/$f.md: every version has intent, specs and plan"; exit 1; }; done
  grep -qE "^- Status: (agreed|shipped)" "$d/intent.md" || { echo "$d/intent.md is not agreed yet"; exit 1; }
  grep -qE "^- Status: (agreed|shipped)" "$d/specs.md" || { echo "$d/specs.md is not agreed yet"; exit 1; }
  grep -qE "^- Status: (ready|done|shipped)" "$d/plan.md" || { echo "$d/plan.md is not ready yet"; exit 1; }
  if grep -q "| OPEN |" "$d/intent.md"; then echo "$d/intent.md has unanswered questions (OPEN)"; exit 1; fi
fi
bash scripts/local-ci.sh --mutation --e2e
if command -v gh >/dev/null 2>&1; then gh pr ready; else node scripts/github-pr.mjs ready; fi
echo "PR is ready. CodeRabbit reviews once. For a re-review after fixes comment: @coderabbitai review"
