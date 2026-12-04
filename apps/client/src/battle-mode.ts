// Battle mode: preview the opponent, play the simulation at 1x / 2x / 4x, pause, skip, then show results.
// States: idle (the settlement) -> preview -> playing <-> paused -> done -> idle.
import type { Application } from "pixi.js";
import { RULES, STRUCTURES, createBattle, type BattleResult, type BattleSide, type BattleSim } from "@clanfall/core";
import { BattleView, sourceName } from "./battle-view.ts";
import { CameraControl } from "./camera.ts";
import type { BattleModeState, BattlePhase } from "./debug-api.ts";
import { nextPhase, ticksFor, type BattleAction } from "./battle-phase.ts";
import { onPress } from "./press.ts";

export const SPEEDS = [1, 2, 4] as const;
export type Speed = (typeof SPEEDS)[number];
const SPEED_KEY = "clanfall.battleSpeed";
const NUMBERS_KEY = "clanfall.battleNumbers";


const names = Object.fromEntries(Object.entries(STRUCTURES).map(([k, v]) => [k, v.name]));

export class BattleMode {
  readonly view = new BattleView();
  readonly camera: CameraControl;
  private phase: BattlePhase = "idle";
  private sim: BattleSim | null = null;
  private result: BattleResult | null = null;
  private sides: { a: BattleSide; b: BattleSide } | null = null;
  private speed: Speed;
  private acc = 0;
  private readonly el = (id: string) => document.querySelector<HTMLElement>(`[data-testid="${id}"]`)!;

  constructor(private readonly app: Application, private readonly onExit: () => void, private readonly topPx: number) {
    this.camera = new CameraControl(this.view.world, () => app.screen);
    this.view.world.visible = false;
    app.stage.addChild(this.view.world);
    const saved = Number(localStorage.getItem(SPEED_KEY));
    this.speed = (SPEEDS as readonly number[]).includes(saved) ? (saved as Speed) : 1;
    const num = localStorage.getItem(NUMBERS_KEY);
    this.view.showNumbers = num === null ? !matchMedia("(pointer: coarse)").matches : num === "1";
    onPress(this.el("battle-start"), () => this.start());
    for (const s of SPEEDS) onPress(this.el(`speed-${s}`), () => this.setSpeed(s));
    onPress(this.el("battle-pause"), () => this.togglePause());
    onPress(this.el("battle-skip"), () => this.skip());
    onPress(this.el("numbers-toggle"), () => this.setNumbers(!this.view.showNumbers));
    onPress(this.el("battle-back"), () => this.exit());
    app.ticker.add((t) => this.frame(t.deltaMS, t.deltaTime));
    app.renderer.on("resize", () => { if (this.phase !== "idle") this.fit(); });
  }

  get active(): boolean {
    return this.phase !== "idle";
  }

  /** Show both boards before the fight (Q3 of 0.6.0): the player sees the opponent, then presses Fight. */
  preview(seed: number, a: BattleSide, b: BattleSide): void {
    this.sides = { a, b };
    this.sim = createBattle(seed, a, b);
    this.result = null;
    this.acc = 0;
    this.view.load(this.sim, a, b);
    this.view.world.visible = true;
    this.fit();
    this.act("preview");
  }

  start(): void {
    this.act("start");
  }

  setSpeed(s: Speed): void {
    this.speed = s;
    localStorage.setItem(SPEED_KEY, String(s));
    this.render();
  }

  setNumbers(on: boolean): void {
    this.view.showNumbers = on;
    localStorage.setItem(NUMBERS_KEY, on ? "1" : "0");
    this.render();
  }

  togglePause(): void {
    this.act(this.phase === "paused" ? "resume" : "pause");
  }

  /** Run the rest of the simulation at once and show results on the next frame (or now). */
  skip(): void {
    if (!this.sim || (this.phase !== "playing" && this.phase !== "paused" && this.phase !== "preview")) return;
    while (!this.sim.done) this.sim.step();
    this.view.sync(this.sim, 100);
    this.finish();
  }

  exit(): void {
    this.view.clear();
    this.view.world.visible = false;
    this.sim = null;
    this.result = null;
    this.act("exit");
    this.onExit();
  }

  state(): BattleModeState {
    return {
      phase: this.phase,
      tick: this.sim?.tick ?? 0,
      speed: this.speed,
      numbers: this.view.showNumbers,
      result: this.result ? { winner: this.result.winner, ticks: this.result.ticks, hash: this.result.hash } : null,
      units: this.view.liveSprites(),
    };
  }

  fit(): void {
    this.camera.fit(this.view.bounds(), this.topPx, 1.2, 64);
  }

  private frame(ms: number, frames: number): void {
    if (!this.sim || this.phase !== "playing") {
      if (this.sim && this.phase !== "idle") this.view.sync(this.sim, frames);
      return;
    }
    const { ticks, acc } = ticksFor(this.acc, ms, RULES.battle.ticksPerSecond, this.speed);
    this.acc = acc;
    for (let i = 0; i < ticks && !this.sim.done; i++) this.view.effects(this.sim, this.sim.step());
    this.view.sync(this.sim, frames);
    this.renderClock();
    if (this.sim.done) this.finish();
  }

  private finish(): void {
    if (!this.sim || !this.sides) return;
    this.result = this.sim.result();
    this.act("end");
    const r = this.result;
    const winner = this.el("results-winner");
    winner.textContent = r.winner === "a" ? "Victory" : r.winner === "b" ? "Defeat" : "Draw";
    winner.dataset["winner"] = r.winner;
    this.el("results-time").textContent = `${(r.ticks / RULES.battle.ticksPerSecond).toFixed(1)} s`;
    const mine = r.stats.filter((s) => s.side === "a");
    const score = (s: (typeof mine)[number]) => s.damageDealt + s.healing;
    const best = mine.reduce((b, s) => (score(s) > score(b) ? s : b), mine[0]!);
    const body = this.el("results-rows");
    body.replaceChildren(
      ...mine.map((s) => {
        const tr = document.createElement("tr");
        tr.dataset["testid"] = `results-row-${s.source}`;
        if (s === best && score(s) > 0) tr.dataset["best"] = "1";
        for (const v of [sourceName(s.source, this.sides!.a.structures, names), s.damageDealt, s.damageTaken, s.healing, s.kills]) {
          const td = document.createElement("td");
          td.textContent = String(v);
          tr.appendChild(td);
        }
        return tr;
      }),
    );
  }

  private act(a: BattleAction): void {
    const p: BattlePhase = nextPhase(this.phase, a);
    this.phase = p;
    document.body.dataset["mode"] = p === "idle" ? "settlement" : "battle";
    this.render();
  }

  private renderClock(): void {
    const t = this.sim?.tick ?? 0;
    this.el("battle-clock").textContent = `${(t / RULES.battle.ticksPerSecond).toFixed(1)} s`;
  }

  private render(): void {
    const p = this.phase;
    this.el("battle-bar").hidden = p === "idle" || p === "done";
    this.el("battle-results").hidden = p !== "done";
    this.el("battle-start").hidden = p !== "preview";
    this.el("battle-pause").hidden = p === "preview";
    this.el("battle-pause").textContent = p === "paused" ? "Resume" : "Pause";
    for (const s of SPEEDS) this.el(`speed-${s}`).setAttribute("aria-pressed", String(this.speed === s));
    this.el("numbers-toggle").setAttribute("aria-pressed", String(this.view.showNumbers));
    this.renderClock();
  }
}
