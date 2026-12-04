#!/usr/bin/env bash
# Parallel lanes: one git worktree per independent piece of work (a game version, a harness change), each with
# its own ports, so several agents can build, run and e2e-test at the same time without colliding.
#   tools/lane.sh new <branch> [base]   create .claude/worktrees/<branch-slug> (inside the repo folder) on <branch> (from base, default main)
#   tools/lane.sh list                  show lanes and their ports
#   tools/lane.sh dev                   start this lane's Vite dev server on its own port (run inside a lane)
#   tools/lane.sh rm <branch>           remove a lane's worktree (the branch is kept)
# Ports: lane N uses dev 5200+10N, e2e dev 5201+10N, preview 5202+10N. The main checkout is lane 0 (5173/5180/4180).
# Lanes link node_modules to the main checkout (scripts/lane-modules.mjs), except @clanfall/*, which link to the
# lane's own workspaces; run npm install in the main checkout only.
# Merge order stays version-ordered: a lane's branch lands on main only after every lower version has landed.
set -euo pipefail
cd "$(dirname "$0")/.."
main_root=$(cd "$(git rev-parse --path-format=absolute --git-common-dir)/.." && pwd)
# Lanes live inside the main checkout (git-ignored by .claude/.gitignore), never in a sibling folder.
lanes_root="$main_root/.claude/worktrees"
cmd="${1:-list}"

slug_of() { echo "$1" | tr '/' '-' ; }

case "$cmd" in
  new)
    branch="${2:?branch required, e.g. feat/v0.4.0-claims}"; base="${3:-main}"
    dir="$lanes_root/$(slug_of "$branch")"
    mkdir -p "$lanes_root"
    if git show-ref --verify --quiet "refs/heads/$branch"; then git worktree add "$dir" "$branch"; else git worktree add -b "$branch" "$dir" "$base"; fi
    # Installed packages are links into the main checkout; @clanfall/* link to this lane's own workspaces.
    [ -e "$dir/node_modules" ] || node scripts/lane-modules.mjs link "$dir" "$main_root"
    # The smallest lane number no other lane holds (removing a lane frees its ports), under a lock so two
    # concurrent `new` calls cannot take the same one.
    lock="$(git rev-parse --git-common-dir)/lane.lock"
    locked=0
    for _ in $(seq 1 50); do if mkdir "$lock" 2>/dev/null; then locked=1; break; fi; sleep 0.2; done
    [ "$locked" = 1 ] || { echo "another tools/lane.sh new holds $lock (remove it if no such run is going)"; exit 1; }
    trap 'rmdir "$lock" 2>/dev/null || true' EXIT
    used=" $(git worktree list --porcelain | awk '/^worktree /{print $2}' | while read -r w; do
      e="$(git -C "$w" rev-parse --absolute-git-dir 2>/dev/null)/lane.env"; [ -f "$e" ] && sed -n 's/^LANE=//p' "$e"; done | tr '\n' ' ')"
    n=1; while [[ "$used" == *" $n "* ]]; do n=$((n + 1)); done
    gitdir=$(git -C "$dir" rev-parse --absolute-git-dir)
    printf 'LANE=%s\nLANE_DEV_PORT=%s\nLANE_E2E_PORT=%s\nLANE_PREVIEW_PORT=%s\n' "$n" $((5200 + 10*n)) $((5201 + 10*n)) $((5202 + 10*n)) > "$gitdir/lane.env"
    echo "lane $n: $dir on $branch"; cat "$gitdir/lane.env"
    ;;
  list)
    git worktree list --porcelain | awk '/^worktree /{print $2}' | while read -r wt; do
      env="$(git -C "$wt" rev-parse --absolute-git-dir)/lane.env"
      ports=$([ -f "$env" ] && tr '\n' ' ' < "$env" || echo "LANE=0 (main checkout: dev 5173, e2e 5180, preview 4180)")
      echo "$wt [$(git -C "$wt" branch --show-current)] $ports"
    done
    ;;
  dev)
    env="$(git rev-parse --absolute-git-dir)/lane.env"
    [ -f "$env" ] || { echo "not inside a lane; use npm run dev in the main checkout"; exit 1; }
    # shellcheck disable=SC1090
    . "$env"
    cd apps/client && exec npx vite --port "$LANE_DEV_PORT" --strictPort --bypass-lock
    ;;
  rm)
    branch="${2:?branch required}"; dir="$lanes_root/$(slug_of "$branch")"
    # Unlink node_modules first (links only, never their targets) so removing the worktree can never delete the
    # main checkout's packages. The guard hook refuses a raw `git worktree remove` for this reason.
    node scripts/lane-modules.mjs unlink "$dir"
    git worktree remove "$dir"
    ;;
  *) echo "usage: tools/lane.sh new <branch> [base] | list | dev | rm <branch>"; exit 2 ;;
esac
