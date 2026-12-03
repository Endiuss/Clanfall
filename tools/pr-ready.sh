#!/usr/bin/env bash
# Run the full local gate, then flip the PR to ready-for-review, which triggers the single CodeRabbit review.
set -euo pipefail
bash scripts/local-ci.sh --mutation
gh pr ready
echo "PR is ready. CodeRabbit reviews once. For a re-review after fixes comment: @coderabbitai review"
