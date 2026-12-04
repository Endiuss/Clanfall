#!/usr/bin/env node
// node_modules for a lane worktree (tools/lane.sh): every installed package is linked from the main checkout, but the
// workspace packages (@clanfall/*) link to the lane's own packages/ and apps/, and tool caches (.vite, .vitest-cache,
// any dot-folder but .bin) stay the lane's own. A plain junction to the main node_modules made a lane's tests run
// against the main checkout's @clanfall/core and its cached transforms, that is, another branch's code.
//   node scripts/lane-modules.mjs link <laneDir> <mainRoot>
//   node scripts/lane-modules.mjs unlink <laneDir>   removes only links and the folders holding them, never their targets
import { existsSync, lstatSync, mkdirSync, readdirSync, rmdirSync, rmSync, symlinkSync, unlinkSync } from "node:fs";
import { join, resolve } from "node:path";

const [cmd, laneArg, mainArg] = process.argv.slice(2);
if (!laneArg) { console.error("usage: lane-modules.mjs link <laneDir> <mainRoot> | unlink <laneDir>"); process.exit(2); }
const lane = resolve(laneArg);
const modules = join(lane, "node_modules");
const link = (target, path) => symlinkSync(target, path, process.platform === "win32" ? "junction" : "dir");

function workspaces(root) {
  const out = {};
  for (const group of ["packages", "apps"]) {
    if (!existsSync(join(root, group))) continue;
    for (const d of readdirSync(join(root, group))) {
      const pkg = join(root, group, d, "package.json");
      if (existsSync(pkg)) out[d] = join(root, group, d);
    }
  }
  return out;
}

if (cmd === "link") {
  const main = resolve(mainArg);
  const mainModules = join(main, "node_modules");
  if (!existsSync(mainModules)) { console.error(`no ${mainModules}: run npm ci in the main checkout`); process.exit(1); }
  if (existsSync(modules)) { console.error(`${modules} exists already`); process.exit(1); }
  mkdirSync(modules);
  for (const entry of readdirSync(mainModules)) {
    if (entry === "@clanfall" || (entry.startsWith(".") && entry !== ".bin")) continue;
    link(join(mainModules, entry), join(modules, entry));
  }
  mkdirSync(join(modules, "@clanfall"));
  for (const [name, dir] of Object.entries(workspaces(lane))) link(dir, join(modules, "@clanfall", name));
  console.log(`lane node_modules: packages from ${mainModules}, @clanfall/* from ${lane}`);
} else if (cmd === "unlink") {
  if (!existsSync(modules)) process.exit(0);
  const st = lstatSync(modules);
  if (st.isSymbolicLink()) { unlinkSync(modules); process.exit(0); } // lanes made before harness 1.7.0
  const sweep = (dir) => {
    for (const e of readdirSync(dir)) {
      const p = join(dir, e);
      const s = lstatSync(p);
      if (s.isSymbolicLink()) unlinkSync(p);
      else if (s.isDirectory() && e.startsWith("@")) { sweep(p); }
      else if (s.isDirectory() && e.startsWith(".")) rmSync(p, { recursive: true }); // the lane's own caches; rmSync never follows links
      else { console.error(`refusing: ${p} is not a link; remove the lane by hand after checking it`); process.exit(1); }
    }
    rmdirSync(dir);
  };
  sweep(modules);
} else {
  console.error("usage: lane-modules.mjs link <laneDir> <mainRoot> | unlink <laneDir>");
  process.exit(2);
}
