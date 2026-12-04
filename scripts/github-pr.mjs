#!/usr/bin/env node
// GitHub pull requests without the gh CLI: the REST/GraphQL API with the token in GH_TOKEN or GITHUB_TOKEN, or else
// the GitHub credential git already stores (git credential fill). tools/pr-draft.sh and pr-ready.sh fall back to it.
//   node scripts/github-pr.mjs create --base main --title "..." --body-file body.md [--draft] [--assignee login]
//   node scripts/github-pr.mjs ready [--number N]     (default: the open PR of the current branch)
//   node scripts/github-pr.mjs view [--number N]
// There is no merge command on purpose: the human merges.
import { execFileSync, execSync } from "node:child_process";
import { readFileSync } from "node:fs";

const [cmd, ...rest] = process.argv.slice(2);
const opts = {};
for (let i = 0; i < rest.length; i++) {
  const k = rest[i].replace(/^--/, "");
  if (["draft"].includes(k)) opts[k] = true; else opts[k] = rest[++i];
}
const sh = (c) => execSync(c, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();

function remoteUrl() {
  for (const r of ["github", "origin"]) {
    try { const u = sh(`git remote get-url ${r}`); if (/github\.com/.test(u)) return { remote: r, url: u }; } catch { /* next */ }
  }
  throw new Error("no git remote points at github.com (add one: git remote add github https://github.com/<owner>/<repo>.git)");
}
function token() {
  if (process.env.GH_TOKEN || process.env.GITHUB_TOKEN) return process.env.GH_TOKEN || process.env.GITHUB_TOKEN;
  let out = "";
  try {
    // No terminal prompt, and a bound on helpers that open their own dialog.
    out = execFileSync("git", ["credential", "fill"], {
      input: "protocol=https\nhost=github.com\n\n", encoding: "utf8", timeout: 15000,
      stdio: ["pipe", "pipe", "ignore"], env: { ...process.env, GIT_TERMINAL_PROMPT: "0" },
    });
  } catch { /* no usable credential: reported below */ }
  const t = out.match(/^password=(.+)$/m)?.[1];
  if (!t) throw new Error("no GitHub credential: set GH_TOKEN or sign in to GitHub once with git");
  return t;
}
let owner, repo, auth;
try {
  const { url } = remoteUrl();
  const parsed = url.match(/github\.com[/:]([^/]+)\/(.+?)(?:\.git)?$/);
  if (!parsed) throw new Error(`cannot read owner/repo from the remote URL ${url}`);
  [, owner, repo] = parsed;
  auth = token();
} catch (e) {
  console.error(`github-pr: ${e.message}`);
  process.exit(1);
}
async function api(method, path, body) {
  const res = await fetch(`https://api.github.com${path}`, {
    method,
    headers: { Authorization: `Bearer ${auth}`, Accept: "application/vnd.github+json", "User-Agent": "clanfall-harness", "X-GitHub-Api-Version": "2022-11-28" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${method} ${path}: ${res.status} ${json.message ?? ""} ${JSON.stringify(json.errors ?? "")}`);
  return json;
}
async function currentPr() {
  if (opts.number) return api("GET", `/repos/${owner}/${repo}/pulls/${opts.number}`);
  const head = sh("git rev-parse --abbrev-ref HEAD");
  const prs = await api("GET", `/repos/${owner}/${repo}/pulls?state=open&head=${owner}:${encodeURIComponent(head)}`);
  if (!prs.length) throw new Error(`no open PR for ${head}`);
  return prs[0];
}

try {
  if (cmd === "create") {
    const head = opts.head ?? sh("git rev-parse --abbrev-ref HEAD");
    const pr = await api("POST", `/repos/${owner}/${repo}/pulls`, {
      title: opts.title, head, base: opts.base ?? "main", draft: !!opts.draft,
      body: opts["body-file"] ? readFileSync(opts["body-file"], "utf8") : (opts.body ?? ""),
    });
    if (opts.assignee) await api("POST", `/repos/${owner}/${repo}/issues/${pr.number}/assignees`, { assignees: [opts.assignee] }).catch((e) => console.error(`assign failed: ${e.message}`));
    console.log(pr.html_url);
  } else if (cmd === "ready") {
    const pr = await currentPr();
    await api("POST", "/graphql", { query: "mutation($id: ID!) { markPullRequestReadyForReview(input: {pullRequestId: $id}) { pullRequest { isDraft } } }", variables: { id: pr.node_id } });
    console.log(`ready for review: ${pr.html_url}`);
  } else if (cmd === "view") {
    const pr = await currentPr();
    console.log(`${pr.html_url} ${pr.state}${pr.draft ? " (draft)" : ""} ${pr.head.ref} -> ${pr.base.ref}`);
  } else {
    console.error("usage: github-pr.mjs create|ready|view [options]");
    process.exit(2);
  }
} catch (e) {
  console.error(`github-pr: ${e.message}`);
  process.exit(1);
}
