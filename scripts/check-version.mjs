#!/usr/bin/env node
// Version gate. Game and harness are versioned separately (harness/README.md):
// - every package.json must agree with VERSION;
// - a branch changes either game paths or harness paths (harness/paths.txt), never both;
// - a game change bumps VERSION above main and has a "## [x.y.z]" section in CHANGELOG.md;
// - a harness change leaves VERSION alone, bumps harness/VERSION above main and documents it in harness/CHANGELOG.md.
// Base: origin/main, or local main when it is ahead of origin/main.
import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { isHarnessPath, loadHarnessPatterns } from "./harness-paths.mjs";

const sh = (c) => execSync(c, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
const parse = (v) => v.trim().split(".").map(Number);
const gt = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
const semver = /^\d+\.\d+\.\d+$/;

const version = readFileSync("VERSION", "utf8").trim();
if (!semver.test(version)) fail(`VERSION "${version}" is not MAJOR.MINOR.PATCH`);
const harnessVersion = existsSync("harness/VERSION") ? readFileSync("harness/VERSION", "utf8").trim() : "0.0.0";
if (!semver.test(harnessVersion)) fail(`harness/VERSION "${harnessVersion}" is not MAJOR.MINOR.PATCH`);

for (const p of ["package.json", "packages/core/package.json", "apps/client/package.json", "apps/server/package.json"]) {
  const v = JSON.parse(readFileSync(p, "utf8")).version;
  if (v !== version) fail(`${p} has version ${v}, VERSION says ${version}. Run npm run version:bump.`);
}

let branch = "";
try { branch = sh("git rev-parse --abbrev-ref HEAD"); } catch { /* not a repo */ }
if (branch && branch !== "main" && !branch.startsWith("release/")) {
  // Base: origin/main, or local main when it already contains origin/main (landed but not yet pushed).
  const exists = (ref) => { try { sh(`git rev-parse --verify ${ref}`); return true; } catch { return false; } };
  let baseRef = exists("origin/main") ? "origin/main" : exists("main") ? "main" : null;
  if (baseRef === "origin/main" && exists("main")) {
    try { sh("git merge-base --is-ancestor origin/main main"); baseRef = "main"; } catch { /* main is behind or diverged */ }
  }
  if (baseRef) {
    const show = (file, fallback) => { try { return sh(`git show ${baseRef}:${file}`); } catch { return fallback; } };
    const baseGame = show("VERSION", "0.0.0").trim();
    const baseHarness = show("harness/VERSION", "0.0.0").trim();
    const mergeBase = sh(`git merge-base ${baseRef} HEAD`);
    const changed = [...new Set([
      ...sh(`git diff --name-only ${mergeBase}`).split("\n"),
      ...sh("git ls-files --others --exclude-standard").split("\n"),
    ])].filter(Boolean);
    const patterns = loadHarnessPatterns();
    const harnessFiles = changed.filter((f) => isHarnessPath(f, patterns));
    const gameFiles = changed.filter((f) => !isHarnessPath(f, patterns));
    const isHarnessBranch = branch.startsWith("harness/");

    if (harnessFiles.length && gameFiles.length) {
      fail(`branch ${branch} mixes game and harness changes; split them (harness files go on a harness/<slug> branch, tools/new-harness.sh).\n  harness: ${harnessFiles.join(", ")}\n  game: ${gameFiles.join(", ")}`);
    }
    if (isHarnessBranch && gameFiles.length) fail(`harness branch ${branch} changes game files: ${gameFiles.join(", ")}`);
    if (!isHarnessBranch && harnessFiles.length) fail(`game branch ${branch} changes harness files (${harnessFiles.join(", ")}); use a harness/<slug> branch`);

    if (isHarnessBranch) {
      if (version !== baseGame) fail(`harness branch ${branch} must not change the game VERSION (${baseGame} -> ${version})`);
      if (gt(parse(harnessVersion), parse(baseHarness)) <= 0) fail(`harness branch ${branch} must bump harness/VERSION above main (${baseHarness}); run tools/new-harness.sh`);
      if (!readFileSync("harness/CHANGELOG.md", "utf8").includes(`## [${harnessVersion}]`)) fail(`harness/CHANGELOG.md has no "## [${harnessVersion}]" section`);
    } else if (gameFiles.length || version !== baseGame) {
      if (gt(parse(version), parse(baseGame)) <= 0) fail(`branch ${branch} must bump VERSION above main (${baseGame}); run npm run version:bump -- minor "what changed"`);
      if (!readFileSync("CHANGELOG.md", "utf8").includes(`## [${version}]`)) fail(`CHANGELOG.md has no "## [${version}]" section`);
      checkIntent(version, gameFiles);
    }
  }
}

// There is no game version without an intent: docs/versions/<version>/intent.md, dated, naming its version.
// Every version that touches the game updates docs/wiki/, or its intent says "- Wiki impact: none, because <reason>".
function checkIntent(v, gameFiles) {
  const file = `docs/versions/${v}/intent.md`;
  if (!existsSync(file)) fail(`${file} is missing: there is no version without an intent (scripts/new-intent.mjs creates it)`);
  const text = readFileSync(file, "utf8");
  if (!new RegExp(`^- Version: ${v.replaceAll(".", "\\.")}\\s*$`, "m").test(text)) fail(`${file} has no "- Version: ${v}" line`);
  if (!/^- Date: \d{4}-\d{2}-\d{2}\s*$/m.test(text)) fail(`${file} has no "- Date: YYYY-MM-DD" line`);
  if (!/^- Status: (draft|questions-open|agreed|shipped)\s*$/m.test(text)) fail(`${file} has no valid "- Status:" line`);
  if (!/^## Wiki impact\s*$/m.test(text)) fail(`${file} has no "## Wiki impact" section`);
  const wikiChanged = gameFiles.some((f) => f.startsWith("docs/wiki/"));
  const noImpact = /^- Wiki impact: none, because \S.{5,}$/m.test(text);
  if (!wikiChanged && !noImpact) {
    fail(`v${v} changes the game but not docs/wiki/. Update the wiki (catalog + npm run wiki) or add "- Wiki impact: none, because <reason>" to ${file}`);
  }
}
console.log(`version ${version} ok (harness ${harnessVersion})`);

function fail(msg) {
  console.error(`version check failed: ${msg}`);
  process.exit(1);
}
