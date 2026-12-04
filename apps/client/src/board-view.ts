import { Container, Graphics, Text } from "pixi.js";
import type { Board, BoardTile, Feature, TileType } from "@clanfall/core";

/** Hex circumradius in world units. Pointy-top: width sqrt(3)*S, row pitch 1.5*S. */
export const HEX = 40;
const SQRT3 = Math.sqrt(3);
export const ZOOM_MIN = 0.4;
export const ZOOM_MAX = 3;

export const TILE_COLOR: Record<TileType, number> = { meadow: 0x8fae5b, loam: 0x6b4f3a, scree: 0x8f8c84, thicket: 0x3c6b3a };
const FEATURE_COLOR: Record<Feature, number> = { grove: 0x1f4a2a, crag: 0x5d5a55 };

export function hexToWorld(q: number, r: number): { x: number; y: number } {
  return { x: HEX * SQRT3 * (q + r / 2), y: HEX * 1.5 * r };
}

/** World point to the axial hex that contains it (cube rounding). */
export function worldToHex(x: number, y: number): { q: number; r: number } {
  const fq = ((SQRT3 / 3) * x - y / 3) / HEX;
  const fr = ((2 / 3) * y) / HEX;
  const fs = -fq - fr;
  let q = Math.round(fq);
  let r = Math.round(fr);
  const s = Math.round(fs);
  const dq = Math.abs(q - fq);
  const dr = Math.abs(r - fr);
  const ds = Math.abs(s - fs);
  if (dq > dr && dq > ds) q = -r - s;
  else if (dr > ds) r = -q - s;
  return { q: q + 0, r: r + 0 };
}

function hexPoints(cx: number, cy: number, size: number): number[] {
  const pts: number[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 180) * (60 * i - 30);
    pts.push(cx + size * Math.cos(a), cy + size * Math.sin(a));
  }
  return pts;
}

export interface Camera {
  x: number;
  y: number;
  zoom: number;
}

/** The settlement board: one Graphics per hex, created once and redrawn in place, inside a pannable, zoomable world. */
export class BoardView {
  readonly world = new Container();
  readonly tileLayer = new Container();
  private readonly overlay = new Graphics();
  private readonly front = new Container();
  private tileViews: Graphics[] = [];
  private board: Board | null = null;
  selected: number | null = null;

  constructor() {
    this.tileLayer.label = "tiles";
    this.world.addChild(this.front, this.tileLayer, this.overlay);
  }

  setBoard(board: Board): void {
    if (!this.board || this.board.tiles.length !== board.tiles.length) {
      this.tileLayer.removeChildren().forEach((c) => c.destroy());
      this.tileViews = board.tiles.map((t) => {
        const g = new Graphics();
        g.label = `hex-${t.id}`;
        return this.tileLayer.addChild(g);
      });
      this.drawFront(board);
    }
    this.board = board;
    board.tiles.forEach((t) => this.drawTile(this.tileViews[t.id]!, t, t.id === board.hearth));
    this.drawOverlay();
  }

  private drawFront(board: Board): void {
    this.front.removeChildren().forEach((c) => c.destroy());
    const top = hexToWorld(0, -board.radius).y - HEX * 1.9;
    const width = HEX * SQRT3 * (board.radius * 2 + 1);
    const band = new Graphics().rect(-width / 2, top - 4, width, 8).fill({ color: 0xb5483b, alpha: 0.8 });
    const label = new Text({ text: "FRONT", style: { fill: 0xe8dcc0, fontSize: 16, fontFamily: "system-ui", fontWeight: "600", letterSpacing: 4 } });
    label.anchor.set(0.5, 1);
    label.position.set(0, top - 8);
    this.front.addChild(band, label);
  }

  private drawTile(g: Graphics, t: BoardTile, hearth: boolean): void {
    const { x, y } = hexToWorld(t.q, t.r);
    g.clear();
    g.poly(hexPoints(x, y, HEX - 1.5)).fill({ color: TILE_COLOR[t.type], alpha: t.colonized ? 1 : 0.4 });
    if (t.feature) {
      const c = FEATURE_COLOR[t.feature];
      if (t.feature === "grove") {
        for (const [dx, dy] of [[-10, 4], [10, 4], [0, -10]] as const) g.circle(x + dx, y + dy, 11).fill(c);
      } else {
        g.poly([x - 18, y + 12, x - 4, y - 16, x + 6, y - 2, x + 12, y - 10, x + 20, y + 12]).fill(c);
      }
    }
    if (t.type === "scree" && !t.feature) for (const [dx, dy] of [[-12, 8], [6, -10], [12, 10]] as const) g.circle(x + dx, y + dy, 3.5).fill(0x6e6b65);
    if (t.type === "thicket" && !t.feature) for (const [dx, dy] of [[-10, -6], [8, 6], [-2, 12]] as const) g.circle(x + dx, y + dy, 5).fill(0x2a4f29);
    if (t.type === "loam" && !t.feature) for (const dy of [-10, 0, 10]) g.rect(x - 16, y + dy - 1.5, 32, 3).fill(0x553e2d);
    if (hearth) {
      g.rect(x - 16, y - 4, 32, 18).fill(0x7a4e2d);
      g.poly([x - 21, y - 3, x, y - 20, x + 21, y - 3]).fill(0xb5483b);
      g.rect(x - 4, y + 4, 8, 10).fill(0x2b1d12);
    }
    if (t.colonized) g.poly(hexPoints(x, y, HEX - 3)).stroke({ width: 3, color: 0xe8dcc0, alpha: 0.9 });
  }

  private drawOverlay(): void {
    this.overlay.clear();
    const t = this.selected === null ? undefined : this.board?.tiles[this.selected];
    if (!t) return;
    const { x, y } = hexToWorld(t.q, t.r);
    this.overlay.poly(hexPoints(x, y, HEX - 2)).stroke({ width: 4, color: 0xf2c14e });
  }

  select(id: number | null): void {
    this.selected = id;
    this.drawOverlay();
  }

  /** Board extent in world units, including the front band. */
  bounds(): { x: number; y: number; width: number; height: number } {
    const r = this.board?.radius ?? 4;
    const w = HEX * SQRT3 * (2 * r + 1);
    const top = hexToWorld(0, -r).y - HEX * 1.9 - 28;
    const bottom = hexToWorld(0, r).y + HEX;
    return { x: -w / 2, y: top, width: w, height: bottom - top };
  }

  pick(worldX: number, worldY: number): BoardTile | undefined {
    const h = worldToHex(worldX, worldY);
    return this.board?.tiles.find((t) => t.q === h.q && t.r === h.r);
  }
}
