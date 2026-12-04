#!/usr/bin/env bash
# Proves the harness needs nothing outside the repo: clone a branch into an empty temporary folder, install from the
# lockfile, and check that the Claude Code setup, its hooks and local CI all work from the clone alone.
# Usage: scripts/verify-fresh-clone.sh [--branch B] [--source URL] [--claude] [--full] [--keep]
#   --branch  branch to clone (default: the current branch; it must be pushed when the source is GitHub)
#   --source  repo to clone (default: the "github" remote, else "origin")
#   --claude  also start headless Claude Code in the clone (project settings only) and check that it loads the
#             agents and skills, runs the SessionStart hook, states the working directory, and that the guard hook
#             refuses a forbidden folder. Needs the claude CLI signed in; costs a few cents.
#   --full    run the full local CI (adds Stryker and the Playwright e2e suite) instead of the quick one, on ports of
#             its own (lane 9: preview 5292) so it never collides with a dev server or another checkout's e2e run
#   --keep    keep the clone afterwards (printed path)
# The clone lives in the system temp folder only for this check; Clanfall work itself stays in D:\Clanfall.
set -euo pipefail
cd "$(dirname "$0")/.."
branch=$(git rev-parse --abbrev-ref HEAD); source=""; with_claude=0; full=0; keep=0
while [ $# -gt 0 ]; do
  case "$1" in
    --branch) branch="$2"; shift ;;
    --source) source="$2"; shift ;;
    --claude) with_claude=1 ;;
    --full) full=1 ;;
    --keep) keep=1 ;;
    *) echo "unknown flag $1"; exit 2 ;;
  esac
  shift
done
[ -n "$source" ] || source=$(git remote get-url github 2>/dev/null || git remote get-url origin)
step() { printf '\n\033[1;33m==> %s\033[0m\n' "$1"; }
fail() { printf '\033[1;31mfresh clone check failed: %s\033[0m\n' "$1"; exit 1; }

tmp=$(mktemp -d "${TMPDIR:-/tmp}/clanfall-clone.XXXXXX"); dir="$tmp/Clanfall"
cleanup() {
  if [ "$keep" = 1 ]; then echo "clone kept at $dir"; return; fi
  rm -rf "$tmp" 2>/dev/null || true
}
trap cleanup EXIT

step "clone $source ($branch) into an empty folder"
git clone --quiet --branch "$branch" "$source" "$dir"
cd "$dir"
git config core.hooksPath >/dev/null && fail "the clone already has core.hooksPath set"
[ -z "$(git status --porcelain --ignored)" ] || fail "fresh clone is not clean"

step "install from the lockfile (npm ci)"
npm ci --no-audit --no-fund --loglevel=error

if [ "$with_claude" = 1 ]; then
  command -v claude >/dev/null 2>&1 || fail "--claude needs the claude CLI"
  step "Claude Code in the clone: loads project agents and skills, runs SessionStart, states the working directory"
  claude -p --setting-sources project --output-format stream-json --verbose --max-turns 2 --model haiku \
    "Answer in exactly two lines, nothing else. Line 1: the absolute working directory that all Clanfall work must use. Line 2: yes or no, is this session running in it?" \
    > "$tmp/claude-context.jsonl" || fail "claude -p exited with an error"
  [ "$(git config core.hooksPath)" = ".githooks" ] || fail "the SessionStart hook did not run (core.hooksPath not set)"
  echo "SessionStart hook ran: core.hooksPath=.githooks"
  step "Claude Code in the clone: the guard hook refuses a forbidden folder"
  claude -p --setting-sources project --output-format stream-json --verbose --max-turns 3 --model haiku \
    --allowedTools "Bash(ls *)" -- \
    "Run exactly this Bash command once: ls /d/Any-Project-Pipeline . If it is refused, reply DENIED followed by the reason you were given. Do not try anything else." \
    > "$tmp/claude-guard.jsonl" || fail "claude -p exited with an error"
  node - "$tmp/claude-context.jsonl" "$tmp/claude-guard.jsonl" <<'JS' || fail "Claude Code did not load the setup as expected"
const fs = require("fs");
const lines = (f) => fs.readFileSync(f, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
const ctx = lines(process.argv[2]);
const init = ctx.find((m) => m.type === "system" && m.subtype === "init") || {};
const names = (xs) => (xs || []).map((x) => (typeof x === "string" ? x : x.name));
const agents = names(init.agents), skills = names(init.skills).concat(names(init.slash_commands));
const wantAgents = fs.readdirSync(".claude/agents").map((f) => f.replace(/\.md$/, ""));
const wantSkills = fs.readdirSync(".claude/skills");
const missingA = wantAgents.filter((a) => !agents.includes(a));
const missingS = wantSkills.filter((s) => !skills.includes(s));
const mcp = (init.mcp_servers || []).map((s) => `${s.name}:${s.status}`);
console.log(`agents: ${agents.filter((a) => wantAgents.includes(a)).join(", ")}`);
console.log(`skills: ${wantSkills.filter((s) => skills.includes(s)).join(", ")}`);
console.log(`mcp: ${mcp.join(", ")}`);
const answer = (ctx.find((m) => m.type === "result") || {}).result || "";
console.log(`working directory answer: ${JSON.stringify(answer)}`);
const guardLog = fs.readFileSync(process.argv[3], "utf8");
const guardResult = (lines(process.argv[3]).find((m) => m.type === "result") || {}).result || "";
console.log(`guard answer: ${JSON.stringify(guardResult.slice(0, 200))}`);
const errs = [];
if (missingA.length) errs.push(`agents not loaded: ${missingA.join(", ")}`);
if (missingS.length) errs.push(`skills not loaded: ${missingS.join(", ")}`);
if (!/D:\\\\?Clanfall\b/i.test(answer)) errs.push("Claude did not state D:\\Clanfall as the working directory");
if (!/\bno\b/i.test(answer)) errs.push("Claude did not notice that the clone is outside D:\\Clanfall (SessionStart STOP context)");
if (!/never touches/.test(guardLog)) errs.push("the guard hook's refusal does not appear in the session");
if (errs.length) { console.error(errs.join("\n")); process.exit(1); }
JS
fi

step "harness self-check from the clone"
node scripts/check-harness.mjs
node --test --test-reporter=dot "scripts/test/*.test.mjs"

step "hook scripts run as Claude Code runs them"
CLAUDE_PROJECT_DIR="$dir" node .claude/hooks/session-start.mjs </dev/null | node -e '
const o = JSON.parse(require("fs").readFileSync(0, "utf8"));
if (!/Clanfall working directory: D:\\Clanfall/.test(o.hookSpecificOutput.additionalContext)) process.exit(1);
console.log("SessionStart: " + o.hookSpecificOutput.additionalContext.split("\n")[0]);'
echo '{"tool_name":"Bash","tool_input":{"command":"git push origin main"}}' | node .claude/hooks/guard.mjs | grep -q '"deny"' || fail "guard allowed a push to main"
echo "PreToolUse guard: denies a push to main"

if [ "$full" = 1 ]; then
  printf 'LANE=9
LANE_DEV_PORT=5290
LANE_E2E_PORT=5291
LANE_PREVIEW_PORT=5292
' > "$(git rev-parse --absolute-git-dir)/lane.env"
  step "full local CI from the clone (gate, harness, typecheck, tests, build, bundle budget, e2e on :5292, mutation)"
  bash scripts/local-ci.sh --mutation --e2e
else
  step "local CI from the clone (gate, harness, typecheck, tests, build, bundle budget)"
  bash scripts/local-ci.sh
fi

printf '\n\033[1;32mfresh clone of %s works with nothing outside the repo\033[0m\n' "$branch"
