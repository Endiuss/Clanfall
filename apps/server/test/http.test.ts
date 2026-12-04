import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { RULES } from "@clanfall/core";
import { createHttpServer } from "../src/http.js";

const events: [string, object][] = [];
const server = createHttpServer((n, d) => events.push([n, d]));
let base = "";

beforeAll(async () => {
  await new Promise<void>((r) => server.listen(0, r));
  base = `http://localhost:${(server.address() as AddressInfo).port}`;
});
afterAll(() => new Promise<void>((r) => server.close(() => r())));

describe("http api", () => {
  it("answers health with the rules version", async () => {
    const res = await fetch(`${base}/health`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, rulesVersion: RULES.rulesVersion });
    expect(res.headers.get("access-control-allow-origin")).toBe("*");
  });

  it("takes analytics events", async () => {
    const res = await fetch(`${base}/analytics`, { method: "POST", body: JSON.stringify({ name: "x" }) });
    expect(res.status).toBe(202);
    expect(events.at(-1)).toEqual(["client_event", { name: "x" }]);
  });

  it("rejects bad json and unknown paths", async () => {
    expect((await fetch(`${base}/analytics`, { method: "POST", body: "{" })).status).toBe(400);
    const res = await fetch(`${base}/nope`);
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "not-found" });
    expect((await fetch(`${base}/health`, { method: "OPTIONS" })).status).toBe(204);
  });
});
