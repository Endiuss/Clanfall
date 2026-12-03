#!/usr/bin/env node
// Gate: a feature branch must bump VERSION above the base branch and document it in CHANGELOG.md.
// Every package.json must agree with VERSION. Base defaults to origin/main, then main.
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";

const sh = (c) => execSync(c, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
const parse = (v) => v.trim().split(".").map(Number);
const gt = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];

const version = readFileSync("VERSION", "utf8").trim();
if (!/^\d+\.\d+\.\d+$/.test(version)) fail(`VERSION "${version}" is not MAJOR.MINOR.PATCH`);

for (const p of ["package.json", "packages/core/package.json", "apps/client/package.json", "apps/server/package.json"]) {
  const v = JSON.parse(readFileSync(p, "utf8")).version;
  if (v !== version) fail(`${p} has version ${v}, VERSION says ${version}. Run npm run version:bump.`);
}

let branch = "";
try { branch = sh("git rev-parse --abbrev-ref HEAD"); } catch { /* not a repo */ }
if (branch && branch !== "main" && !branch.startsWith("release/")) {
  let base = null;
  for (const ref of ["origin/main", "main"]) {
    try { base = sh(`git show ${ref}:VERSION`); break; } catch { /* try next */ }
  }
  if (base !== null && gt(parse(version), parse(base)) <= 0) fail(`branch ${branch} must bump VERSION above main (${base.trim()}); run npm run version:bump -- minor "what changed"`);
  if (!readFileSync("CHANGELOG.md", "utf8").includes(`## [${version}]`)) fail(`CHANGELOG.md has no "## [${version}]" section`);
}
console.log(`version ${version} ok`);

function fail(msg) {
  console.error(`version check failed: ${msg}`);
  process.exit(1);
}
