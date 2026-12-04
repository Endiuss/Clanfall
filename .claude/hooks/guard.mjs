#!/usr/bin/env node
// PreToolUse hook (.claude/settings.json): refuses tool calls the harness never allows (rules.mjs): paths in
// the forbidden folders (FORBIDDEN_PATHS), pushing to main, merging PRs, raw git worktree remove, and delegating
// to any subagent other than the role agents. Every delegation, allowed or refused, is logged to
// reports/agents.log (one JSON line each; `node scripts/agent-log.mjs` prints it).
import { appendFileSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { AGENT_TOOLS, checkToolUse } from "./rules.mjs";

let input;
try { input = JSON.parse(readFileSync(0, "utf8") || "{}"); } catch { process.exit(0); }
const toolInput = input.tool_input ?? {};
const result = checkToolUse(input.tool_name, toolInput);

if (AGENT_TOOLS.includes(input.tool_name) || input.tool_name === "Workflow") {
  try {
    const dir = join(process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd(), "reports");
    mkdirSync(dir, { recursive: true });
    appendFileSync(join(dir, "agents.log"), JSON.stringify({
      time: new Date().toISOString(),
      session: input.session_id ?? null,
      caller: input.agent_type ?? "main",
      tool: input.tool_name,
      agent: input.tool_name === "Workflow" ? "workflow" : (toolInput.subagent_type || "general-purpose"),
      decision: result.decision,
      description: toolInput.description ?? null,
    }) + "\n");
  } catch { /* logging never blocks work */ }
}

if (result.decision === "deny") {
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: result.reason },
  }));
}
