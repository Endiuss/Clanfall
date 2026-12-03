#!/usr/bin/env bash
# Definition of done for a game version: build this version's client, keep it at its own URL, and print the
# link the producer uses to play-test it. Every earlier build stays playable next to it.
#   tools/test-build.sh            -> http://localhost:4300/v<VERSION>/  (index of all builds: http://localhost:4300/)
# Builds go to reports/builds/v<VERSION>/ (git-ignored). The static server (scripts/serve-builds.mjs) is started
# in the background if it is not already running. Set BUILDS_PORT to use another port.
set -euo pipefail
cd "$(dirname "$0")/.."
port="${BUILDS_PORT:-4300}"
version=$(cat VERSION)
dir="reports/builds/v${version}"

npm run build -w @clanfall/client >/dev/null
rm -rf "$dir" && mkdir -p "$dir" && cp -r apps/client/dist/. "$dir/"

if ! curl -fs "http://localhost:${port}/" >/dev/null 2>&1; then
  nohup node scripts/serve-builds.mjs "$port" > reports/builds/server.log 2>&1 &
  for _ in 1 2 3 4 5 6 7 8 9 10; do curl -fs "http://localhost:${port}/" >/dev/null 2>&1 && break; sleep 0.5; done
fi
curl -fs "http://localhost:${port}/v${version}/" >/dev/null || { echo "test build server did not answer on port ${port}"; exit 1; }
echo "Play v${version}: http://localhost:${port}/v${version}/   (debug panel: http://localhost:${port}/v${version}/?debug=1, all builds: http://localhost:${port}/)"
