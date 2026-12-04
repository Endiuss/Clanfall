#!/usr/bin/env bash
# After the PR is squash-merged: tag main and push the tag.
#   tools/release.sh            game release: tag vX.Y.Z from VERSION (triggers the deploy workflow)
#   tools/release.sh --harness  harness release: tag harness-vX.Y.Z from harness/VERSION (no deploy)
set -euo pipefail
remote=$(git remote | grep -qx github && echo github || echo origin)
git switch main && git pull --ff-only "$remote" main
if [ "${1:-}" = "--harness" ]; then
  tag="harness-v$(cat harness/VERSION)"; msg="Clanfall harness ${tag#harness-v}"
else
  tag="v$(cat VERSION)"; msg="Clanfall ${tag}"
fi
git tag -a "$tag" -m "$msg"
git push "$remote" "$tag"
echo "tagged $tag"
