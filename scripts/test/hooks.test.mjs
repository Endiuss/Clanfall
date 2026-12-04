// Harness tests (node --test, run by scripts/local-ci.sh): the Claude Code hook rules in .claude/hooks/rules.mjs.
import { strict as assert } from "node:assert";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { checkToolUse, normalizePath, rootStatus, sessionContext, writeAllowed } from "../../.claude/hooks/rules.mjs";

test("normalizePath folds Windows, Git Bash and WSL spellings", () => {
  for (const p of ["D:\\Clanfall", "d:/Clanfall/", "/d/Clanfall", "/mnt/d/Clanfall"]) assert.equal(normalizePath(p), "d:/clanfall");
});

test("rootStatus accepts the root and lane worktrees inside it, nothing else", () => {
  assert.deepEqual(rootStatus("D:\\Clanfall"), { ok: true, lane: null });
  assert.deepEqual(rootStatus("/d/Clanfall/.claude/worktrees/harness-x/apps"), { ok: true, lane: "harness-x" });
  for (const d of ["D:\\Any-Project-Pipeline", "D:\\Clanfall-lanes\\feat", "D:\\Clanfall2", "C:\\tmp\\Clanfall"]) assert.equal(rootStatus(d).ok, false);
  assert.equal(rootStatus("C:/tmp/clone", "C:\\tmp\\clone").ok, true);
});

test("guard denies forbidden folders in any path-taking tool", () => {
  assert.equal(checkToolUse("Read", { file_path: "D:\\Any-Project-Pipeline\\README.md" }).decision, "deny");
  assert.equal(checkToolUse("Bash", { command: "cd /d/Any-Project-Pipeline && ls" }).decision, "deny");
  assert.equal(checkToolUse("Bash", { command: "git worktree add ../Clanfall-lanes/x" }).decision, "deny");
  assert.equal(checkToolUse("Write", { file_path: "D:/Clanfall-lanes/a.ts" }).decision, "deny");
  assert.equal(checkToolUse("Grep", { pattern: "Any-Project-Pipeline", path: "D:\\Clanfall" }).decision, "allow");
});

test("guard denies pushing to main and merging", () => {
  for (const command of ["git push origin main", "git push github HEAD:main", "git push origin HEAD:refs/heads/main", "git push origin refs/heads/main", "git push -f origin +main", "git push --all", "gh pr merge 3 --squash", "node scripts/github-pr.mjs merge 3", "curl -X PUT https://api.github.com/repos/a/b/pulls/1/merge"]) {
    assert.equal(checkToolUse("Bash", { command }).decision, "deny", command);
  }
  for (const command of ["git push -u github harness/claude-setup", "git push origin feat/v0.10.0-main-menu", "git log main..HEAD"]) {
    assert.equal(checkToolUse("Bash", { command }).decision, "allow", command);
  }
});

test("file writes stay inside the checkout, its lanes, or the allowed extra dirs", () => {
  const ctx = { cwd: "D:\\Clanfall", root: "D:\\Clanfall", extraDirs: ["C:\\Users\\me\\AppData\\Local\\Temp"] };
  for (const file_path of ["D:\\Clanfall\\apps\\a.ts", "apps/b.ts", "/d/Clanfall/.claude/worktrees/x/c.ts", "C:/Users/me/AppData/Local/Temp/s/n.md"]) {
    assert.equal(checkToolUse("Write", { file_path }, ctx).decision, "allow", file_path);
  }
  for (const file_path of ["D:/Scratch/probe.txt", "../Clanfall2/x.ts", "D:\\Clanfall\\..\\Other\\y.ts", "D:/Clanfallx/z.ts"]) {
    assert.equal(checkToolUse("Edit", { file_path }, ctx).decision, "deny", file_path);
  }
  assert.equal(checkToolUse("NotebookEdit", { notebook_path: "E:/n.ipynb" }, ctx).decision, "deny");
  assert.equal(checkToolUse("Read", { file_path: "E:/docs/readme.md" }, ctx).decision, "allow");
  assert.equal(writeAllowed("x.ts", { cwd: "/d/Clanfall/.claude/worktrees/lane", root: "D:\\Clanfall" }), true);
});

test("guard sends lane removal through tools/lane.sh", () => {
  assert.equal(checkToolUse("Bash", { command: "git worktree remove .claude/worktrees/x" }).decision, "deny");
  assert.equal(checkToolUse("Bash", { command: "bash tools/lane.sh rm feat/v0.11.0-x" }).decision, "allow");
});

test("session context states the working directory, and stops a session elsewhere", () => {
  const good = sessionContext({ dir: "D:\\Clanfall", branch: "main", gameVersion: "0.9.0", harnessVersion: "1.7.0", hooksPath: ".githooks" });
  assert.equal(good.ok, true);
  assert.match(good.text, /Clanfall working directory: D:\\Clanfall\./);
  const bad = sessionContext({ dir: "D:\\Any-Project-Pipeline", hooksPath: "" });
  assert.equal(bad.ok, false);
  assert.match(bad.text, /^STOP/);
  assert.match(bad.text, /NOT installed/);
});

test("guard.mjs speaks the PreToolUse hook protocol", () => {
  const run = (input) => execFileSync(process.execPath, [".claude/hooks/guard.mjs"], { input: JSON.stringify(input), encoding: "utf8" });
  const denied = JSON.parse(run({ tool_name: "Bash", tool_input: { command: "git push origin main" } }));
  assert.equal(denied.hookSpecificOutput.permissionDecision, "deny");
  assert.equal(run({ tool_name: "Bash", tool_input: { command: "npm test" } }), "");
});

test("session-start.mjs speaks the SessionStart hook protocol", () => {
  const out = execFileSync(process.execPath, [".claude/hooks/session-start.mjs"], {
    input: JSON.stringify({ cwd: process.cwd(), hook_event_name: "SessionStart" }),
    encoding: "utf8",
    env: { ...process.env, CLAUDE_PROJECT_DIR: process.cwd(), CLANFALL_ROOT: process.cwd() },
  });
  const json = JSON.parse(out);
  assert.equal(json.hookSpecificOutput.hookEventName, "SessionStart");
  assert.match(json.hookSpecificOutput.additionalContext, /Clanfall working directory/);
});

test("delegation goes only to the role agents (or read-only helpers)", () => {
  for (const subagent_type of ["core-sim", "client-rendering", "qa-mutation", "review-liaison", "Explore"]) {
    assert.equal(checkToolUse("Agent", { subagent_type, prompt: "x" }).decision, "allow", subagent_type);
  }
  for (const subagent_type of ["general-purpose", "claude", "fork", "pstack:poteto-agent", undefined]) {
    const r = checkToolUse("Agent", { subagent_type, prompt: "x" });
    assert.equal(r.decision, "deny", String(subagent_type));
    assert.match(r.reason, /core-sim, economy-design/);
  }
  assert.equal(checkToolUse("Task", { subagent_type: "general-purpose" }).decision, "deny");
  assert.equal(checkToolUse("Workflow", { script: "agent('x')" }).decision, "deny");
});

test("guard.mjs logs every delegation to reports/agents.log", () => {
  const dir = mkdtempSync(join(tmpdir(), "agent-log-"));
  try {
    const run = (input) => execFileSync(process.execPath, [".claude/hooks/guard.mjs"], {
      input: JSON.stringify(input), encoding: "utf8", env: { ...process.env, CLAUDE_PROJECT_DIR: dir },
    });
    run({ session_id: "s1", tool_name: "Agent", tool_input: { subagent_type: "core-sim", description: "rules" } });
    assert.match(run({ session_id: "s1", tool_name: "Agent", tool_input: { description: "anything" } }), /"deny"/);
    const rows = readFileSync(join(dir, "reports", "agents.log"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
    assert.deepEqual(rows.map((r) => [r.agent, r.decision]), [["core-sim", "allow"], ["general-purpose", "deny"]]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
