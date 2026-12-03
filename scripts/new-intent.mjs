#!/usr/bin/env node
// Creates docs/versions/<version>/intent.md from harness/templates/intent-<kind>.md.
// Usage: node scripts/new-intent.mjs <version> <feature|fix> "<title>" ["<intent sentence>"]
// Never overwrites an existing intent.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const [version, kind, title, intent = ""] = process.argv.slice(2);
if (!/^\d+\.\d+\.\d+$/.test(version ?? "") || !["feature", "fix"].includes(kind) || !title) {
  console.error('usage: new-intent.mjs <version> <feature|fix> "<title>" ["<intent>"]');
  process.exit(1);
}
const dir = `docs/versions/${version}`;
const file = `${dir}/intent.md`;
if (existsSync(file)) {
  console.log(`${file} already exists, kept`);
  process.exit(0);
}
const date = new Date().toISOString().slice(0, 10);
const body = readFileSync(`harness/templates/intent-${kind}.md`, "utf8")
  .replace(/\r\n/g, "\n")
  .replaceAll("{{VERSION}}", version)
  .replaceAll("{{TITLE}}", title)
  .replaceAll("{{DATE}}", date)
  .replaceAll("{{INTENT}}", intent);
mkdirSync(dir, { recursive: true });
writeFileSync(file, body);
console.log(file);
