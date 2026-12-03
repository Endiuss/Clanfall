#!/usr/bin/env bash
# Local CI: the same gates GitHub Actions would run, on your machine, for free.
# Usage: scripts/local-ci.sh [--mutation] [--quick]
#   --quick     typecheck + unit/property tests only (pre-commit speed)
#   --mutation  also run Stryker (incremental, only re-tests changed code)
set -euo pipefail
cd "$(dirname "$0")/.."

MUTATION=0; QUICK=0
for a in "$@"; do
  case "$a" in
    --mutation) MUTATION=1 ;;
    --quick) QUICK=1 ;;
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
if [ "$MUTATION" = 1 ]; then step "mutation (Stryker, incremental)"; npx stryker run; fi

printf '\n\033[1;32mlocal CI passed in %ss\033[0m\n' "$(( $(date +%s) - start ))"
