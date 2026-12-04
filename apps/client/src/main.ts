import { Application } from "pixi.js";
import {
  STRUCTURES, RULES, bestStructure, fightOf, hexDistance, kinPrice, mergeTarget, placementPreview, previewText, priceOf, rerollPrice, structureAt,
  type Command, type CommandError, type StructureKind,
} from "@clanfall/core";
import { BattleMode } from "./battle-mode.ts";
import { BoardView, hexToWorld, HEX } from "./board-view.ts";
import { CameraControl, attachPointerInput } from "./camera.ts";
import type { DragPreview } from "./debug-api.ts";
import { installDebugApi } from "./debug.ts";
import { InspectPanel, inspectInfo, type InspectAction } from "./inspect.ts";
import { onPress } from "./press.ts";
import { Session } from "./session.ts";

// URL params: ?seed=<int> fixes the run (tests, bug reports); ?debug=1 exposes window.__game in builds.
const params = new URLSearchParams(location.search);
const seedParam = Number.parseInt(params.get("seed") ?? "", 10);
const HUD_TOP = 64;
/** Width the shop column takes on the right, read from the page so CSS stays the one source. */
const shopWidth = (): number => Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--shop-w")) || 0;
const FIT_MAX_ZOOM = 1.4;
const DRAG_PX = 6;

/** The refusal reason the HUD shows, in player words. */
export const REFUSAL: Record<CommandError, string> = {
  "unknown-command": "That is not something you can do.",
  "no-such-offer": "That shop slot is empty.",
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
  "run-over": "This run is over. Start a new run.",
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

const newSeed = (): number => Date.now() & 0x7fffffff;
// ?seed starts that run; otherwise the saved run resumes (0.8.0 Q3), or a new one starts.
let session = Number.isFinite(seedParam) ? new Session(seedParam) : (Session.load() ?? new Session(newSeed()));
session.save();
const view = new BoardView();
app.stage.addChild(view.world);
const camera = new CameraControl(view.world, () => app.screen);
const inspect = new InspectPanel(byTestId("inspect-panel"), () => select(null), onInspectAction);
const message = byTestId("hud-message");
const sellZone = byTestId("sell-zone");
const tray = byTestId("tray");
byTestId("version").textContent = `Clanfall ${__APP_VERSION__}`;

/** True while the battle on screen is this round's fight: leaving it applies the `fight` command. */
let pendingFight = false;
const battleMode = new BattleMode(app, () => {
  view.world.visible = true;
  if (pendingFight) {
    pendingFight = false;
    const before = session.state;
    if (apply({ type: "fight" }).ok) say(fightMessage(before));
  }
  render();
  fit();
}, HUD_TOP);

/** What the last battle changed, in player words. */
function fightMessage(before: { trophies: number; hearths: number; phase: string }): string {
  const st = session.state;
  const last = st.history.at(-1);
  if (!last) return "";
  if (last.lastStand) return last.result === "win" ? "Last Stand won: one Hearth is back." : last.result === "loss" ? "" : "Draw: the Last Stand goes on.";
  if (last.result === "draw") return "Draw: nothing gained, nothing lost.";
  if (last.result === "win") return st.phase === "won" ? "" : `Victory: Trophy ${st.trophies} of ${RULES.run.trophiesToWin}.`;
  return st.phase === "last-stand" ? "Defeat: your last Hearth is gone." : `Defeat: ${before.hearths - st.hearths} Hearth lost, ${st.hearths} left.`;
}

/** Leave the settlement for this round's battle against the bot settlement. */
function fight(): void {
  if (session.state.phase === "won" || session.state.phase === "lost") return;
  placing = null;
  select(null);
  view.world.visible = false;
  const f = fightOf(session.state);
  pendingFight = true;
  battleMode.preview(f.seed, f.a, f.b);
}

/** Forget the current run and start a new one. */
function newRun(seed = newSeed()): void {
  session = new Session(seed);
  session.save();
  battleMode.newRun();
  view.selected = null;
  placing = null;
  say("");
  render();
  fit();
}

/** The shop slot tapped for tap-to-place, or null. */
let placing: number | null = null;

function say(text: string): void {
  message.textContent = text;
}

function apply(cmd: Command): { ok: true } | { ok: false; error: CommandError } {
  const r = session.apply(cmd);
  if (r.ok) session.save();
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
  camera.fit({ x: -w / 2, y: top, width: w, height: hexToWorld(0, r).y + HEX - top }, HUD_TOP, FIT_MAX_ZOOM, 0, shopWidth());
}

/** The shop row: reroll and lock controls, then one card per offer slot. Card contents are filled by render(). */
function buildTray(): void {
  const controls = document.createElement("div");
  controls.className = "shop-controls";
  controls.innerHTML = `<button data-testid="reroll">Reroll <span data-testid="reroll-price"></span></button><button data-testid="lock" aria-pressed="false">Lock</button>`;
  const cards = Array.from({ length: RULES.shop.size }, (_, slot) => {
    const card = document.createElement("div");
    card.className = "card";
    card.dataset["testid"] = `shop-${slot}`;
    card.setAttribute("role", "button");
    card.setAttribute("aria-pressed", "false");
    card.tabIndex = 0;
    card.innerHTML = `<div class="name"></div><div class="meta"><span class="price"></span><span class="tags"></span></div><div class="text"></div><div class="badge" data-testid="merge-badge-${slot}"></div>`;
    attachCardDrag(card, slot);
    return card;
  });
  tray.replaceChildren(controls, ...cards);
  onPress(byTestId("reroll"), () => apply({ type: "reroll" }));
  onPress(byTestId("lock"), () => apply({ type: "lock" }));
}

/** The structure a shop slot offers, or null once bought. */
const offerAt = (slot: number): StructureKind | null => session.state.shop.offers[slot] ?? null;

function renderShop(): void {
  const st = session.state;
  byTestId("reroll-price").textContent = String(rerollPrice(st.shop.rerolls));
  byTestId("reroll").dataset["afford"] = st.silver >= rerollPrice(st.shop.rerolls) ? "1" : "0";
  byTestId("lock").setAttribute("aria-pressed", String(st.shop.locked));
  byTestId("lock").textContent = st.shop.locked ? "Locked" : "Lock";
  st.shop.offers.forEach((k, slot) => {
    const card = byTestId(`shop-${slot}`);
    card.setAttribute("aria-pressed", String(placing === slot));
    const badge = card.querySelector<HTMLElement>(".badge")!;
    if (!k) {
      card.dataset["kind"] = "";
      card.dataset["rarity"] = "";
      card.dataset["afford"] = "0";
      card.dataset["sold"] = "1";
      card.title = "Sold";
      card.querySelector(".name")!.textContent = "Sold";
      card.querySelector(".price")!.textContent = "";
      card.querySelector(".tags")!.replaceChildren();
      card.querySelector(".text")!.textContent = "";
      badge.textContent = "";
      return;
    }
    const info = STRUCTURES[k];
    const target = mergeTarget(st, k);
    card.dataset["kind"] = k;
    card.dataset["rarity"] = info.rarity;
    card.dataset["afford"] = st.silver >= priceOf(k) ? "1" : "0";
    card.dataset["sold"] = "0";
    card.title = `${info.name}: ${info.text}`;
    card.querySelector(".name")!.textContent = info.name;
    card.querySelector(".price")!.textContent = `${priceOf(k)} Silver`;
    card.querySelector(".tags")!.replaceChildren(...info.tags.map((tag) => {
      const chip = document.createElement("span");
      chip.className = "chip";
      chip.dataset["tag"] = tag;
      chip.textContent = tag.charAt(0).toUpperCase() + tag.slice(1);
      return chip;
    }));
    card.querySelector(".text")!.textContent = info.text;
    badge.textContent = target ? `Merge → Lv ${target.level + 1}` : "";
  });
}

/** Buy a slot. A copy of something you own merges into it (and pulses); otherwise it is placed on the tile. */
function buy(slot: number, tile?: number): void {
  const k = offerAt(slot);
  const target = k ? mergeTarget(session.state, k) : undefined;
  placing = null;
  const r = apply(tile === undefined ? { type: "buy", slot } : { type: "buy", slot, tile });
  if (!r.ok) return;
  if (target) {
    view.pulse(target.uid, app.ticker);
    say(`${STRUCTURES[target.kind].name} is now level ${target.level + 1}.`);
    select(target.tile);
  } else if (tile !== undefined) select(tile);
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
  byTestId("hud-trophies").textContent = String(st.trophies);
  byTestId("hud-trophies-goal").textContent = String(RULES.run.trophiesToWin);
  byTestId("hud-hearths").textContent = String(st.hearths);
  byTestId("fight").textContent = st.phase === "last-stand" ? "Last Stand" : "Fight";
  byTestId("last-stand").hidden = st.phase !== "last-stand";
  document.body.dataset["phase"] = st.phase;
  renderEnd();
  renderShop();
  select(view.selected);
}

/** The end screen once the run is won or lost. */
function renderEnd(): void {
  const st = session.state;
  const over = st.phase === "won" || st.phase === "lost";
  byTestId("end-screen").hidden = !over || battleMode.active;
  if (!over) return;
  const title = byTestId("end-title");
  title.textContent = st.phase === "won" ? "Victory!" : "Defeat";
  title.dataset["phase"] = st.phase;
  const wins = st.history.filter((h) => h.result === "win").length;
  const losses = st.history.filter((h) => h.result === "loss").length;
  byTestId("end-record").textContent = `${st.trophies} Trophies · ${st.hearths} Hearths · ${wins} won, ${losses} lost`;
  byTestId("end-rounds").textContent = String(st.round);
  const best = bestStructure(st);
  byTestId("end-best").textContent = best ? `${best.name} (${best.points})` : "none";
}

function setPlacing(slot: number | null): void {
  const k = slot === null ? null : offerAt(slot);
  placing = k ? slot : null;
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
const overTray = (clientX: number, clientY: number): boolean => {
  const r = tray.getBoundingClientRect();
  return clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom;
};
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

/** The drag preview on screen now (0.9.0): what the placement under the pointer would give and get. */
let preview: DragPreview | null = null;

/** Can a structure (uid `except`, if it already stands) be put on this hex? Same rules as the build and move commands. */
function placeable(id: number, except?: number): boolean {
  const st = session.state;
  const t = st.board.tiles[id];
  if (!t || !t.colonized || t.feature || id === st.board.hearth) return false;
  const other = structureAt(st, id);
  return !other || other.uid === except;
}

/** Preview a new structure of `kind` (or the standing one `uid`) on the hex under the pointer, or clear it off the board. */
function previewAt(what: { kind: StructureKind } | { uid: number }, clientX: number, clientY: number): void {
  const id = overTray(clientX, clientY) ? null : hexUnder(clientX, clientY);
  if (id === null || !placeable(id, "uid" in what ? what.uid : undefined)) return clearPreview();
  if (preview?.tile === id) return;
  const st = session.state;
  // The same input the battle deploys from (sideOf): board and structures.
  const lines = placementPreview({ board: st.board, structures: st.structures }, what, id)
    .map((l) => ({ ...l, bonus: { ...l.bonus }, text: previewText(l.bonus, l.silver, l.insight) }));
  preview = { tile: id, lines };
  view.showPreview(lines);
}
function clearPreview(): void {
  if (preview === null) return;
  preview = null;
  view.showPreview(null);
}

/** A tap (or Enter/Space) on a shop card: merge into the copy you own, or arm tap-to-place. */
function tapCard(slot: number): void {
  const kind = offerAt(slot);
  if (!kind) return;
  if (mergeTarget(session.state, kind)) buy(slot);
  else setPlacing(placing === slot ? null : slot);
}

/** A shop card: tap to merge (or arm tap-to-place), or drag it onto a hex to build there. */
function attachCardDrag(card: HTMLElement, slot: number): void {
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
    const kind = offerAt(slot);
    if (dragging && kind) {
      const target = mergeTarget(session.state, kind);
      ghostAt(kind, e.clientX, e.clientY, 0, target ? target.level + 1 : 1);
      if (!target) previewAt({ kind }, e.clientX, e.clientY);
    }
  });
  // Keyboard: Enter or Space does what a tap does (merge, or arm tap-to-place).
  card.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    tapCard(slot);
  });
  const end = (e: PointerEvent) => {
    if (!start) return;
    start = null;
    view.showGhost(null);
    clearPreview();
    const kind = offerAt(slot);
    if (!dragging) {
      if (e.type === "pointerup") tapCard(slot);
      return;
    }
    dragging = false;
    if (e.type !== "pointerup" || overTray(e.clientX, e.clientY)) return;
    const id = hexUnder(e.clientX, e.clientY);
    if (id === null || !kind) return;
    buy(slot, id);
  };
  card.addEventListener("pointerup", end);
  card.addEventListener("pointercancel", end);
}

attachPointerInput(app.canvas, camera, {
  tap(sx, sy) {
    if (battleMode.active) return;
    const w = camera.toWorld(sx, sy);
    const t = view.pick(w.x, w.y);
    if (placing !== null && t) {
      buy(placing, t.id);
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
    const selling = overSell(cx, cy);
    sellZone.dataset["hot"] = selling ? "1" : "0";
    if (selling) clearPreview();
    else previewAt({ uid: s.uid }, cx, cy);
  },
  dragEnd(_sx, _sy, cx, cy) {
    const uid = view.dragging;
    view.dragging = null;
    view.showGhost(null);
    clearPreview();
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
onPress(byTestId("new-run"), () => newRun());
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
    setSession: (s) => { session = s; session.save(); battleMode.newRun(); view.selected = null; placing = null; say(""); render(); fit(); },
    select,
    fit,
    apply,
    battleMode,
    fight,
    preview: () => preview,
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
