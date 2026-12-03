import { Application, Container, Graphics, Text } from "pixi.js";
import {
  RULES, asPlayerId, applyCommand, claimCost, createMatch, resolveTurn,
  type Biome, type Command, type MatchState, type Tile,
} from "@clanfall/core";

// 0.0.0 hot-seat prototype: the opponent passes every turn and the sim runs in the browser.
// The async PVP milestone swaps this for the server API (see docs/PLAN.md, 0.4.0).
const ME = asPlayerId("you");
const RIVAL = asPlayerId("rival");
const BIOME_COLOR: Record<Biome, number> = { plains: 0x8fae5b, forest: 0x2f6b3a, mountain: 0x7a7468, coast: 0x3d7ea6 };
const OWNER_COLOR = { [ME]: 0xc9a24a, [RIVAL]: 0xb5483b } as Record<string, number>;

const app = new Application();
await app.init({ resizeTo: window, background: "#10141a", antialias: true, autoDensity: true, resolution: Math.min(window.devicePixelRatio, 2) });
document.body.appendChild(app.canvas);

let state: MatchState = createMatch(Date.now() & 0x7fffffff, [ME, RIVAL]);
let queued: Command[] = [];
const board = new Container();
app.stage.addChild(board);
const hud = document.getElementById("hud")!;

function preview(): MatchState {
  return queued.reduce((s, c) => { const r = applyCommand(s, ME, c); return r.ok ? r.value : s; }, state);
}

function drawTile(tile: Tile, size: number, s: MatchState): Container {
  const g = new Graphics()
    .roundRect(0, 0, size - 4, size - 4, 8)
    .fill(BIOME_COLOR[tile.biome]);
  if (tile.owner) g.stroke({ width: 4, color: OWNER_COLOR[tile.owner] ?? 0xffffff });
  const c = new Container();
  c.addChild(g);
  c.x = (tile.id % RULES.mapSize) * size;
  c.y = Math.floor(tile.id / RULES.mapSize) * size;
  c.eventMode = "static"; // pointer events cover mouse and touch
  c.cursor = "pointer";
  c.on("pointertap", () => {
    const cmd: Command = { type: "claim", tile: tile.id };
    if (applyCommand(s, ME, cmd).ok) { queued.push(cmd); render(); }
  });
  return c;
}

function render(): void {
  const s = preview();
  board.removeChildren().forEach((c) => c.destroy({ children: true }));
  const size = Math.floor(Math.min(app.screen.width, app.screen.height - 80) / RULES.mapSize);
  for (const t of s.tiles) board.addChild(drawTile(t, size, s));
  board.x = (app.screen.width - size * RULES.mapSize) / 2;
  board.y = (app.screen.height - size * RULES.mapSize) / 2;
  const me = s.clans.find((c) => c.id === ME)!;
  const r = me.resources;
  hud.textContent = `Turn ${s.turn} · food ${r.food} · wood ${r.wood} · gold ${r.gold} · renown ${r.renown} · next claim ${claimCost(s, me)} wood · queued ${queued.length}`;
}

document.getElementById("end-turn")!.addEventListener("click", () => {
  state = resolveTurn(state, new Map([[ME, queued], [RIVAL, []]])).state;
  queued = [];
  render();
});

const title = new Text({ text: "Clanfall 0.0.0", style: { fill: 0xe8dcc0, fontSize: 14 } });
title.anchor.set(0, 1);
app.stage.addChild(title);
const placeTitle = () => { title.x = 8; title.y = app.screen.height - 8; };
app.renderer.on("resize", () => { placeTitle(); render(); });
placeTitle();
render();
