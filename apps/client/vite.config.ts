import { defineConfig } from "vite";

export default defineConfig({
  // Relative base so the build can be served from any static host or itch.io-style subpath.
  base: "./",
  server: { proxy: { "/api": { target: "http://localhost:8787", rewrite: (p) => p.replace(/^\/api/, "") } } },
  build: { target: "es2022", sourcemap: true, chunkSizeWarningLimit: 1500 },
});
