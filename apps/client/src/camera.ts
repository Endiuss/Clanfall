import type { Container } from "pixi.js";
import { ZOOM_MAX, ZOOM_MIN, type Camera } from "./board-view.ts";

export const clampZoom = (z: number): number => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z));

/** Pan and zoom of one world container. `x, y` is where the world origin sits on screen, in CSS pixels. */
export class CameraControl {
  readonly cam: Camera = { x: 0, y: 0, zoom: 1 };

  constructor(private readonly world: Container, private readonly screen: () => { width: number; height: number }) {}

  apply(): void {
    this.world.position.set(this.cam.x, this.cam.y);
    this.world.scale.set(this.cam.zoom);
  }

  set(c: Partial<Camera>): void {
    Object.assign(this.cam, c);
    this.cam.zoom = clampZoom(this.cam.zoom);
    this.clampPan();
    this.apply();
  }

  /**
   * Centre the box (world units) in the screen area between `top` and `bottom` px from the edges, at the zoom that fits it,
   * at most `maxZoom` and at least `minZoom`. A view the player cannot pan (the battlefield) passes a lower `minZoom`
   * so the whole box stays visible on a short landscape screen.
   */
  fit(box: { x: number; y: number; width: number; height: number }, top: number, maxZoom: number, bottom = 0, right = 0, minZoom = ZOOM_MIN): void {
    const s = this.screen();
    const h = Math.max(1, s.height - top - bottom);
    const w = Math.max(1, s.width - right);
    const zoom = Math.min(ZOOM_MAX, Math.max(minZoom, Math.min(maxZoom, (w * 0.94) / box.width, (h * 0.94) / box.height)));
    this.cam.zoom = zoom;
    this.cam.x = w / 2 - (box.x + box.width / 2) * zoom;
    this.cam.y = top + h / 2 - (box.y + box.height / 2) * zoom;
    this.apply();
  }

  panBy(dx: number, dy: number): void {
    this.cam.x += dx;
    this.cam.y += dy;
    this.clampPan();
    this.apply();
  }

  /** Zoom by `factor` keeping the world point under (sx, sy) in place. */
  zoomAt(sx: number, sy: number, factor: number): void {
    const z = clampZoom(this.cam.zoom * factor);
    const wx = (sx - this.cam.x) / this.cam.zoom;
    const wy = (sy - this.cam.y) / this.cam.zoom;
    this.cam.zoom = z;
    this.cam.x = sx - wx * z;
    this.cam.y = sy - wy * z;
    this.clampPan();
    this.apply();
  }

  /** Keep the world origin (the Longhearth) on screen, so the board can never be lost. */
  private clampPan(): void {
    const s = this.screen();
    this.cam.x = Math.min(s.width, Math.max(0, this.cam.x));
    this.cam.y = Math.min(s.height, Math.max(0, this.cam.y));
  }

  toWorld(sx: number, sy: number): { x: number; y: number } {
    return { x: (sx - this.cam.x) / this.cam.zoom, y: (sy - this.cam.y) / this.cam.zoom };
  }

  toScreen(wx: number, wy: number): { x: number; y: number } {
    return { x: this.cam.x + wx * this.cam.zoom, y: this.cam.y + wy * this.cam.zoom };
  }
}

export interface PointerHandlers {
  /** A short press that did not move. Canvas-relative CSS px. */
  tap(sx: number, sy: number): void;
  /** A one-finger drag began at (sx, sy). Return true to own it (move a structure); false lets it pan. */
  dragStart?(sx: number, sy: number): boolean;
  dragMove?(sx: number, sy: number, clientX: number, clientY: number): void;
  dragEnd?(sx: number, sy: number, clientX: number, clientY: number): void;
}

/** Mouse and touch on the canvas: drag pans (or moves what dragStart claims), wheel and pinch zoom, a still press taps. */
export function attachPointerInput(el: HTMLElement, camera: CameraControl, h: PointerHandlers): void {
  const pointers = new Map<number, { x: number; y: number }>();
  let moved = 0;
  let pinch = 0;
  let start = { x: 0, y: 0 };
  let mode: "none" | "pan" | "drag" = "none";
  const local = (e: PointerEvent | WheelEvent) => {
    const r = el.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const spread = () => {
    const [a, b] = [...pointers.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };

  el.addEventListener("pointerdown", (e) => {
    el.setPointerCapture?.(e.pointerId);
    pointers.set(e.pointerId, local(e));
    if (pointers.size === 1) { moved = 0; mode = "none"; start = local(e); }
    if (pointers.size === 2) {
      pinch = spread();
      moved = Infinity;
      if (mode === "drag") h.dragEnd?.(-1, -1, -1, -1);
      mode = "pan";
    }
  });
  el.addEventListener("pointermove", (e) => {
    const prev = pointers.get(e.pointerId);
    if (!prev) return;
    const p = local(e);
    pointers.set(e.pointerId, p);
    if (pointers.size === 1) {
      moved += Math.hypot(p.x - prev.x, p.y - prev.y);
      if (moved <= 6) return;
      if (mode === "none") mode = h.dragStart?.(start.x, start.y) ? "drag" : "pan";
      if (mode === "drag") h.dragMove?.(p.x, p.y, e.clientX, e.clientY);
      else camera.panBy(p.x - prev.x, p.y - prev.y);
    } else if (pointers.size === 2) {
      const d = spread();
      const [a, b] = [...pointers.values()];
      if (pinch > 0 && d > 0 && a && b) camera.zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, d / pinch);
      pinch = d;
    }
  });
  const end = (e: PointerEvent) => {
    if (!pointers.has(e.pointerId)) return;
    const p = local(e);
    pointers.delete(e.pointerId);
    if (pointers.size === 0) {
      if (mode === "drag") h.dragEnd?.(p.x, p.y, e.type === "pointerup" ? e.clientX : -1, e.type === "pointerup" ? e.clientY : -1);
      else if (moved <= 6 && e.type === "pointerup") h.tap(p.x, p.y);
      mode = "none";
    }
    if (pointers.size < 2) pinch = 0;
  };
  el.addEventListener("pointerup", end);
  el.addEventListener("pointercancel", end);
  el.addEventListener("wheel", (e) => {
    e.preventDefault();
    const p = local(e);
    camera.zoomAt(p.x, p.y, Math.pow(1.0015, -e.deltaY));
  }, { passive: false });
}
