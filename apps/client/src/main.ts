import { Application } from "pixi.js";
import {
  STRUCTURES, STRUCTURE_KINDS, battleSeed, hexDistance, kinPrice, priceOf, sideOf, structureAt, trainingSide,
  type Command, type CommandError, type StructureKind,
} from "@clanfall/core";
import { BattleMode } from "./battle-mode.ts";
import { BoardView, hexToWorld, HEX } from "./board-view.ts";
import { CameraControl, attachPointerInput } from "./camera.ts";
import { installDebugApi } from "./debug.ts";
import { InspectPanel, inspectInfo, type InspectAction } from "./inspect.ts";
import { onPress } from "./press.ts";
import { Session } from "./session.ts";

// URL params: ?seed=<int> fixes the run (tests, bug reports); ?debug=1 exposes window.__game in builds.
const params = new URLSearchParams(location.search);
const seedParam = Number.parseInt(params.get("seed") ?? "", 10);
const HUD_TOP = 64;
const TRAY_H = 104;
const FIT_MAX_ZOOM = 1.4;
const DRAG_PX = 6;

/** The refusal reason the HUD shows, in player words. */
export const REFUSAL: Record<CommandError, string> = {
  "unknown-command": "That is not something you can do.",
  "unknown-structure": "There is no such structure.",
  "no-such-structure": "That structure is gone.",
  "no-such-tile": "That is off the board.",
  "tile-not-colonized": "Build only on colonized hexes. Spend a Kin to colonize first.",
  "tile-occupied": "Something already stands there.",
  "tile-is-feature": "Nothing can be built on a Grove or Crag.",
  "tile-already-colonized": "That hex is already colonized.",
  "tile-not-adjacent": "Colonize only next to your settlement.",
  "not-enough-silver": "Not enough Silver.",
  "no-free-kin": "No free Kin. Buy one first.",
  "kin-cap-reached": "That structure is fully staffed.",
  "no-kin-to-remove": "No Kin works there.",
  "takes-no-kin": "That structure takes no Kin.",
};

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
const inspect = new InspectPanel(byTestId("inspect-panel"), () => select(null), onInspectAction);
const message = byTestId("hud-message");
const sellZone = byTestId("sell-zone");
const tray = byTestId("tray");
byTestId("version").textContent = `Clanfall ${__APP_VERSION__}`;

const battleMode = new BattleMode(app, () => { view.world.visible = true; render(); fit(); }, HUD_TOP);

/** Leave the settlement for a battle against the training settlement (bots from 0.8.0). */
function fight(): void {
  placing = null;
  select(null);
  view.world.visible = false;
  const st = session.state;
  battleMode.preview(battleSeed(st.seed, st.round), sideOf(st), trainingSide());
}

/** The card tapped for tap-to-place, or null. */
let placing: StructureKind | null = null;

function say(text: string): void {
  message.textContent = text;
}

function apply(cmd: Command): { ok: true } | { ok: false; error: CommandError } {
  const r = session.apply(cmd);
  say(r.ok ? "" : REFUSAL[r.error]);
  render();
  return r;
}

function select(id: number | null): void {
  view.select(id);
  inspect.show(id === null ? null : inspectInfo(session.state, id));
}

function onInspectAction(a: InspectAction): void {
  const id = view.selected;
  if (id === null) return;
  const uid = structureAt(session.state, id)?.uid ?? -1;
  if (a === "colonize") apply({ type: "colonize", tile: id });
  else if (a === "sell") apply({ type: "sell", uid });
  else apply({ type: a, uid });
}

/** Fit the colonized area plus two rings around it, the part of the board a player works with. */
function fit(): void {
  const b = session.state.board;
  const reach = Math.max(...b.tiles.filter((t) => t.colonized).map((t) => hexDistance(t, { q: 0, r: 0 }))) + 2;
  const r = Math.min(b.radius, reach);
  const w = HEX * Math.sqrt(3) * (2 * r + 1);
  const top = hexToWorld(0, -r).y - HEX;
  camera.fit({ x: -w / 2, y: top, width: w, height: hexToWorld(0, r).y + HEX - top }, HUD_TOP, FIT_MAX_ZOOM, TRAY_H);
}

function buildTray(): void {
  tray.replaceChildren(
    ...STRUCTURE_KINDS.map((k) => {
      const s = STRUCTURES[k];
      const card = document.createElement("div");
      card.className = "card";
      card.dataset["testid"] = `card-${k}`;
      card.setAttribute("role", "button");
      card.setAttribute("aria-pressed", "false");
      card.title = `${s.name}: ${s.text}`;
      card.innerHTML = `<div class="name"></div><div class="meta"></div><div class="text"></div>`;
      card.querySelector(".name")!.textContent = s.name;
      card.querySelector(".meta")!.textContent = `${priceOf(k)} Silver · ${s.rarity} · ${s.tags.join(", ")}`;
      card.querySelector(".text")!.textContent = s.text;
      attachCardDrag(card, k);
      return card;
    }),
  );
}

function render(): void {
  const st = session.state;
  view.setBoard(st.board, st.structures);
  byTestId("hud-seed").textContent = String(st.seed);
  byTestId("hud-round").textContent = String(st.round);
  byTestId("hud-silver").textContent = String(st.silver);
  byTestId("hud-insight").textContent = String(st.insight);
  byTestId("hud-kin").textContent = String(st.kinFree);
  byTestId("kin-price").textContent = String(kinPrice(st.kinBought));
  for (const k of STRUCTURE_KINDS) {
    const card = byTestId(`card-${k}`);
    card.dataset["afford"] = st.silver >= priceOf(k) ? "1" : "0";
    card.setAttribute("aria-pressed", String(placing === k));
  }
  select(view.selected);
}

function setPlacing(k: StructureKind | null): void {
  placing = k;
  say(k ? `Tap a colonized hex to build ${STRUCTURES[k].name}.` : "");
  render();
}

const canvasPoint = (clientX: number, clientY: number) => {
  const r = app.canvas.getBoundingClientRect();
  return { x: clientX - r.left, y: clientY - r.top };
};
const overSell = (clientX: number, clientY: number): boolean => {
  if (clientX < 0) return false;
  const r = sellZone.getBoundingClientRect();
  return r.width > 0 && clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom;
};
const overTray = (clientY: number): boolean => clientY >= tray.getBoundingClientRect().top;
function hexUnder(clientX: number, clientY: number): number | null {
  const p = canvasPoint(clientX, clientY);
  const w = camera.toWorld(p.x, p.y);
  return view.pick(w.x, w.y)?.id ?? null;
}
function ghostAt(kind: StructureKind, clientX: number, clientY: number, kin = 0, level = 1): void {
  const p = canvasPoint(clientX, clientY);
  const w = camera.toWorld(p.x, p.y);
  view.showGhost({ kind, kin, level }, w.x, w.y);
}

/** A card: tap to arm tap-to-place, or drag it onto a hex to build there. */
function attachCardDrag(card: HTMLElement, kind: StructureKind): void {
  let start: { x: number; y: number } | null = null;
  let dragging = false;
  card.addEventListener("pointerdown", (e) => {
    card.setPointerCapture?.(e.pointerId);
    start = { x: e.clientX, y: e.clientY };
    dragging = false;
  });
  card.addEventListener("pointermove", (e) => {
    if (!start) return;
    if (!dragging && Math.hypot(e.clientX - start.x, e.clientY - start.y) > DRAG_PX) dragging = true;
    if (dragging) ghostAt(kind, e.clientX, e.clientY);
  });
  const end = (e: PointerEvent) => {
    if (!start) return;
    start = null;
    view.showGhost(null);
    if (!dragging) {
      if (e.type === "pointerup") setPlacing(placing === kind ? null : kind);
      return;
    }
    dragging = false;
    if (e.type !== "pointerup" || overTray(e.clientY)) return;
    const id = hexUnder(e.clientX, e.clientY);
    if (id === null) return;
    placing = null;
    if (apply({ type: "buy", kind, tile: id }).ok) select(id);
  };
  card.addEventListener("pointerup", end);
  card.addEventListener("pointercancel", end);
}

attachPointerInput(app.canvas, camera, {
  tap(sx, sy) {
    if (battleMode.active) return;
    const w = camera.toWorld(sx, sy);
    const t = view.pick(w.x, w.y);
    if (placing && t) {
      const kind = placing;
      placing = null;
      if (apply({ type: "buy", kind, tile: t.id }).ok) select(t.id);
      return;
    }
    select(t && t.id !== view.selected ? t.id : null);
  },
  dragStart(sx, sy) {
    if (battleMode.active) return true; // swallow drags: the battlefield does not pan in 0.6.0
    const w = camera.toWorld(sx, sy);
    const t = view.pick(w.x, w.y);
    const s = t ? structureAt(session.state, t.id) : undefined;
    if (!s) return false;
    view.dragging = s.uid;
    document.body.dataset["dragging"] = "1";
    render();
    return true;
  },
  dragMove(_sx, _sy, cx, cy) {
    const s = session.state.structures.find((x) => x.uid === view.dragging);
    if (!s || battleMode.active) return;
    ghostAt(s.kind, cx, cy, s.kin, s.level);
    sellZone.dataset["hot"] = overSell(cx, cy) ? "1" : "0";
  },
  dragEnd(_sx, _sy, cx, cy) {
    const uid = view.dragging;
    view.dragging = null;
    view.showGhost(null);
    delete document.body.dataset["dragging"];
    sellZone.dataset["hot"] = "0";
    const s = session.state.structures.find((x) => x.uid === uid);
    if (!s || cx < 0) return render();
    if (overSell(cx, cy)) {
      apply({ type: "sell", uid: s.uid });
      return;
    }
    const id = hexUnder(cx, cy);
    if (id === null || id === s.tile) return render();
    if (apply({ type: "move", uid: s.uid, tile: id }).ok) select(id);
  },
});

onPress(byTestId("buy-kin"), () => apply({ type: "buyKin" }));
onPress(byTestId("next-round"), () => apply({ type: "nextRound" }));
onPress(byTestId("fight"), fight);
window.addEventListener("keydown", (e) => { if (e.key === "Escape") setPlacing(null); });

app.renderer.on("resize", fit);
buildTray();
render();
fit();

if (import.meta.env.DEV || params.has("debug")) {
  installDebugApi({
    app,
    view,
    camera,
    getSession: () => session,
    setSession: (s) => { session = s; view.selected = null; placing = null; say(""); render(); fit(); },
    select,
    fit,
    apply,
    battleMode,
    fight,
  });
}
const battleParam = params.get("battle");
if (battleParam !== null && (import.meta.env.DEV || params.has("debug"))) {
  const { goldenSides } = await import("./golden.ts");
  const g = goldenSides(Number(battleParam));
  view.world.visible = false;
  battleMode.preview(g.seed, g.a, g.b);
}
// One frame after the first render, so screenshots and taps never hit an empty canvas.
requestAnimationFrame(() => { document.body.dataset["ready"] = "1"; });
