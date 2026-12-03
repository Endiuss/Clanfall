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
step "typecheck";      npx tsc -b packages/core apps/server apps/client tools
step "tests (unit + property)"; npx vitest run
if [ "$QUICK" = 1 ]; then echo "quick CI passed in $(( $(date +%s) - start ))s"; exit 0; fi
step "build client";   npm run build -w @clanfall/client >/dev/null
step "bundle budget";  node scripts/bundle-budget.mjs
if [ "$E2E" = 1 ]; then step "e2e (Playwright on the built client)"; E2E_TARGET=preview npx playwright test --reporter=line; fi
if [ "$MUTATION" = 1 ]; then step "mutation (Stryker, incremental)"; npx stryker run; fi

printf '\n\033[1;32mlocal CI passed in %ss\033[0m\n' "$(( $(date +%s) - start ))"
