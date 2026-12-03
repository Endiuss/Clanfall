import { defineConfig } from "vite";
// Imported (not read from disk) so it is a config dependency: a version bump restarts a running dev server,
// and the page never shows a stale version.
import pkg from "./package.json" with { type: "json" };

const version = pkg.version;

export default defineConfig({
  // Relative base so the build can be served from any static host or itch.io-style subpath.
  base: "./",
  define: { __APP_VERSION__: JSON.stringify(version) },
  server: { proxy: { "/api": { target: "http://localhost:8787", rewrite: (p) => p.replace(/^\/api/, "") } } },
  build: { target: "es2022", sourcemap: true, chunkSizeWarningLimit: 1500 },
});
