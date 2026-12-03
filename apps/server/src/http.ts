import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { asPlayerId, type Command } from "@clanfall/core";
import type { MatchService } from "./matches.js";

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

function isStringPair(v: unknown): v is [string, string] {
  return Array.isArray(v) && v.length === 2 && v.every((p) => typeof p === "string" && p.length > 0);
}

// Boundary parsing only. Command contents are validated by @clanfall/core during resolution.
function isCommandList(v: unknown): v is Command[] {
  return Array.isArray(v) && v.every((c) => typeof c === "object" && c !== null && "type" in c);
}

export function createHttpServer(matches: MatchService, onEvent: (name: string, data: object) => void): Server {
  return createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? "/", "http://localhost");
      const parts = url.pathname.split("/").filter(Boolean);
      if (req.method === "OPTIONS") return send(res, 204, null);

      if (req.method === "GET" && url.pathname === "/health") return send(res, 200, { ok: true });

      if (req.method === "POST" && url.pathname === "/matches") {
        const body = (await readJson(req)) as { players?: unknown };
        if (!isStringPair(body.players)) return send(res, 400, { error: "players must be two ids" });
        const m = matches.create([asPlayerId(body.players[0]), asPlayerId(body.players[1])]);
        onEvent("match_created", { id: m.id });
        return send(res, 201, { id: m.id, state: m.state });
      }

      if (parts[0] === "matches" && parts[1]) {
        const id = parts[1];
        if (req.method === "GET" && parts.length === 2) {
          const m = matches.get(id);
          return m ? send(res, 200, { id, state: m.state, waitingOn: m.players.filter((p) => !m.pending.has(p)) }) : send(res, 404, { error: "no-match" });
        }
        if (req.method === "POST" && parts[2] === "orders") {
          const body = (await readJson(req)) as { player?: unknown; commands?: unknown };
          if (typeof body.player !== "string" || !isCommandList(body.commands)) return send(res, 400, { error: "bad orders" });
          const r = matches.submit(id, asPlayerId(body.player), body.commands);
          if (r.status === "error") return send(res, r.error === "no-match" ? 404 : 409, r);
          onEvent("orders_submitted", { id, player: body.player, status: r.status });
          return send(res, 200, r);
        }
      }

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
