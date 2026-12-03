#!/usr/bin/env node
// Usage: node scripts/bump-version.mjs [--harness] <minor|patch|major> ["changelog line" ...]
// Game (default): writes VERSION, every workspace package.json, and a dated CHANGELOG.md section.
//   Game versioning: 0.MINOR.PATCH until launch. MINOR = one shippable feature, PATCH = one fix or tuning.
// --harness: writes harness/VERSION and a dated harness/CHANGELOG.md section only. Never touches game files.
import { readFileSync, writeFileSync } from "node:fs";

const args = process.argv.slice(2);
const harness = args[0] === "--harness";
if (harness) args.shift();
const kind = args[0];
if (!["major", "minor", "patch"].includes(kind)) {
  console.error("usage: bump-version.mjs [--harness] <major|minor|patch> [notes...]");
  process.exit(1);
}
const versionFile = harness ? "harness/VERSION" : "VERSION";
const changelog = harness ? "harness/CHANGELOG.md" : "CHANGELOG.md";
const [maj, min, pat] = readFileSync(versionFile, "utf8").trim().split(".").map(Number);
const next = kind === "major" ? `${maj + 1}.0.0` : kind === "minor" ? `${maj}.${min + 1}.0` : `${maj}.${min}.${pat + 1}`;

writeFileSync(versionFile, next + "\n");
if (!harness) {
  for (const p of ["package.json", "packages/core/package.json", "apps/client/package.json", "apps/server/package.json"]) {
    const json = JSON.parse(readFileSync(p, "utf8"));
    json.version = next;
    for (const deps of [json.dependencies, json.devDependencies]) if (deps?.["@clanfall/core"]) deps["@clanfall/core"] = next;
    writeFileSync(p, JSON.stringify(json, null, 2) + "\n");
  }
}

const notes = args.slice(1).map((n) => `- ${n}`).join("\n");
const date = new Date().toISOString().slice(0, 10);
const log = readFileSync(changelog, "utf8").replace(/\r\n/g, "\n");
const updated = log.replace("## [Unreleased]\n", `## [Unreleased]\n\n## [${next}] - ${date}\n${notes ? notes + "\n" : ""}`);
writeFileSync(changelog, updated);
console.log(next);
