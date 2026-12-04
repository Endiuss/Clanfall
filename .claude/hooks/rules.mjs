// Rules shared by the Claude Code hooks (.claude/settings.json) and scripts/check-harness.mjs.
// Pure functions only, so scripts/test/hooks.test.mjs can test them with node --test.
import { posix } from "node:path";

// Every Clanfall session, subagent and script works in this folder (or a lane worktree inside it).
// Another machine (CI, a cloud session) sets CLANFALL_ROOT to its own checkout.
export const EXPECTED_ROOT = "D:\\Clanfall";
export const LANES_DIR = ".claude/worktrees";

// Folders Clanfall work must never touch: the old pipeline checkout and the old out-of-repo lanes.
// Matched as a path segment (after / or \), so searching for the names or writing about them stays allowed.
export const FORBIDDEN_PATHS = [
  { pattern: /[\\/]any-project-pipeline\b/i, name: "D:\\Any-Project-Pipeline" },
  { pattern: /[\\/]clanfall-lanes\b/i, name: "D:\\Clanfall-lanes" },
];

/** Normalizes Windows, Git Bash (/d/...) and WSL (/mnt/d/...) paths to "d:/a/b" for comparison. */
export function normalizePath(p) {
  let s = String(p).trim().replace(/\\/g, "/");
  const bash = s.match(/^\/(?:mnt\/)?([a-zA-Z])(\/|$)/);
  if (bash) s = `${bash[1]}:${s.slice(bash[0].length - (bash[2] ? 1 : 0))}`;
  return s.replace(/\/+$/, "").toLowerCase();
}

/** Is dir the expected Clanfall root, or a lane worktree inside it? */
export function rootStatus(dir, expected = EXPECTED_ROOT) {
  const d = normalizePath(dir);
  const e = normalizePath(expected);
  if (d === e) return { ok: true, lane: null };
  const lanePrefix = `${e}/${LANES_DIR}/`;
  if (d.startsWith(lanePrefix)) return { ok: true, lane: d.slice(lanePrefix.length).split("/")[0] };
  return { ok: false, lane: null };
}

/** Is p (absolute, or relative to cwd) inside the Clanfall root, a lane inside it, or one of extraDirs? */
export function writeAllowed(p, { cwd = EXPECTED_ROOT, root = EXPECTED_ROOT, extraDirs = [] } = {}) {
  let s = normalizePath(p);
  if (!/^[a-z]:\//.test(s)) s = `${normalizePath(cwd)}/${s}`;
  const drive = s.slice(0, 2);
  s = drive + posix.normalize(s.slice(2)).replace(/\/+$/, "");
  const inside = (dir) => { const d = normalizePath(dir); return s === d || s.startsWith(`${d}/`); };
  return inside(root) || extraDirs.some(inside);
}

const deny = (reason) => ({ decision: "deny", reason });
export const WRITE_TOOLS = ["Write", "Edit", "MultiEdit", "NotebookEdit"];

// Delegated work goes only to the role subagents in .claude/agents/ (scripts/check-harness.mjs keeps this list equal
// to that folder). Read-only helpers may still search, plan or fetch docs: they cannot edit anything.
export const ROLE_AGENTS = [
  "core-sim", "economy-design", "client-rendering", "asset-pipeline",
  "pvp-backend", "qa-mutation", "release-devops", "review-liaison",
];
export const READ_ONLY_HELPERS = ["Explore", "Plan", "claude-code-guide", "web-fetch"];
export const AGENT_TOOLS = ["Agent", "Task"];

/** A subagent call is allowed only for a role agent (or a read-only helper). No type means general-purpose: denied. */
export function checkAgentUse(input = {}) {
  const type = typeof input.subagent_type === "string" && input.subagent_type ? input.subagent_type : "general-purpose";
  if (ROLE_AGENTS.includes(type) || READ_ONLY_HELPERS.includes(type)) return { decision: "allow", agent: type };
  return deny(`Clanfall work is delegated only to the role agents in .claude/agents/: ${ROLE_AGENTS.join(", ")} ` +
    `(read-only helpers allowed: ${READ_ONLY_HELPERS.join(", ")}). "${type}" is not one of them: pick the role that owns the files ` +
    "(AGENTS.md, Layout) and call it with subagent_type set to that name, with D:\\Clanfall in the prompt.");
}

/**
 * Decides a tool call before it runs. Returns { decision: "allow" } or { decision: "deny", reason }.
 * Covers what the harness never lets an agent do, whatever its permission mode.
 */
export function checkToolUse(toolName, input = {}, ctx = {}) {
  const texts = ["command", "file_path", "path", "notebook_path"]
    .map((k) => input[k])
    .filter((v) => typeof v === "string");
  for (const t of texts) {
    for (const f of FORBIDDEN_PATHS) {
      if (f.pattern.test(t)) {
        return deny(`Clanfall work never touches ${f.name}. Work only in ${EXPECTED_ROOT} (lanes: ${EXPECTED_ROOT}\\${LANES_DIR.replace("/", "\\")}\\, via tools/lane.sh).`);
      }
    }
  }
  if (AGENT_TOOLS.includes(toolName)) return checkAgentUse(input);
  if (toolName === "Workflow") {
    return deny("Multi-agent workflows are off in Clanfall: their agents would bypass the role agents. Delegate each piece with the Agent tool to its role agent in .claude/agents/.");
  }
  if (WRITE_TOOLS.includes(toolName)) {
    const target = input.file_path ?? input.notebook_path;
    if (typeof target === "string" && !writeAllowed(target, ctx)) {
      return deny(`${toolName} outside the Clanfall checkout: ${target}. Write only inside ${ctx.root ?? EXPECTED_ROOT} (or a lane worktree in it); scratch files go in the session's temp directory.`);
    }
    return { decision: "allow" };
  }
  if (toolName !== "Bash" && toolName !== "PowerShell") return { decision: "allow" };
  const cmd = String(input.command ?? "");

  for (const push of cmd.matchAll(/\bgit\s+push\b[^;&|\n]*/g)) {
    if (/(\s|:|\+)(refs\/heads\/)?main(\s|$)/.test(push[0]) || /\s--all\b/.test(push[0])) {
      return deny("Never push to main: push your own branch and open a PR. The human merges.");
    }
  }
  if (/\bgh\s+pr\s+merge\b/.test(cmd) || /\/pulls\/\d+\/merge\b/.test(cmd) || /\bgithub-pr\.mjs\s+merge\b/.test(cmd)) {
    return deny("Agents never merge pull requests: ask the human to merge.");
  }
  if (/\bgit\s+worktree\s+remove\b/.test(cmd)) {
    return deny("Do not run git worktree remove on a lane: it follows the shared node_modules junction and deletes the main checkout's files. Use: bash tools/lane.sh rm <branch>");
  }
  return { decision: "allow" };
}

/** The context every session (and the lead agent handing work to subagents) starts with. */
export function sessionContext({ dir, expected = EXPECTED_ROOT, branch, gameVersion, harnessVersion, hooksPath }) {
  const st = rootStatus(dir, expected);
  const lines = [];
  if (!st.ok) {
    lines.push(
      `STOP: this session runs in ${dir}, but Clanfall work happens only in ${expected}.`,
      `Do not edit, build or commit here. Tell the user and reopen the session in ${expected}.`,
      "",
    );
  }
  lines.push(
    `Clanfall working directory: ${expected}${st.lane ? ` (this session is lane worktree "${st.lane}" inside it)` : ""}.`,
    `Every subagent you start works in that same folder: state it in its prompt. Never use D:\\Any-Project-Pipeline or D:\\Clanfall-lanes.`,
    `Branch: ${branch || "unknown"}. Game VERSION ${gameVersion || "?"}, harness ${harnessVersion || "?"}.`,
    `Git hooks: ${hooksPath === ".githooks" ? "installed (.githooks)" : "NOT installed: run npm run hooks:install"}.`,
    "Read AGENTS.md, then your role's skill in .claude/skills/. Role subagents are in .claude/agents/.",
  );
  return { ok: st.ok, text: lines.join("\n") };
}
