import { readFileSync } from "node:fs";
import { defineConfig } from "vite";

const version = (JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8")) as { version: string }).version;

export default defineConfig({
  // Relative base so the build can be served from any static host or itch.io-style subpath.
  base: "./",
  define: { __APP_VERSION__: JSON.stringify(version) },
  server: { proxy: { "/api": { target: "http://localhost:8787", rewrite: (p) => p.replace(/^\/api/, "") } } },
  build: { target: "es2022", sourcemap: true, chunkSizeWarningLimit: 1500 },
});
