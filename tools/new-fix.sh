#!/usr/bin/env bash
# Start a bug fix as its own PATCH version with a stated intent (fix template in docs/PLAN.md section 3).
# Usage: tools/new-fix.sh <slug> "<intent: what should happen that does not, in player terms>" [Fix|Tune]
# Creates fix/v0.x.y-<slug> from main and a CHANGELOG section to complete before the PR leaves draft.
set -euo pipefail
slug="${1:?slug required, e.g. starving-renown}"; intent="${2:?intent required}"; kind="${3:-Fix}"
case "$kind" in Fix|Tune) ;; *) echo "kind must be Fix or Tune"; exit 2 ;; esac
git fetch origin main 2>/dev/null || true
git switch main && (git pull --ff-only 2>/dev/null || true)
version=$(node scripts/bump-version.mjs patch "${kind}: ${intent}")
node -e '
const fs = require("fs");
const [v, kind, intent] = process.argv.slice(1);
const head = `## [${v}]`;
const line = `- ${kind}: ${intent}\n`;
const fields = ["Symptom", "Cause", "Change", "Test", "Risk"].map((f) => `  - ${f}: TODO\n`).join("");
const log = fs.readFileSync("CHANGELOG.md", "utf8");
const at = log.indexOf(line, log.indexOf(head));
if (at < 0) { console.error("new-fix: CHANGELOG entry not found"); process.exit(1); }
fs.writeFileSync("CHANGELOG.md", log.slice(0, at + line.length) + fields + log.slice(at + line.length));
' "$version" "$kind" "$intent"
git switch -c "fix/v${version}-${slug}"
node scripts/new-version-docs.mjs "$version" fix "$slug" "$intent"
git add VERSION CHANGELOG.md "docs/versions/${version}" package.json packages/*/package.json apps/*/package.json
git commit -m "chore: start v${version} fix ${slug}" --no-verify
echo "on fix/v${version}-${slug} at v${version}; write docs/versions/${version}/intent.md (questions in its Questions section and in chat), specs.md and plan.md, fill the CHANGELOG TODO fields, then write the failing test first"
