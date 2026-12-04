import type { Application } from "pixi.js";
import { RULES, battle, botTurn, createBattle, createRun, fightOf, sideOf, unitStats, type BattleSide, type Command, type CommandError, type RunState } from "@clanfall/core";
import { hexToWorld, type BoardView } from "./board-view.ts";
import type { CameraControl } from "./camera.ts";
import type { ClanfallDebugApi, DragPreview, FightUnit, RunLog } from "./debug-api.ts";
import { inspectInfo } from "./inspect.ts";
import { Session } from "./session.ts";
import type { BattleMode } from "./battle-mode.ts";

export interface DebugHost {
  app: Application;
  view: BoardView;
  camera: CameraControl;
  getSession(): Session;
  setSession(s: Session): void;
  select(id: number | null): void;
  fit(): void;
  apply(cmd: Command): { ok: true } | { ok: false; error: CommandError };
  battleMode: BattleMode;
  fight(): void;
  preview(): DragPreview | null;
}

const copy = <T>(v: T): T => structuredClone(v);

async function sha256(state: RunState): Promise<string> {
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
    state: () => copy(s().state),
    hash: () => sha256(s().state),
    log: () => copy(s().log),
    seedOffering(kinds, from = 1) {
      for (let seed = from; seed < from + 100_000; seed++) {
        const offers: (string | null)[] = [...createRun(seed).shop.offers];
        if (kinds.every((k) => { const i = offers.indexOf(k); if (i < 0) return false; offers[i] = null; return true; })) return seed;
      }
      throw new Error(`no seed offers ${kinds.join(", ")}`);
    },
    autoShop() {
      const cmds = botTurn(s().state).commands;
      for (const c of cmds) host.apply(c);
      return copy(cmds);
    },
    pendingFight() {
      const f = fightOf(s().state);
      const r = battle(f.seed, f.a, f.b);
      return { seed: f.seed, winner: r.winner, hash: r.hash };
    },
    newRun(seed) { host.setSession(new Session(seed)); },
    command: (cmd) => host.apply(cmd),
    battleView: () => host.battleMode.state(),
    previewBattle(seed, a, b) {
      const side = (x: BattleSide | RunLog): BattleSide => ("board" in x ? x : sideOf(Session.fromLog(x).state));
      host.view.world.visible = false;
      host.battleMode.preview(seed, side(a), side(b));
    },
    battle(seed, a, b) {
      const side = (x: BattleSide | RunLog): BattleSide => ("board" in x ? x : sideOf(Session.fromLog(x).state));
      const r = battle(seed, side(a), side(b));
      return { winner: r.winner, ticks: r.ticks, hash: r.hash };
    },
    async replay(log) {
      const session = Session.fromLog(log);
      host.setSession(session);
      return sha256(session.state);
    },
    hexCenter(id) {
      const t = s().state.board.tiles[id];
      if (!Number.isInteger(id) || !t) throw new Error(`no hex ${id}`);
      const w = hexToWorld(t.q, t.r);
      const p = host.camera.toScreen(w.x, w.y);
      const rect = host.app.canvas.getBoundingClientRect();
      return { x: rect.left + p.x, y: rect.top + p.y };
    },
    select: (id) => host.select(id),
    selected: () => host.view.selected,
    inspect: () => (host.view.selected === null ? null : inspectInfo(s().state, host.view.selected)),
    camera: () => ({ ...host.camera.cam }),
    setCamera: (c) => host.camera.set(c),
    fit: () => host.fit(),
    preview: () => copy(host.preview()),
    fightUnits() {
      const f = fightOf(s().state);
      const sim = createBattle(f.seed, f.a, f.b);
      const units: FightUnit[] = sim.units.filter((u) => u.side === "a").map((u) => {
        const b = unitStats(u.kind);
        return {
          source: u.source, kind: u.kind, level: u.level, hp: u.maxHp, damage: u.damage, armor: u.armor, heal: u.heal, crit: u.crit, regen: u.regen,
          base: { hp: b.hp * u.level, damage: b.damage * u.level, armor: b.armor, heal: b.heal },
        };
      });
      for (const t of sim.towers.filter((x) => x.side === "a")) {
        const dmg = RULES.battle.towers["watch-fire"].damage * t.level;
        units.push({ source: t.source, kind: "tower", level: t.level, hp: 0, damage: t.damage, armor: 0, heal: 0, crit: 0, regen: 0, base: { hp: 0, damage: dmg, armor: 0, heal: 0 } });
      }
      return units;
    },
    stats: () => ({
      fps: Math.round(host.app.ticker.FPS),
      frames,
      boardChildren: host.view.tileLayer.children.length,
      structureTokens: host.view.structureLayer.children.length,
      battleUnits: host.battleMode.view.liveSprites(),
      renderer: host.app.renderer.name,
    }),
  };
  window.__game = api;
  return api;
}
