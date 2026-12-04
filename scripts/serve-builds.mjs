#!/usr/bin/env node
// Static server for per-version test builds: reports/builds/v<version>/ is served at http://localhost:<port>/v<version>/.
// The root lists every build, newest first. No dependencies. Usage: node scripts/serve-builds.mjs [port]
import { createServer } from "node:http";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { extname, join, normalize, resolve } from "node:path";

const port = Number(process.argv[2] ?? process.env.BUILDS_PORT ?? 4300);
const root = resolve("reports/builds");
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".map": "application/json", ".wasm": "application/wasm",
  ".atlas": "text/plain", ".skel": "application/octet-stream", ".ogg": "audio/ogg", ".m4a": "audio/mp4", ".woff2": "font/woff2" };
const byVersion = (a, b) => {
  const p = (s) => s.slice(1).split(".").map(Number);
  const [x, y] = [p(a), p(b)];
  return y[0] - x[0] || y[1] - x[1] || y[2] - x[2];
};

createServer((req, res) => {
  let url;
  try { url = decodeURIComponent((req.url ?? "/").split("?")[0]); } catch { res.writeHead(400); res.end("bad request"); return; }
  if (url === "/") {
    const builds = existsSync(root) ? readdirSync(root).filter((d) => /^v\d+\.\d+\.\d+$/.test(d)).sort(byVersion) : [];
    const items = builds.map((b) => `<li><a href="/${b}/">${b}</a> <small>built ${statSync(join(root, b)).mtime.toISOString().slice(0, 16).replace("T", " ")} UTC</small></li>`).join("");
    res.writeHead(200, { "content-type": types[".html"] });
    res.end(`<!doctype html><title>Clanfall test builds</title><h1>Clanfall test builds</h1><ul>${items || "<li>none yet</li>"}</ul>`);
    return;
  }
  let file = normalize(join(root, url));
  if (!file.startsWith(root)) { res.writeHead(403); res.end(); return; }
  if (existsSync(file) && statSync(file).isDirectory()) {
    if (!url.endsWith("/")) { res.writeHead(301, { location: url + "/" }); res.end(); return; }
    file = join(file, "index.html");
  }
  if (!existsSync(file)) { res.writeHead(404); res.end("not found"); return; }
  res.writeHead(200, { "content-type": types[extname(file)] ?? "application/octet-stream", "cache-control": "no-store" });
  res.end(readFileSync(file));
}).listen(port, "127.0.0.1", () => console.log(`Clanfall test builds on http://localhost:${port}/`));
