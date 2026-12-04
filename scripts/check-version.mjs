#!/usr/bin/env node
// Version gate. Game and harness are versioned separately (harness/README.md):
// - every package.json must agree with VERSION;
// - a branch changes either game paths or harness paths (harness/paths.txt), never both;
// - a game change bumps VERSION above main and has a "## [x.y.z]" section in CHANGELOG.md;
// - a harness change leaves VERSION alone, bumps harness/VERSION above main and documents it in harness/CHANGELOG.md.
// Base: main or the release/* branch the current branch stacks on (findBase), local or remote.
import { execFileSync, execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { isHarnessPath, loadHarnessPatterns } from "./harness-paths.mjs";

const sh = (c) => execSync(c, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
// Ref names go to git as arguments, never through a shell (a branch name may hold $, ( or ;).
const git = (...args) => execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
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
  const baseRef = findBase(branch);
  if (baseRef) {
    const show = (file, fallback) => { try { return git("show", `${baseRef}:${file}`); } catch { return fallback; } };
    const baseGame = show("VERSION", "0.0.0").trim();
    const baseHarness = show("harness/VERSION", "0.0.0").trim();
    const mergeBase = git("merge-base", baseRef, "HEAD");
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

// There is no game version without its three documents in docs/versions/<version>/: intent.md (what and why,
// with the producer's questions), specs.md (how) and plan.md (the work, derived from both). All are dated and
// name their version. Code (any game file outside docs/ other than the version files) may change only when the
// intent and specs are agreed and the plan is ready. A version with code changes updates docs/wiki/, or its
// intent says "- Wiki impact: none, because <reason>".
function checkIntent(v, gameFiles) {
  const dir = `docs/versions/${v}`;
  const docs = {
    intent: { statuses: ["draft", "questions-open", "agreed", "shipped"], ready: ["agreed", "shipped"] },
    specs: { statuses: ["draft", "agreed", "shipped"], ready: ["agreed", "shipped"] },
    plan: { statuses: ["draft", "ready", "done", "shipped"], ready: ["ready", "done", "shipped"] },
  };
  const status = {};
  for (const [name, rule] of Object.entries(docs)) {
    const file = `${dir}/${name}.md`;
    if (!existsSync(file)) fail(`${file} is missing: every version has intent.md, specs.md and plan.md (scripts/new-version-docs.mjs creates them)`);
    const text = readFileSync(file, "utf8");
    if (!new RegExp(`^- Version: ${v.replaceAll(".", "\\.")}\\s*$`, "m").test(text)) fail(`${file} has no "- Version: ${v}" line`);
    if (!/^- Date: \d{4}-\d{2}-\d{2}\s*$/m.test(text)) fail(`${file} has no "- Date: YYYY-MM-DD" line`);
    const m = text.match(/^- Status: ([a-z-]+)\s*$/m);
    if (!m || !rule.statuses.includes(m[1])) fail(`${file} has no valid "- Status:" line (${rule.statuses.join(", ")})`);
    status[name] = { value: m[1], ready: rule.ready.includes(m[1]), text };
  }
  if (!/^## Wiki impact\s*$/m.test(status.intent.text)) fail(`${dir}/intent.md has no "## Wiki impact" section`);

  const versionFiles = /^(VERSION|CHANGELOG\.md|package-lock\.json|(packages|apps)\/[^/]+\/package\.json|package\.json)$/;
  const code = gameFiles.filter((f) => !f.startsWith("docs/") && !versionFiles.test(f));
  if (code.length) {
    const notReady = Object.entries(status).filter(([, st]) => !st.ready).map(([n, st]) => `${n}.md is ${st.value}`);
    if (notReady.length) fail(`v${v} changes code (${code.slice(0, 5).join(", ")}${code.length > 5 ? ", ..." : ""}) before its plan is ready: ${notReady.join(", ")}. Order: intent (questions answered) -> specs -> plan -> code.`);
    if (/\| OPEN \|/.test(status.intent.text)) fail(`${dir}/intent.md still has OPEN questions`);
    const wikiChanged = gameFiles.some((f) => f.startsWith("docs/wiki/"));
    const noImpact = /^- Wiki impact: none, because \S.{5,}$/m.test(status.intent.text);
    if (!wikiChanged && !noImpact) fail(`v${v} changes the game but not docs/wiki/. Update the wiki (catalog + npm run wiki) or add "- Wiki impact: none, because <reason>" to ${dir}/intent.md`);
  }
}
console.log(`version ${version} ok (harness ${harnessVersion})`);

// The branch this one will merge into: among main and release/* (local and every remote), the one sharing the
// most history with HEAD. That is main normally, and release/vX.Y.Z for work stacked on an unmerged release PR
// (a fresh clone of GitHub while main still holds only the first commit). Ties go to main.
function findBase(current) {
  const refs = sh("git for-each-ref --format=%(refname:short) refs/heads refs/remotes")
    .split("\n")
    .filter((r) => r && r !== current && /^(?:[^/]+\/)?(?:main|release\/.+)$/.test(r) && !r.endsWith("/HEAD"));
  let best = null;
  for (const ref of refs.sort((a, b) => Number(!a.endsWith("main")) - Number(!b.endsWith("main")))) {
    let mb;
    try { mb = git("merge-base", ref, "HEAD"); } catch { continue; }
    if (!best) { best = { ref, mb }; continue; }
    if (mb === best.mb) continue;
    try { git("merge-base", "--is-ancestor", best.mb, mb); best = { ref, mb }; } catch { /* not newer */ }
  }
  return best?.ref ?? null;
}

function fail(msg) {
  console.error(`version check failed: ${msg}`);
  process.exit(1);
}
