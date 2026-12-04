// The battlefield: both boards front to front, structures, units, health bars and effects.
// It only draws what the core simulator says happened; it never decides anything.
import { Container, Graphics, Text } from "pixi.js";
import {
  LONGHEARTH_INFO, RULES, UNITS, hexToField, type BattleEvent, type BattleSide, type BattleSim, type Side,
} from "@clanfall/core";
import { HEX, TILE_COLOR, Token, hexPoints } from "./board-view.ts";

const ROW_UNITS = (RULES.battle.hexUnits * 87) / 100;
const SX = (HEX * Math.sqrt(3)) / RULES.battle.hexUnits;
const SY = (HEX * 1.5) / ROW_UNITS;
/** Battle units to world pixels: one battle hex lines up with one board hex. */
export const fieldToWorld = (x: number, y: number): { x: number; y: number } => ({ x: x * SX, y: y * SY });

export const SIDE_COLOR: Record<Side, number> = { a: 0x4f9be0, b: 0xe0574f };
const UNIT_R = 10;
const MAX_FLOATERS = 24;

class UnitSprite extends Container {
  readonly body = new Graphics();
  readonly bar = new Graphics();
  dead = false;
  private shown = -1;

  constructor(side: Side, letter: string) {
    super();
    this.body.circle(0, 0, UNIT_R).fill(SIDE_COLOR[side]).stroke({ width: 2, color: 0x10141a });
    const t = new Text({ text: letter, style: { fill: 0x10141a, fontSize: 12, fontFamily: "system-ui", fontWeight: "700" } });
    t.anchor.set(0.5);
    this.addChild(this.body, t, this.bar);
  }

  /** Redraws the bar only when Health changed: most units are untouched on most frames. */
  setHealth(hp: number, max: number): void {
    if (hp === this.shown) return;
    this.shown = hp;
    const w = 22;
    const f = max > 0 ? hp / max : 0;
    this.bar.clear().rect(-w / 2, -UNIT_R - 7, w, 4).fill(0x2b2f36).rect(-w / 2, -UNIT_R - 7, Math.round(w * f), 4).fill(f > 0.5 ? 0x7bd36b : f > 0.25 ? 0xf2c14e : 0xe0574f);
  }
}

/** Effect kinds, each with its own pool: shot lines, heal rings, floating numbers. */
const SHOT = 0, RING = 1, NUMBER = 2;
type FxKind = typeof SHOT | typeof RING | typeof NUMBER;

interface Fx {
  g: Graphics | Text;
  kind: FxKind;
  life: number;
  max: number;
  rise: number;
}

export class BattleView {
  readonly world = new Container();
  private readonly ground = new Container();
  private readonly structures = new Container();
  private readonly unitLayer = new Container();
  private readonly fxLayer = new Container();
  private sprites = new Map<number, UnitSprite>();
  private fx: Fx[] = [];
  /** Expired effects, hidden and kept for reuse: repeated shots and numbers never allocate after warm-up. */
  private pool: [Fx[], Fx[], Fx[]] = [[], [], []];
  private floaters = 0;
  private box = { x: 0, y: 0, width: 1, height: 1 };
  showNumbers = true;

  constructor() {
    this.world.label = "battle";
    this.unitLayer.label = "units";
    this.world.addChild(this.ground, this.structures, this.unitLayer, this.fxLayer);
  }

  /** Draw both boards and one sprite per unit of a fresh simulation. */
  load(sim: BattleSim, a: BattleSide, b: BattleSide): void {
    this.clear();
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const [side, s] of [["a", a], ["b", b]] as const) {
      const g = new Graphics();
      for (const t of s.board.tiles) {
        const f = hexToField(side, s.board, t.q, t.r);
        const p = fieldToWorld(f.x, f.y);
        g.poly(hexPoints(p.x, p.y, HEX - 1.5)).fill({ color: TILE_COLOR[t.type], alpha: t.colonized ? 0.85 : 0.25 });
        if (t.colonized) g.poly(hexPoints(p.x, p.y, HEX - 3)).stroke({ width: 2, color: SIDE_COLOR[side], alpha: 0.8 });
        if (t.id === s.board.hearth) {
          g.rect(p.x - 14, p.y - 2, 28, 14).fill(0x7a4e2d);
          g.poly([p.x - 18, p.y - 1, p.x, p.y - 16, p.x + 18, p.y - 1]).fill(SIDE_COLOR[side]);
        }
        minX = Math.min(minX, p.x - HEX); maxX = Math.max(maxX, p.x + HEX);
        minY = Math.min(minY, p.y - HEX); maxY = Math.max(maxY, p.y + HEX);
      }
      g.label = `ground-${side}`;
      this.ground.addChild(g);
      for (const st of s.structures) {
        const t = s.board.tiles[st.tile];
        if (!t) continue;
        const f = hexToField(side, s.board, t.q, t.r);
        const p = fieldToWorld(f.x, f.y);
        const tok = new Token();
        tok.draw(st);
        tok.alpha = 0.55;
        tok.scale.set(0.8);
        tok.position.set(p.x, p.y);
        this.structures.addChild(tok);
      }
    }
    this.box = { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
    for (const u of sim.units) {
      const sp = new UnitSprite(u.side, UNITS[u.kind].name.charAt(0));
      sp.label = `unit-${u.id}`;
      this.sprites.set(u.id, sp);
      this.unitLayer.addChild(sp);
    }
    this.sync(sim, 0);
  }

  bounds(): { x: number; y: number; width: number; height: number } {
    return this.box;
  }

  /** Move every sprite to its unit and age effects; `dtFrames` is display frames since the last call. */
  sync(sim: BattleSim, dtFrames: number): void {
    for (const u of sim.units) {
      const sp = this.sprites.get(u.id);
      if (!sp) continue;
      sp.position.set(u.x * SX, u.y * SY);
      sp.setHealth(u.hp, u.maxHp);
      if (u.hp <= 0) {
        sp.dead = true;
        sp.alpha = Math.max(0, sp.alpha - 0.08 * Math.max(1, dtFrames));
        sp.visible = sp.alpha > 0;
      }
    }
    // Compact live effects in place and return expired ones to their pool: no arrays per frame.
    let live = 0;
    for (const f of this.fx) {
      f.life -= dtFrames;
      if (f.life <= 0) {
        if (f.kind === NUMBER) this.floaters--;
        f.g.visible = false;
        this.pool[f.kind].push(f);
        continue;
      }
      f.g.alpha = f.life / f.max;
      f.g.y -= f.rise * dtFrames;
      this.fx[live++] = f;
    }
    this.fx.length = live;
  }

  /** Effects for one tick's events: shots, heals and floating numbers. */
  effects(sim: BattleSim, events: readonly BattleEvent[]): void {
    const at = (id: number) => {
      const u = sim.units[id];
      return u ? fieldToWorld(u.x, u.y) : { x: 0, y: 0 };
    };
    for (const e of events) {
      if (e.e === "hit") {
        const src = sim.units[e.src];
        if (src && RULES.battle.units[src.kind].range > RULES.battle.hexUnits * 2) this.shot(at(e.src), at(e.dst), 0xf2e6c8);
        this.number(at(e.dst), `-${e.dmg}`, 0xf0a08f);
      } else if (e.e === "bolt") {
        const t = sim.towers.find((x) => x.side === e.tower && x.source === e.src);
        if (t) this.shot(fieldToWorld(t.x, t.y), at(e.dst), 0xf2a03a);
        this.number(at(e.dst), `-${e.dmg}`, 0xf2a03a);
      } else if (e.e === "heal") {
        const p = at(e.dst);
        const ring = this.take(RING, 18, 0);
        (ring.g as Graphics).clear().circle(p.x, p.y, UNIT_R + 5).stroke({ width: 3, color: 0x7bd36b });
        this.number(p, `+${e.amount}`, 0x7bd36b);
      } else if (e.e === "frost") {
        this.number(at(e.dst), `-${e.dmg}`, 0x9fd4ff);
      }
    }
  }

  private shot(from: { x: number; y: number }, to: { x: number; y: number }, color: number): void {
    const f = this.take(SHOT, 8, 0);
    (f.g as Graphics).clear().moveTo(from.x, from.y).lineTo(to.x, to.y).stroke({ width: 2, color });
  }

  private number(p: { x: number; y: number }, text: string, color: number): void {
    if (!this.showNumbers || this.floaters >= MAX_FLOATERS) return;
    this.floaters++;
    const t = this.take(NUMBER, 30, 0.6).g as Text;
    t.text = text;
    t.style.fill = color;
    t.position.set(p.x, p.y - UNIT_R - 10);
  }

  /** A live effect of `kind`, reused from its pool when one is free, reset to full alpha. */
  private take(kind: FxKind, life: number, rise: number): Fx {
    let f = this.pool[kind].pop();
    if (!f) {
      const g = kind === NUMBER
        ? new Text({ text: "", style: { fill: 0xffffff, fontSize: 13, fontFamily: "system-ui", fontWeight: "700" } })
        : new Graphics();
      if (g instanceof Text) g.anchor.set(0.5);
      this.fxLayer.addChild(g);
      f = { g, kind, life, max: life, rise };
    }
    f.life = life;
    f.max = life;
    f.rise = rise;
    f.g.alpha = 1;
    f.g.visible = true;
    if (kind !== NUMBER) f.g.position.set(0, 0);
    this.fx.push(f);
    return f;
  }

  /** Effects drawn now and effects pooled, for tests. */
  fxCounts(): { live: number; pooled: number } {
    return { live: this.fx.length, pooled: this.pool[SHOT].length + this.pool[RING].length + this.pool[NUMBER].length };
  }

  /** Living unit sprites, for stats and tests. */
  liveSprites(): number {
    return [...this.sprites.values()].filter((s) => !s.dead).length;
  }

  clear(): void {
    for (const c of [this.ground, this.structures, this.unitLayer, this.fxLayer]) c.removeChildren().forEach((x) => x.destroy({ children: true }));
    this.sprites.clear();
    this.fx = [];
    this.pool = [[], [], []];
    this.floaters = 0;
  }
}

export const sourceName = (source: number | "hearth", structures: BattleSide["structures"], names: Record<string, string>): string =>
  source === "hearth" ? `${LONGHEARTH_INFO.name} (Hearthwarden)` : names[structures.find((s) => s.uid === source)?.kind ?? ""] ?? `#${source}`;
