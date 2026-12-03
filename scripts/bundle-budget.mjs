#!/usr/bin/env node
// Fails when the gzipped client JS exceeds the mobile load budget. Raise the budget in a PR, never silently.
import { readdirSync, readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { join } from "node:path";

const BUDGET_KB = 350;
const dir = "apps/client/dist/assets";
const total = readdirSync(dir).filter((f) => f.endsWith(".js")).reduce((n, f) => n + gzipSync(readFileSync(join(dir, f))).length, 0);
const kb = Math.round(total / 1024);
console.log(`client JS: ${kb} KB gzipped (budget ${BUDGET_KB} KB)`);
if (kb > BUDGET_KB) process.exit(1);
