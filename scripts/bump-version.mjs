#!/usr/bin/env node
// Usage: node scripts/bump-version.mjs <minor|patch|major> ["changelog line" ...]
// Writes VERSION, every workspace package.json, and moves CHANGELOG "Unreleased" into a dated section.
// Game versioning: 0.MINOR.PATCH until launch. MINOR = one shippable feature, PATCH = fix/tuning.
import { readFileSync, writeFileSync } from "node:fs";

const kind = process.argv[2];
if (!["major", "minor", "patch"].includes(kind)) {
  console.error("usage: bump-version.mjs <major|minor|patch> [notes...]");
  process.exit(1);
}
const [maj, min, pat] = readFileSync("VERSION", "utf8").trim().split(".").map(Number);
const next = kind === "major" ? `${maj + 1}.0.0` : kind === "minor" ? `${maj}.${min + 1}.0` : `${maj}.${min}.${pat + 1}`;

writeFileSync("VERSION", next + "\n");
for (const p of ["package.json", "packages/core/package.json", "apps/client/package.json", "apps/server/package.json"]) {
  const json = JSON.parse(readFileSync(p, "utf8"));
  json.version = next;
  for (const deps of [json.dependencies, json.devDependencies]) if (deps?.["@clanfall/core"]) deps["@clanfall/core"] = next;
  writeFileSync(p, JSON.stringify(json, null, 2) + "\n");
}

const notes = process.argv.slice(3).map((n) => `- ${n}`).join("\n");
const date = new Date().toISOString().slice(0, 10);
const log = readFileSync("CHANGELOG.md", "utf8");
const updated = log.replace("## [Unreleased]\n", `## [Unreleased]\n\n## [${next}] - ${date}\n${notes ? notes + "\n" : ""}`);
writeFileSync("CHANGELOG.md", updated);
console.log(next);
