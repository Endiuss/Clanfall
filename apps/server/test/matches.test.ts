import { describe, expect, it } from "vitest";
import { asPlayerId, asTileId, createMatch, resolveTurn } from "@clanfall/core";
import { MatchService } from "../src/matches.js";

const A = asPlayerId("alice");
const B = asPlayerId("bob");

describe("MatchService", () => {
  it("waits for both players before resolving a turn", () => {
    const svc = new MatchService(() => 1);
    const m = svc.create([A, B]);
    expect(svc.submit(m.id, A, [])).toEqual({ status: "waiting" });
    expect(svc.get(m.id)!.state.turn).toBe(0);
    expect(svc.submit(m.id, B, [])).toEqual({ status: "resolved", turn: 1, rejected: [] });
    expect(svc.get(m.id)!.state.turn).toBe(1);
  });

  it("refuses double submits, strangers and unknown matches", () => {
    const svc = new MatchService(() => 1);
    const m = svc.create([A, B]);
    svc.submit(m.id, A, []);
    expect(svc.submit(m.id, A, [])).toEqual({ status: "error", error: "already-submitted" });
    expect(svc.submit(m.id, asPlayerId("eve"), [])).toEqual({ status: "error", error: "not-in-match" });
    expect(svc.submit("nope", A, [])).toEqual({ status: "error", error: "no-match" });
  });

  it("server state equals a client-side replay of the order log", () => {
    const svc = new MatchService(() => 99);
    const m = svc.create([A, B]);
    svc.submit(m.id, A, [{ type: "claim", tile: asTileId(1) }]);
    svc.submit(m.id, B, [{ type: "assign", job: "woodcutter", count: 2 }]);
    svc.submit(m.id, B, []);
    svc.submit(m.id, A, []);
    const record = svc.get(m.id)!;
    const replay = record.history.reduce((s, h) => resolveTurn(s, new Map(h.orders)).state, createMatch(99, [A, B]));
    expect(replay).toEqual(record.state);
    expect(record.history).toHaveLength(2);
  });
});
