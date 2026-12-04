import { defineConfig, devices } from "@playwright/test";

// E2E for the real client in a real browser. Agents: see .claude/skills/verify-client/SKILL.md.
//
// Targets (E2E_TARGET):
//   dev      (default) Vite dev server on :5180, always fresh source. For agents iterating.
//   preview  `vite preview` of apps/client/dist on :4180. Local CI uses this: it tests the shipped bundle.
// E2E_BASE_URL=http://localhost:5173 points at a server you already run and starts none.
const target = process.env["E2E_TARGET"] === "preview" ? "preview" : "dev";
const port = target === "preview" ? 4180 : 5180;
const baseURL = process.env["E2E_BASE_URL"] ?? `http://localhost:${port}`;
const ci = !!process.env["CI"] || target === "preview";

export default defineConfig({
  testDir: "e2e",
  outputDir: "reports/e2e/results",
  snapshotPathTemplate: "{testDir}/__screenshots__/{testFilePath}/{arg}-{projectName}-{platform}{ext}",
  fullyParallel: false,
  forbidOnly: ci,
  retries: ci ? 1 : 0,
  workers: 2,
  timeout: 60_000,
  reporter: [["list"], ["html", { outputFolder: "reports/e2e/html", open: "never" }], ["json", { outputFile: "reports/e2e/results.json" }]],
  expect: {
    // Pixi draws with WebGL (SwiftShader in headless); allow anti-aliasing noise, not layout changes.
    toHaveScreenshot: { maxDiffPixelRatio: 0.01, animations: "disabled", caret: "hide" },
  },
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  projects: [
    { name: "desktop", testIgnore: /perf\.spec\.ts/, use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 720 } } },
    { name: "mobile", testIgnore: /perf\.spec\.ts/, use: { ...devices["Pixel 7"] } },
    // Perf runs alone after the functional projects so other workers do not skew FPS.
    { name: "perf", testMatch: /perf\.spec\.ts/, dependencies: ["desktop", "mobile"], use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 720 } } },
  ],
  ...(process.env["E2E_BASE_URL"] ? {} : { webServer: {
    command: target === "preview"
      ? `npx vite preview --port ${port} --strictPort`
      : `npx vite --port ${port} --strictPort --bypass-lock`, // a second dev server next to `npm run dev` on 5173
    cwd: "apps/client",
    url: baseURL,
    reuseExistingServer: !ci,
    timeout: 120_000,
  } }),
});
