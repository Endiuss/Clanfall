import { Application, Container, Graphics } from "pixi.js";
import { JOBS, RULES, claimCost, type Biome, type Command, type Job, type MatchState, type Tile } from "@clanfall/core";
import { installDebugApi } from "./debug.ts";
import { Session } from "./session.ts";

// Hot-seat prototype: the rival passes every turn and the sim runs in the browser.
// The async PVP milestone swaps this for the server API (see docs/PLAN.md).
// URL params: ?seed=<int> fixes the map (tests, bug reports); ?debug=1 exposes window.__game in builds.
const params = new URLSearchParams(location.search);
const seedParam = Number.parseInt(params.get("seed") ?? "", 10);
const BIOME_COLOR: Record<Biome, number> = { plains: 0x8fae5b, forest: 0x2f6b3a, mountain: 0x7a7468, coast: 0x3d7ea6 };
const PLAYER_COLORS = [0xc9a24a, 0xb5483b] as const;

const app = new Application();
await app.init({ resizeTo: window, background: "#10141a", antialias: true, autoDensity: true, resolution: Math.min(window.devicePixelRatio, 2) });
app.canvas.dataset["testid"] = "board";
document.body.prepend(app.canvas);

let session = new Session(Number.isFinite(seedParam) ? seedParam : Date.now() & 0x7fffffff);
const board = new Container();
app.stage.addChild(board);
const layout = { size: 0, x: 0, y: 0 };

const byTestId = <T extends HTMLElement = HTMLElement>(id: string): T => {
  const el = document.querySelector<T>(`[data-testid="${id}"]`);
  if (!el) throw new Error(`missing [data-testid="${id}"]`);
  return el;
};
const hudMessage = byTestId("hud-message");
const jobsPanel = byTestId("jobs-panel");
const jobButtons = new Map<Job, { dec: HTMLButtonElement; inc: HTMLButtonElement; count: HTMLElement }>();
for (const job of JOBS) {
  const row = document.createElement("div");
  row.className = "row";
  row.innerHTML = `<span class="name">${job}</span>`
    + `<button data-testid="job-${job}-dec" aria-label="One less ${job}">−</button>`
    + `<span class="count" data-testid="job-${job}-count">0</span>`
    + `<button data-testid="job-${job}-inc" aria-label="One more ${job}">+</button>`;
  jobsPanel.appendChild(row);
  const dec = row.querySelector<HTMLButtonElement>(`[data-testid="job-${job}-dec"]`)!;
  const inc = row.querySelector<HTMLButtonElement>(`[data-testid="job-${job}-inc"]`)!;
  const count = row.querySelector<HTMLElement>(`[data-testid="job-${job}-count"]`)!;
  dec.addEventListener("click", () => queueAssign(job, -1));
  inc.addEventListener("click", () => queueAssign(job, +1));
  jobButtons.set(job, { dec, inc, count });
}
byTestId("version").textContent = `Clanfall ${__APP_VERSION__}`;

function myClan(s: MatchState) {
  return s.clans.find((c) => c.id === session.me)!;
}

function idle(s: MatchState): number {
  const clan = myClan(s);
  return clan.villagers - JOBS.reduce((n, j) => n + clan.jobs[j], 0);
}

function queue(cmd: Command): void {
  const r = session.queue(cmd);
  hudMessage.textContent = r.ok ? "" : r.error;
  render();
}

function queueAssign(job: Job, delta: number): void {
  queue({ type: "assign", job, count: myClan(session.preview()).jobs[job] + delta });
}

// One Graphics per tile for the whole session, redrawn in place. Rebuilding the board on every render
// leaked about 150 KB of heap per turn (found by e2e/perf.spec.ts "memory").
const tileViews: Graphics[] = [];
for (let id = 0; id < RULES.mapSize * RULES.mapSize; id++) {
  const g = new Graphics();
  g.label = `tile-${id}`;
  g.eventMode = "static"; // pointer events cover mouse and touch
  g.cursor = "pointer";
  g.on("pointertap", () => queue({ type: "claim", tile: id as Tile["id"] }));
  tileViews.push(board.addChild(g));
}

function drawTile(g: Graphics, tile: Tile, size: number): void {
  g.clear().roundRect(0, 0, size - 4, size - 4, 8).fill(BIOME_COLOR[tile.biome]);
  const ownerIndex = tile.owner === null ? -1 : session.players.indexOf(tile.owner);
  if (ownerIndex >= 0) g.stroke({ width: 4, color: PLAYER_COLORS[ownerIndex] ?? 0xffffff });
  g.position.set((tile.id % RULES.mapSize) * size, Math.floor(tile.id / RULES.mapSize) * size);
}

function render(): void {
  const s = session.preview();
  const size = Math.floor(Math.min(app.screen.width, app.screen.height - 80) / RULES.mapSize);
  s.tiles.forEach((t, i) => drawTile(tileViews[i]!, t, size));
  board.x = Math.floor((app.screen.width - size * RULES.mapSize) / 2);
  board.y = Math.floor((app.screen.height - size * RULES.mapSize) / 2);
  Object.assign(layout, { size, x: board.x, y: board.y });

  const me = myClan(s);
  const r = me.resources;
  const hud: Record<string, number> = {
    "hud-turn": s.turn, "hud-food": r.food, "hud-wood": r.wood, "hud-gold": r.gold, "hud-renown": r.renown,
    "hud-claim-cost": claimCost(s, me), "hud-queued": session.queued.length,
  };
  for (const [id, v] of Object.entries(hud)) byTestId(id).textContent = String(v);
  const free = idle(s);
  byTestId("jobs-idle").textContent = String(free);
  for (const [job, b] of jobButtons) {
    b.count.textContent = String(me.jobs[job]);
    b.dec.disabled = me.jobs[job] === 0;
    b.inc.disabled = free === 0;
  }
}

byTestId("end-turn").addEventListener("click", () => {
  session.endTurn();
  hudMessage.textContent = "";
  render();
});

app.renderer.on("resize", render);
render();

if (import.meta.env.DEV || params.has("debug")) {
  installDebugApi({
    app,
    layout,
    getSession: () => session,
    setSession: (s) => { session = s; hudMessage.textContent = ""; },
    render,
  });
}
// One frame after the first render, so screenshots and taps never hit an empty canvas.
requestAnimationFrame(() => { document.body.dataset["ready"] = "1"; });
