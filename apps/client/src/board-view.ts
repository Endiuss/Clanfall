import { Container, Graphics, Text } from "pixi.js";
import { STRUCTURES, type Board, type BoardTile, type Feature, type Structure, type StructureKind, type TileType } from "@clanfall/core";

/** Hex circumradius in world units. Pointy-top: width sqrt(3)*S, row pitch 1.5*S. */
export const HEX = 40;
const SQRT3 = Math.sqrt(3);
export const ZOOM_MIN = 0.4;
export const ZOOM_MAX = 3;

export const TILE_COLOR: Record<TileType, number> = { meadow: 0x8fae5b, loam: 0x6b4f3a, scree: 0x8f8c84, thicket: 0x3c6b3a };
const FEATURE_COLOR: Record<Feature, number> = { grove: 0x1f4a2a, crag: 0x5d5a55 };
const ROLE_COLOR = { camp: 0xe07b39, tower: 0xb5483b, support: 0x4f7aa8 } as const;
/** Token rim by rarity, matching the shop card frames. */
export const RARITY_COLOR = { common: 0x10141a, uncommon: 0x4fb06a, rare: 0x4f8fd8, epic: 0xa66be0, legendary: 0xf2a33a } as const;

/** Two-letter marks on structure tokens until painted art exists (0.24.0). */
export const STRUCTURE_MARK: Record<StructureKind, string> = {
  "spear-camp": "SP", "sling-camp": "SL", "shieldwall-camp": "SW", "herb-hut": "HH",
  field: "FI", woodshed: "WS", quarry: "QU", "watch-fire": "WF",
  "mead-hall": "MH", smithy: "SM", "market-square": "MS", "hunting-blind": "HB", "boar-run": "BR", "rune-stone": "RS",
};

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

export function hexPoints(cx: number, cy: number, size: number): number[] {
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

/** One structure token: a disc in its role colour, a two-letter mark, Kin pips and level pips. */
export class Token extends Container {
  private readonly disc = new Graphics();
  private readonly mark = new Text({ text: "", style: { fill: 0x10141a, fontSize: 15, fontFamily: "system-ui", fontWeight: "700" } });

  constructor() {
    super();
    this.mark.anchor.set(0.5);
    this.mark.position.set(0, -2);
    this.addChild(this.disc, this.mark);
  }

  draw(s: Pick<Structure, "kind" | "kin" | "level">, ghost = false): void {
    const info = STRUCTURES[s.kind];
    this.disc.clear().circle(0, 0, 22).fill({ color: ROLE_COLOR[info.role], alpha: ghost ? 0.6 : 1 }).stroke({ width: info.rarity === "common" ? 2 : 3, color: RARITY_COLOR[info.rarity] });
    for (let i = 0; i < info.kinCap; i++) {
      const x = (i - (info.kinCap - 1) / 2) * 9;
      this.disc.circle(x, 14, 3.2).fill(i < s.kin ? 0xf2e6c8 : 0x2b2f36);
    }
    for (let i = 0; i < s.level; i++) this.disc.poly([-14 + i * 9, -17, -10 + i * 9, -23, -6 + i * 9, -17]).fill(0xf2c14e);
    this.mark.text = STRUCTURE_MARK[s.kind];
  }
}

/** The settlement board: one Graphics per hex, created once and redrawn in place, inside a pannable, zoomable world. */
export class BoardView {
  readonly world = new Container();
  readonly tileLayer = new Container();
  readonly structureLayer = new Container();
  private readonly overlay = new Graphics();
  private readonly front = new Container();
  private readonly ghost = new Token();
  /** Drag preview: rings on the hexes a placement would change and a label with the numbers on each (0.9.0). */
  readonly previewLayer = new Container();
  private tileViews: Graphics[] = [];
  private tokens = new Map<number, Token>();
  private board: Board | null = null;
  selected: number | null = null;
  /** Uid of the structure being dragged: its token follows the pointer instead of its hex. */
  dragging: number | null = null;

  constructor() {
    this.tileLayer.label = "tiles";
    this.structureLayer.label = "structures";
    this.ghost.visible = false;
    this.previewLayer.label = "preview";
    this.world.addChild(this.front, this.tileLayer, this.overlay, this.structureLayer, this.ghost, this.previewLayer);
  }

  setBoard(board: Board, structures: readonly Structure[]): void {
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
    this.drawStructures(structures);
    this.drawOverlay();
  }

  private drawStructures(structures: readonly Structure[]): void {
    const live = new Set(structures.map((s) => s.uid));
    for (const [uid, tok] of this.tokens) {
      if (!live.has(uid)) {
        tok.destroy({ children: true });
        this.tokens.delete(uid);
      }
    }
    for (const s of structures) {
      let tok = this.tokens.get(s.uid);
      if (!tok) {
        tok = this.structureLayer.addChild(new Token());
        tok.label = `structure-${s.uid}`;
        this.tokens.set(s.uid, tok);
      }
      tok.draw(s);
      const t = this.board!.tiles[s.tile]!;
      const p = hexToWorld(t.q, t.r);
      tok.position.set(p.x, p.y);
      tok.alpha = this.dragging === s.uid ? 0.35 : 1;
    }
  }

  /** A short grow-and-settle on a structure's token, for a merge. Returns false if the token is gone. */
  pulse(uid: number, ticker: { add(fn: () => void): unknown; remove(fn: () => void): unknown }): boolean {
    const tok = this.tokens.get(uid);
    if (!tok) return false;
    let f = 0;
    const step = (): void => {
      f++;
      tok.scale.set(1 + 0.35 * Math.sin((Math.PI * Math.min(f, 18)) / 18));
      if (f >= 18 || tok.destroyed) {
        if (!tok.destroyed) tok.scale.set(1);
        ticker.remove(step);
      }
    };
    ticker.add(step);
    return true;
  }

  /** Show a structure following the pointer (world units), or hide it with null. */
  showGhost(s: Pick<Structure, "kind" | "kin" | "level"> | null, x = 0, y = 0): void {
    this.ghost.visible = s !== null;
    if (!s) return;
    this.ghost.draw(s, true);
    this.ghost.position.set(x, y);
  }

  /** Show what a placement would give and get, one label per hex (placed hex in gold), or clear it with null. */
  showPreview(lines: readonly { tile: number; text: string; placed: boolean }[] | null): void {
    this.previewLayer.removeChildren().forEach((c) => c.destroy());
    if (!lines || !this.board) return;
    for (const l of lines) {
      const t = this.board.tiles[l.tile];
      if (!t) continue;
      const { x, y } = hexToWorld(t.q, t.r);
      const color = l.placed ? 0xf2c14e : 0x7fd06a;
      const ring = new Graphics().poly(hexPoints(x, y, HEX - 4)).stroke({ width: 3, color, alpha: 0.95 });
      ring.label = `preview-ring-${l.tile}`;
      this.previewLayer.addChild(ring);
      if (!l.text) continue;
      // Two words per line ("+20 HP", "+2 Arm"), so a label stays about one hex wide.
      const pairs = l.text.split(" ").reduce<string[]>((acc, w, i) => (i % 2 === 0 ? [...acc, w] : [...acc.slice(0, -1), `${acc.at(-1)} ${w}`]), []);
      const label = new Text({ text: pairs.join("\n"), style: { fill: color, fontSize: 12, fontFamily: "system-ui", fontWeight: "700", align: "center", lineHeight: 13, stroke: { color: 0x10141a, width: 4 } } });
      // Below the token, on top of the ghost, so the numbers stay readable under a dragged structure.
      label.anchor.set(0.5, 0);
      label.position.set(x, y + HEX * 0.38);
      label.label = `preview-${l.tile}`;
      this.previewLayer.addChild(label);
    }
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
