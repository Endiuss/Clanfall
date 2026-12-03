// Writes the generated game wiki to docs/wiki/. Usage: npx tsx tools/wiki.ts [--check]
// --check exits 1 if any page is missing, stale, or not generated (the vitest drift test does the same).
import { mkdirSync, readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { WIKI_DIR, generateWiki } from "./wiki-content.js";

const check = process.argv.includes("--check");
const pages = generateWiki();
const stale: string[] = [];
mkdirSync(WIKI_DIR, { recursive: true });
for (const [file, body] of pages) {
  const path = join(WIKI_DIR, file);
  const current = existsSync(path) ? readFileSync(path, "utf8").replace(/\r\n/g, "\n") : null;
  if (current === body) continue;
  stale.push(file);
  if (!check) writeFileSync(path, body);
}
const extra = readdirSync(WIKI_DIR).filter((f) => !pages.has(f));
if (check && (stale.length || extra.length)) {
  console.error(`wiki drift: stale ${stale.join(", ") || "none"}; not generated ${extra.join(", ") || "none"}. Run npm run wiki.`);
  process.exit(1);
}
console.log(check ? `wiki ok (${pages.size} pages)` : `wiki: wrote ${stale.length} of ${pages.size} pages${extra.length ? `; remove ${extra.join(", ")}` : ""}`);
