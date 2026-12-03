// Chrome DevTools Protocol helpers, over Playwright's CDP session (Chromium only).
// Gives tests and agents what the DevTools panels show: CPU and network throttling, heap and DOM
// counters, network totals, frame rate, and Performance-panel traces.
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import type { Browser, CDPSession, Page } from "@playwright/test";

export const cdp = (page: Page): Promise<CDPSession> => page.context().newCDPSession(page);

/** DevTools' network presets (throughput in bytes/s, latency in ms). */
export const NETWORK = {
  slow4g: { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 },
  fast4g: { offline: false, latency: 40, downloadThroughput: (9 * 1024 * 1024) / 8, uploadThroughput: (1.5 * 1024 * 1024) / 8 },
  offline: { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 },
} as const;

/** DevTools' "4x slowdown" is the usual stand-in for a mid-range phone. */
export async function throttleCpu(s: CDPSession, rate: number): Promise<void> {
  await s.send("Emulation.setCPUThrottlingRate", { rate });
}

export async function throttleNetwork(s: CDPSession, profile: (typeof NETWORK)[keyof typeof NETWORK]): Promise<void> {
  await s.send("Network.enable");
  await s.send("Network.emulateNetworkConditions", profile);
}

export interface NetworkTotals { requests: number; bytes: number; failed: string[] }

/** Count requests and encoded bytes from now on. Call before navigating. */
export async function recordNetwork(s: CDPSession): Promise<() => NetworkTotals> {
  const totals: NetworkTotals = { requests: 0, bytes: 0, failed: [] };
  const urls = new Map<string, string>();
  await s.send("Network.enable");
  s.on("Network.requestWillBeSent", (e) => { totals.requests++; urls.set(e.requestId, e.request.url); });
  s.on("Network.loadingFinished", (e) => { totals.bytes += e.encodedDataLength; });
  s.on("Network.loadingFailed", (e) => { totals.failed.push(`${urls.get(e.requestId) ?? e.requestId}: ${e.errorText}`); });
  return () => ({ ...totals, failed: [...totals.failed] });
}

export interface Metrics {
  jsHeapUsedMB: number;
  jsHeapTotalMB: number;
  domNodes: number;
  jsEventListeners: number;
  layoutCount: number;
  scriptDurationS: number;
  taskDurationS: number;
}

/** Performance.getMetrics, the numbers behind the DevTools Performance monitor. */
export async function metrics(s: CDPSession, { gc = false } = {}): Promise<Metrics> {
  await s.send("Performance.enable");
  if (gc) await s.send("HeapProfiler.collectGarbage");
  const { metrics: list } = await s.send("Performance.getMetrics");
  const m = Object.fromEntries(list.map((x) => [x.name, x.value]));
  const mb = (b = 0) => Math.round((b / 1024 / 1024) * 100) / 100;
  return {
    jsHeapUsedMB: mb(m["JSHeapUsedSize"]),
    jsHeapTotalMB: mb(m["JSHeapTotalSize"]),
    domNodes: m["Nodes"] ?? 0,
    jsEventListeners: m["JSEventListeners"] ?? 0,
    layoutCount: m["LayoutCount"] ?? 0,
    scriptDurationS: m["ScriptDuration"] ?? 0,
    taskDurationS: m["TaskDuration"] ?? 0,
  };
}

export interface FrameStats { fps: number; p95FrameMs: number; longFrames: number; frames: number }

/** Frame rate as the page sees it: requestAnimationFrame deltas over `ms`. Long frame = over 50 ms. */
export async function measureFps(page: Page, ms = 3000): Promise<FrameStats> {
  return page.evaluate((ms) => new Promise<FrameStats>((resolve) => {
    const deltas: number[] = [];
    let last = performance.now();
    const start = last;
    const tick = (now: number) => {
      deltas.push(now - last);
      last = now;
      if (now - start < ms) requestAnimationFrame(tick);
      else {
        const sorted = [...deltas].sort((a, b) => a - b);
        resolve({
          fps: Math.round((deltas.length / ((now - start) / 1000)) * 10) / 10,
          p95FrameMs: Math.round((sorted[Math.floor(sorted.length * 0.95)] ?? 0) * 10) / 10,
          longFrames: deltas.filter((d) => d > 50).length,
          frames: deltas.length,
        });
      }
    };
    requestAnimationFrame(tick);
  }), ms);
}

/**
 * Record a Chrome trace around `fn`. Open the file in DevTools (Performance > Load profile) or
 * https://ui.perfetto.dev to see frames, long tasks, GC and screenshots.
 */
export async function trace<T>(browser: Browser, page: Page, path: string, fn: () => Promise<T>): Promise<T> {
  mkdirSync(dirname(path), { recursive: true });
  await browser.startTracing(page, { path, screenshots: true });
  try {
    return await fn();
  } finally {
    await browser.stopTracing();
  }
}
