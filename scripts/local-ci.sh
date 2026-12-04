#!/usr/bin/env bash
# Local CI: the same gates GitHub Actions would run, on your machine, for free.
# Usage: scripts/local-ci.sh [--mutation] [--e2e] [--quick]
#   --quick     typecheck + unit/property tests only (pre-commit speed)
#   --mutation  also run Stryker (incremental, only re-tests changed code)
#   --e2e       also run Playwright on the built client: desktop + mobile, visual, full-match playthrough, perf
#               (needs a Chromium for Playwright once: npx playwright install chromium)
set -euo pipefail
cd "$(dirname "$0")/.."

MUTATION=0; QUICK=0; E2E=0
for a in "$@"; do
  case "$a" in
    --mutation) MUTATION=1 ;;
    --quick) QUICK=1 ;;
    --e2e) E2E=1 ;;
    *) echo "unknown flag $a"; exit 2 ;;
  esac
done

step() { printf '\n\033[1;33m==> %s\033[0m\n' "$1"; }
start=$(date +%s)

step "version gate";   node scripts/check-version.mjs
step "harness self-check (Claude setup, hooks)"
node scripts/check-harness.mjs
node --test --test-reporter=dot "scripts/test/*.test.mjs"
step "typecheck";      npx tsc -b packages/core apps/server apps/client tools
step "tests (unit + property)"; npx vitest run
if [ "$QUICK" = 1 ]; then echo "quick CI passed in $(( $(date +%s) - start ))s"; exit 0; fi
step "build client";   npm run build -w @clanfall/client >/dev/null
step "bundle budget";  node scripts/bundle-budget.mjs
if [ "$E2E" = 1 ]; then
  lane_env="$(git rev-parse --absolute-git-dir 2>/dev/null)/lane.env"
  if [ -f "$lane_env" ]; then
    # Parallel lane (tools/lane.sh): preview on this lane's own port so lanes never collide.
    # shellcheck disable=SC1090
    . "$lane_env"
    step "e2e (Playwright on the built client, lane $LANE, port $LANE_PREVIEW_PORT)"
    stop_port() { # kill whatever listens on port $1 (the preview server and its children)
      local pid; pid=$(netstat -ano 2>/dev/null | awk -v p=":$1" '$2 ~ p"$" && /LISTEN/ {print $NF; exit}')
      [ -n "$pid" ] && { taskkill //F //T //PID "$pid" >/dev/null 2>&1 || kill "$pid" 2>/dev/null || true; }
    }
    # Test only a preview this run started: a server already on the port would be another build.
    if curl -fs "http://localhost:$LANE_PREVIEW_PORT/" >/dev/null 2>&1; then
      echo "port $LANE_PREVIEW_PORT already serves something; stop it and rerun"; exit 1
    fi
    (cd apps/client && exec npx vite preview --port "$LANE_PREVIEW_PORT" --strictPort >/dev/null 2>&1) &
    preview_pid=$!
    # Clean up only what this run started: the port's listener once it is ours, else the process we spawned.
    trap 'if [ -n "${preview_ready:-}" ]; then stop_port "$LANE_PREVIEW_PORT"; fi; kill "$preview_pid" 2>/dev/null || true' EXIT
    for _ in $(seq 1 40); do
      kill -0 "$preview_pid" 2>/dev/null || { echo "vite preview exited before it was ready"; exit 1; }
      curl -fs "http://localhost:$LANE_PREVIEW_PORT/" >/dev/null 2>&1 && { preview_ready=1; break; }
      sleep 0.5
    done
    [ -n "${preview_ready:-}" ] || { echo "vite preview did not answer on port $LANE_PREVIEW_PORT"; exit 1; }
    E2E_BASE_URL="http://localhost:$LANE_PREVIEW_PORT/" CI=1 npx playwright test --reporter=line
  else
    step "e2e (Playwright on the built client)"; E2E_TARGET=preview npx playwright test --reporter=line
  fi
fi
if [ "$MUTATION" = 1 ]; then step "mutation (Stryker, incremental)"; npx stryker run; fi

printf '\n\033[1;32mlocal CI passed in %ss\033[0m\n' "$(( $(date +%s) - start ))"
