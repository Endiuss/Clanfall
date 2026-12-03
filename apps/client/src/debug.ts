import type { Application } from "pixi.js";
import { RULES, type Command, type MatchState } from "@clanfall/core";
import type { ClanfallDebugApi, DebugCommand } from "./debug-api.ts";
import { Session, type OrderLog } from "./session.ts";

export interface DebugHost {
  app: Application;
  /** Board origin and tile pitch in CSS pixels, kept current by render(). */
  layout: { size: number; x: number; y: number };
  getSession(): Session;
  setSession(s: Session): void;
  render(): void;
}

const copy = <T>(v: T): T => structuredClone(v);
// DebugCommand only drops the TileId brand; the sim validates every field anyway.
const toCommand = (c: DebugCommand): Command => c as Command;

async function sha256(state: MatchState): Promise<string> {
  const bytes = new TextEncoder().encode(JSON.stringify(state));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Expose `window.__game`. Dev server always; production builds only with `?debug=1`. */
export function installDebugApi(host: DebugHost): ClanfallDebugApi {
  let frames = 0;
  host.app.ticker.add(() => { frames++; });
  const s = host.getSession;

  const api: ClanfallDebugApi = {
    version: __APP_VERSION__,
    get ready() { return document.body.dataset["ready"] === "1"; },
    me: () => s().me,
    state: () => copy(s().state),
    preview: () => copy(s().preview()),
    queued: () => copy(s().queued) as DebugCommand[],
    hash: () => sha256(s().state),
    newMatch(seed, players) {
      host.setSession(new Session(seed, players));
      host.render();
    },
    queue(cmd) {
      const r = s().queue(toCommand(cmd));
      host.render();
      return r.ok ? { ok: true } : { ok: false, error: r.error };
    },
    clearQueue() {
      s().queued = [];
      host.render();
    },
    endTurn(rivalOrders = []) {
      const out = s().endTurn(rivalOrders.map(toCommand));
      host.render();
      return { turn: out.state.turn, rejected: copy(out.rejected) };
    },
    advanceTurns(n) {
      for (let i = 0; i < n; i++) s().endTurn();
      host.render();
      return s().state.turn;
    },
    orderLog: (): OrderLog => copy(s().log),
    async replay(log) {
      const session = new Session(log.seed, log.players);
      const [me, rival] = log.players;
      for (const turn of log.turns) {
        session.queued = [...(turn[me] ?? [])];
        session.endTurn(turn[rival] ?? []);
      }
      host.setSession(session);
      host.render();
      return sha256(session.state);
    },
    tileCenter(tile) {
      if (!Number.isInteger(tile) || tile < 0 || tile >= RULES.mapSize * RULES.mapSize) throw new Error(`no tile ${tile}`);
      const { size, x, y } = host.layout;
      const rect = host.app.canvas.getBoundingClientRect();
      const half = (size - 4) / 2;
      return {
        x: rect.left + x + (tile % RULES.mapSize) * size + half,
        y: rect.top + y + Math.floor(tile / RULES.mapSize) * size + half,
      };
    },
    stats: () => ({
      fps: Math.round(host.app.ticker.FPS),
      frames,
      boardChildren: host.app.stage.children[0]?.children.length ?? 0,
      renderer: host.app.renderer.name,
    }),
  };
  window.__game = api;
  return api;
}
