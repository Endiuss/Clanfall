#!/usr/bin/env bash
# Definition of done for a game version: build this version's client, serve it at its own URL, run the full
# Playwright e2e suite against exactly that URL, check the producer's dev server too, and only then print the link.
#   tools/test-build.sh   -> http://localhost:4300/v<VERSION>/  (index of all builds: http://localhost:4300/)
# Builds go to reports/builds/v<VERSION>/ (git-ignored); earlier builds stay playable. The static server
# (scripts/serve-builds.mjs) starts in the background if needed. Env: BUILDS_PORT (4300), DEV_URL (http://localhost:5173).
set -euo pipefail
cd "$(dirname "$0")/.."
port="${BUILDS_PORT:-4300}"
dev_url="${DEV_URL:-http://localhost:5173}"
# In a parallel lane (tools/lane.sh) the dev server runs on the lane's port, and builds go to the main checkout,
# so one server on :4300 lists every version from every lane.
lane_env="$(git rev-parse --absolute-git-dir)/lane.env"
# shellcheck disable=SC1090
if [ -f "$lane_env" ]; then . "$lane_env"; dev_url="${DEV_URL:-http://localhost:$LANE_DEV_PORT}"; fi
main_root=$(cd "$(git rev-parse --path-format=absolute --git-common-dir)/.." && pwd)
version=$(cat VERSION)
commit=$(git rev-parse --short HEAD)$(git diff --quiet HEAD || echo "+uncommitted")
dir="$main_root/reports/builds/v${version}"
url="http://localhost:${port}/v${version}/"

echo "==> build v${version} (${commit})"
npm run build -w @clanfall/client >/dev/null
rm -rf "$dir" && mkdir -p "$dir" && cp -r apps/client/dist/. "$dir/"
echo "${commit}" > "$dir/BUILD_COMMIT"

if ! curl -fs "http://localhost:${port}/" >/dev/null 2>&1; then
  (cd "$main_root" && nohup node scripts/serve-builds.mjs "$port" > reports/builds/server.log 2>&1 &)
  for _ in $(seq 1 20); do curl -fs "http://localhost:${port}/" >/dev/null 2>&1 && break; sleep 0.5; done
fi
curl -fs "$url" >/dev/null || { echo "test build server did not answer on port ${port}"; exit 1; }

echo "==> e2e on the served build ${url} (desktop, mobile, perf; smoke checks the served version is ${version})"
E2E_BASE_URL="$url" CI=1 npx playwright test --reporter=line

if curl -fs "$dev_url" 2>/dev/null | grep -q "<title>Clanfall</title>"; then
  echo "==> dev server ${dev_url}: smoke e2e (must report ${version})"
  E2E_BASE_URL="$dev_url" npx playwright test smoke.spec.ts --project=desktop --reporter=line \
    || { echo "dev server on ${dev_url} is not serving v${version}: restart it (npm run dev) and rerun"; exit 1; }
  dev_note="dev server ${dev_url} verified on v${version}"
else
  dev_note="no Clanfall dev server on ${dev_url}"
fi

echo
echo "v${version} (${commit}) passed e2e. Play it: ${url}"
echo "  debug panel: ${url}?debug=1   all builds: http://localhost:${port}/   ${dev_note}"
