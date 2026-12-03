#!/usr/bin/env bash
# After the PR is squash-merged: tag main with the version and push the tag (triggers the deploy workflow).
set -euo pipefail
git switch main && git pull --ff-only
version=$(cat VERSION)
git tag -a "v${version}" -m "Clanfall v${version}"
git push origin "v${version}"
echo "tagged v${version}"
