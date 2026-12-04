// Harness tests: lane node_modules (scripts/lane-modules.mjs) link packages from the main checkout, keep @clanfall/*
// and caches lane-local, and unlinking never deletes anything in the main checkout.
import { strict as assert } from "node:assert";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

const script = join(import.meta.dirname, "..", "lane-modules.mjs");
const run = (...args) => execFileSync(process.execPath, [script, ...args], { encoding: "utf8" });

test("lane links packages to main, @clanfall/* to the lane, and unlinks without touching main", () => {
  const root = mkdtempSync(join(tmpdir(), "lane-modules-"));
  try {
    const main = join(root, "main"), lane = join(root, "lane");
    for (const d of ["node_modules/vitest", "node_modules/.vite", "node_modules/@clanfall/core", "node_modules/.bin"]) mkdirSync(join(main, d), { recursive: true });
    writeFileSync(join(main, "node_modules/vitest/index.js"), "main vitest");
    mkdirSync(join(lane, "packages/core"), { recursive: true });
    writeFileSync(join(lane, "packages/core/package.json"), "{}");

    run("link", lane, main);
    assert.equal(readFileSync(join(lane, "node_modules/vitest/index.js"), "utf8"), "main vitest");
    assert.equal(realpathSync(join(lane, "node_modules/@clanfall/core")), realpathSync(join(lane, "packages/core")));
    assert.ok(existsSync(join(lane, "node_modules/.bin")));
    assert.ok(!existsSync(join(lane, "node_modules/.vite")), "caches are not shared");

    mkdirSync(join(lane, "node_modules/.vite/deps"), { recursive: true }); // the lane's own cache, made by a test run
    run("unlink", lane);
    assert.ok(!existsSync(join(lane, "node_modules")));
    assert.equal(readFileSync(join(main, "node_modules/vitest/index.js"), "utf8"), "main vitest");
    assert.ok(existsSync(join(main, "node_modules/@clanfall/core")));
    assert.ok(existsSync(join(main, "node_modules/.vite")));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
