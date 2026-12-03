#!/usr/bin/env node
// Creates the three documents every game version has, in docs/versions/<version>/:
//   intent.md (what and why, with the producer's questions), specs.md (how), plan.md (the work, derived from both).
// Usage: node scripts/new-version-docs.mjs <version> <feature|fix> "<title>" ["<intent sentence>"]
// Templates: harness/templates/intent-<kind>.md, specs.md, plan.md. Existing files (drafts) are kept.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const [version, kind, title, intent = ""] = process.argv.slice(2);
if (!/^\d+\.\d+\.\d+$/.test(version ?? "") || !["feature", "fix"].includes(kind) || !title) {
  console.error('usage: new-version-docs.mjs <version> <feature|fix> "<title>" ["<intent>"]');
  process.exit(1);
}
const dir = `docs/versions/${version}`;
const date = new Date().toISOString().slice(0, 10);
mkdirSync(dir, { recursive: true });
for (const [file, template] of [["intent.md", `intent-${kind}.md`], ["specs.md", "specs.md"], ["plan.md", "plan.md"]]) {
  const path = `${dir}/${file}`;
  if (existsSync(path)) { console.log(`${path} kept`); continue; }
  const body = readFileSync(`harness/templates/${template}`, "utf8")
    .replace(/\r\n/g, "\n")
    .replaceAll("{{VERSION}}", version)
    .replaceAll("{{TITLE}}", title)
    .replaceAll("{{DATE}}", date)
    .replaceAll("{{INTENT}}", intent);
  writeFileSync(path, body);
  console.log(path);
}
