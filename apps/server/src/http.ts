import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { RULES } from "@clanfall/core";

async function readJson(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(c as Buffer);
  const body = Buffer.concat(chunks).toString("utf8");
  return body ? JSON.parse(body) : {};
}

function send(res: ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, {
    "content-type": "application/json",
    "access-control-allow-origin": "*",
    "access-control-allow-headers": "content-type",
  });
  res.end(JSON.stringify(body));
}

/**
 * Game API. Until accounts and stored runs (0.15.0) a run lives in the browser; the server only answers health
 * checks and takes analytics events. The old match broker of the territory design is gone.
 */
export function createHttpServer(onEvent: (name: string, data: object) => void): Server {
  return createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? "/", "http://localhost");
      if (req.method === "OPTIONS") return send(res, 204, null);
      if (req.method === "GET" && url.pathname === "/health") return send(res, 200, { ok: true, rulesVersion: RULES.rulesVersion });
      if (req.method === "POST" && url.pathname === "/analytics") {
        onEvent("client_event", (await readJson(req)) as object);
        return send(res, 202, { ok: true });
      }
      return send(res, 404, { error: "not-found" });
    } catch (e) {
      return send(res, 400, { error: e instanceof SyntaxError ? "invalid-json" : "bad-request" });
    }
  });
}
