// Classifies repo paths as harness (AI-agent tooling) or game, from harness/paths.txt.
import { readFileSync } from "node:fs";

export function loadHarnessPatterns(file = "harness/paths.txt") {
  return readFileSync(file, "utf8")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"));
}

export function isHarnessPath(path, patterns) {
  return patterns.some((p) => {
    if (p.endsWith("/")) return path.startsWith(p);
    const star = p.indexOf("/*");
    if (star >= 0) {
      const dir = p.slice(0, star + 1);
      const ext = p.slice(star + 2);
      return path.startsWith(dir) && !path.slice(dir.length).includes("/") && path.endsWith(ext);
    }
    return path === p;
  });
}
