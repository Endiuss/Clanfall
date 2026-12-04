#!/usr/bin/env node
// Harness self-check: the Claude Code setup in this repo is complete and self-contained.
// - .claude/settings.json parses, and every hook script it runs exists in the repo;
// - every MCP server it enables is defined in .mcp.json;
// - every skill in .claude/skills/<name>/SKILL.md is named after its folder;
// - every agent in .claude/agents/<name>.md is named after its file, has a description, and preloads only skills that exist;
// - CLAUDE.md and AGENTS.md state the working directory D:\Clanfall;
// - no script, hook or settings file (other than the rules and the checks of them) points at a folder outside the repo that Clanfall must never use;
// - shell scripts and git hooks use LF line endings (CRLF breaks bash on Windows).
// Runs in local CI (scripts/local-ci.sh) and in scripts/verify-fresh-clone.sh.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { EXPECTED_ROOT, FORBIDDEN_PATHS, ROLE_AGENTS } from "../.claude/hooks/rules.mjs";

const errors = [];
const err = (m) => errors.push(m);
const read = (f) => readFileSync(f, "utf8");
const frontmatter = (text) => {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return null;
  const fm = {};
  let list = null;
  for (const line of m[1].split(/\r?\n/)) {
    const item = line.match(/^\s+-\s+(.+)$/);
    if (item && list) { fm[list].push(item[1].trim()); continue; }
    const kv = line.match(/^([\w-]+):\s*(.*)$/);
    if (kv) { list = kv[2] === "" ? kv[1] : null; fm[kv[1]] = kv[2] === "" ? [] : kv[2].trim(); }
  }
  return fm;
};

// Settings and hooks.
let settings = {};
try { settings = JSON.parse(read(".claude/settings.json")); } catch (e) { err(`.claude/settings.json does not parse: ${e.message}`); }
for (const [event, groups] of Object.entries(settings.hooks ?? {})) {
  for (const g of groups) for (const h of g.hooks ?? []) {
    const files = [...String(h.command).matchAll(/\$CLAUDE_PROJECT_DIR\/([^"'\s]+)/g)].map((m) => m[1]);
    if (!files.length) err(`${event} hook "${h.command}" does not run a file inside the repo ($CLAUDE_PROJECT_DIR/...)`);
    for (const f of files) if (!existsSync(f)) err(`${event} hook runs ${f}, which is not in the repo`);
  }
}
if (!settings.hooks?.SessionStart) err(".claude/settings.json has no SessionStart hook (it states the working directory)");
if (!settings.hooks?.PreToolUse) err(".claude/settings.json has no PreToolUse hook (the path and push guard)");

let mcp = {};
try { mcp = JSON.parse(read(".mcp.json")).mcpServers ?? {}; } catch (e) { err(`.mcp.json does not parse: ${e.message}`); }
for (const s of settings.enabledMcpjsonServers ?? []) if (!mcp[s]) err(`settings enable MCP server "${s}", which .mcp.json does not define`);
for (const [name, s] of Object.entries(mcp)) {
  for (const a of s.args ?? []) if (/^node_modules\//.test(a) && !existsSync(a) && existsSync("node_modules")) err(`MCP server "${name}" runs ${a}, which npm install did not provide`);
}

// Skills and agents.
const skills = existsSync(".claude/skills") ? readdirSync(".claude/skills", { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name) : [];
if (!skills.length) err("no skills in .claude/skills/");
for (const s of skills) {
  const f = `.claude/skills/${s}/SKILL.md`;
  if (!existsSync(f)) { err(`${f} is missing`); continue; }
  const fm = frontmatter(read(f));
  if (!fm || fm.name !== s) err(`${f}: frontmatter name must be "${s}"`);
  if (!fm?.description) err(`${f}: no description`);
}
const agents = existsSync(".claude/agents") ? readdirSync(".claude/agents").filter((f) => f.endsWith(".md")) : [];
if (!agents.length) err("no agents in .claude/agents/");
for (const a of agents) {
  const f = `.claude/agents/${a}`;
  const text = read(f);
  const fm = frontmatter(text);
  const name = a.replace(/\.md$/, "");
  if (!fm || fm.name !== name) { err(`${f}: frontmatter name must be "${name}"`); continue; }
  if (!fm.description) err(`${f}: no description`);
  for (const s of Array.isArray(fm.skills) ? fm.skills : []) if (!skills.includes(s)) err(`${f}: preloads skill "${s}", which is not in .claude/skills/`);
  if (!text.includes(EXPECTED_ROOT)) err(`${f}: does not state the working directory ${EXPECTED_ROOT}`);
}

// The guard's role list (only these may take delegated work) is exactly the agents folder.
const agentNames = agents.map((a) => a.replace(/.md$/, "")).sort();
if (JSON.stringify([...ROLE_AGENTS].sort()) !== JSON.stringify(agentNames)) err(`ROLE_AGENTS in .claude/hooks/rules.mjs (${ROLE_AGENTS.join(", ")}) must equal .claude/agents/ (${agentNames.join(", ")})`);
const matcher = (settings.hooks?.PreToolUse ?? []).map((g) => g.matcher ?? "").join("|");
for (const t of ["Agent", "Task", "Workflow"]) if (!matcher.split("|").includes(t)) err(`the PreToolUse guard does not cover the ${t} tool, so delegation is not checked`);

// Working directory stated where every session and agent reads it.
for (const f of ["CLAUDE.md", "AGENTS.md"]) if (!read(f).includes(EXPECTED_ROOT)) err(`${f} does not state the working directory ${EXPECTED_ROOT}`);

// Nothing executable points at a forbidden folder. Docs may name them (to forbid them); code may not use them.
const executable = [
  ...["scripts", "tools", ".githooks", ".claude/hooks"].flatMap((d) => existsSync(d)
    ? readdirSync(d).filter((f) => /\.(sh|mjs|js)$/.test(f) || d === ".githooks").map((f) => join(d, f).replace(/\\/g, "/"))
    : []),
  ".claude/settings.json", ".mcp.json", "Makefile",
].filter((f) => existsSync(f) && ![".claude/hooks/rules.mjs", "scripts/check-harness.mjs", "scripts/verify-fresh-clone.sh"].includes(f));
for (const f of executable) {
  const text = read(f);
  for (const p of FORBIDDEN_PATHS) if (p.pattern.test(text)) err(`${f} uses ${p.name}; Clanfall work stays in ${EXPECTED_ROOT}`);
}
for (const f of executable.filter((f) => f.endsWith(".sh") || f.startsWith(".githooks/"))) {
  if (read(f).includes("\r\n")) err(`${f} has CRLF line endings; bash needs LF`);
}

if (errors.length) {
  console.error(`harness check failed:\n  - ${errors.join("\n  - ")}`);
  process.exit(1);
}
console.log(`harness ok: ${skills.length} skills, ${agents.length} agents, ${Object.keys(settings.hooks).length} hook events, working directory ${EXPECTED_ROOT}`);
