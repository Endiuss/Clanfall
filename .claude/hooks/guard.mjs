#!/usr/bin/env node
// PreToolUse hook (.claude/settings.json): refuses tool calls the harness never allows (rules.mjs): paths in
// the forbidden folders (FORBIDDEN_PATHS), pushing to main, merging PRs, raw git worktree remove.
import { readFileSync } from "node:fs";
import { checkToolUse } from "./rules.mjs";

let input;
try { input = JSON.parse(readFileSync(0, "utf8") || "{}"); } catch { process.exit(0); }
const result = checkToolUse(input.tool_name, input.tool_input ?? {});
if (result.decision === "deny") {
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: result.reason },
  }));
}
