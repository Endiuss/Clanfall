import { Application } from "pixi.js";
import { hexDistance } from "@clanfall/core";
import { BoardView, hexToWorld, HEX } from "./board-view.ts";
import { CameraControl, attachPointerInput } from "./camera.ts";
import { installDebugApi } from "./debug.ts";
import { InspectPanel, inspectInfo } from "./inspect.ts";
import { Session } from "./session.ts";

// URL params: ?seed=<int> fixes the run (tests, bug reports); ?debug=1 exposes window.__game in builds.
const params = new URLSearchParams(location.search);
const seedParam = Number.parseInt(params.get("seed") ?? "", 10);
const HUD_TOP = 44;
const FIT_MAX_ZOOM = 1.4;

const app = new Application();
await app.init({ resizeTo: window, background: "#10141a", antialias: true, autoDensity: true, resolution: Math.min(window.devicePixelRatio, 2) });
app.canvas.dataset["testid"] = "board";
document.body.prepend(app.canvas);

const byTestId = <T extends HTMLElement = HTMLElement>(id: string): T => {
  const el = document.querySelector<T>(`[data-testid="${id}"]`);
  if (!el) throw new Error(`missing [data-testid="${id}"]`);
  return el;
};

let session = new Session(Number.isFinite(seedParam) ? seedParam : Date.now() & 0x7fffffff);
const view = new BoardView();
app.stage.addChild(view.world);
const camera = new CameraControl(view.world, () => app.screen);
const inspect = new InspectPanel(byTestId("inspect-panel"), () => select(null));
byTestId("version").textContent = `Clanfall ${__APP_VERSION__}`;

function select(id: number | null): void {
  view.select(id);
  inspect.show(id === null ? null : inspectInfo(session.state.board, id));
}

/** Fit the colonized area plus two rings around it, the part of the board a player works with. */
function fit(): void {
  const b = session.state.board;
  const reach = Math.max(...b.tiles.filter((t) => t.colonized).map((t) => hexDistance(t, { q: 0, r: 0 }))) + 2;
  const r = Math.min(b.radius, reach);
  const w = HEX * Math.sqrt(3) * (2 * r + 1);
  const top = hexToWorld(0, -r).y - HEX;
  camera.fit({ x: -w / 2, y: top, width: w, height: hexToWorld(0, r).y + HEX - top }, HUD_TOP, FIT_MAX_ZOOM);
}

function render(): void {
  view.setBoard(session.state.board);
  byTestId("hud-seed").textContent = String(session.state.seed);
  select(view.selected);
}

attachPointerInput(app.canvas, camera, (sx, sy) => {
  const w = camera.toWorld(sx, sy);
  const t = view.pick(w.x, w.y);
  select(t && t.id !== view.selected ? t.id : null);
});

app.renderer.on("resize", fit);
render();
fit();

if (import.meta.env.DEV || params.has("debug")) {
  installDebugApi({
    app,
    view,
    camera,
    getSession: () => session,
    setSession: (s) => { session = s; view.selected = null; render(); fit(); },
    select,
    fit,
  });
}
// One frame after the first render, so screenshots and taps never hit an empty canvas.
requestAnimationFrame(() => { document.body.dataset["ready"] = "1"; });
