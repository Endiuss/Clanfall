import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { WIKI_DIR, generateWiki } from "../wiki-content.js";

describe("generated wiki", () => {
  const pages = generateWiki();

  it("matches docs/wiki on disk (run npm run wiki after changing rules or the catalog)", () => {
    for (const [file, body] of pages) {
      const onDisk = readFileSync(join(WIKI_DIR, file), "utf8").replace(/\r\n/g, "\n");
      expect(onDisk, `docs/wiki/${file} is stale`).toBe(body);
    }
  });

  it("has no hand-written pages mixed in", () => {
    expect(readdirSync(WIKI_DIR).sort()).toEqual([...pages.keys()].sort());
  });

  it("links only to pages that exist", () => {
    for (const [file, body] of pages) {
      for (const [, target] of body.matchAll(/\]\(([a-z-]+\.md)(#[a-z-]+)?\)/g)) {
        expect(pages.has(target!), `${file} links to missing ${target}`).toBe(true);
      }
    }
  });
});
