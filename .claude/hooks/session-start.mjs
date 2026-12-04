#!/usr/bin/env node
// SessionStart hook (.claude/settings.json): states the Clanfall working directory to every session, warns loudly
// when a session runs anywhere else, and installs the repo's git hooks (.githooks) when no hooks path is set.
import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { EXPECTED_ROOT, rootStatus, sessionContext } from "./rules.mjs";

let input = {};
try { input = JSON.parse(readFileSync(0, "utf8") || "{}"); } catch { /* no stdin: run by hand */ }
const dir = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();
const expected = process.env.CLANFALL_ROOT || EXPECTED_ROOT;

const git = (args) => {
  try { return execSync(`git ${args}`, { cwd: dir, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch { return ""; }
};
const read = (f) => { const p = join(dir, f); return existsSync(p) ? readFileSync(p, "utf8").trim() : ""; };

let hooksPath = git("config --get core.hooksPath");
// Installs the repo hooks only in the approved checkout and only when no other hooks path is set, so an
// operator's own core.hooksPath is never replaced (npm run hooks:install switches it on purpose).
if (!hooksPath && rootStatus(dir, expected).ok && existsSync(join(dir, ".githooks"))) {
  git("config core.hooksPath .githooks");
  hooksPath = git("config --get core.hooksPath");
}

const { ok, text } = sessionContext({
  dir,
  expected,
  branch: git("rev-parse --abbrev-ref HEAD"),
  gameVersion: read("VERSION"),
  harnessVersion: read("harness/VERSION"),
  hooksPath,
});

const out = { hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: text } };
if (!ok) out.systemMessage = `Clanfall: this session is in ${dir}, not ${expected}. Reopen it in ${expected}.`;
process.stdout.write(JSON.stringify(out));
