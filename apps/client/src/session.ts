import { applyAll, applyCommand, createRun, type Command, type CommandError, type RunState } from "@clanfall/core";

/** Same shape `tools/replay.ts` reads, so a run played in the browser can be replayed in Node. */
export interface RunLog {
  seed: number;
  commands: Command[];
}

export const RUN_KEY = "clanfall.run";

/** One run in the browser: the current state and the command log that rebuilds it from the seed. */
export class Session {
  state: RunState;
  readonly log: RunLog;

  constructor(seed: number) {
    this.state = createRun(seed);
    this.log = { seed: this.state.seed, commands: [] };
  }

  /** Apply a command if it is valid; only accepted commands enter the log. */
  apply(cmd: Command): { ok: true } | { ok: false; error: CommandError } {
    const r = applyCommand(this.state, cmd);
    if (!r.ok) return r;
    this.state = r.value;
    this.log.commands.push(cmd);
    return { ok: true };
  }

  /** Keep the run in localStorage so a reload resumes it (until accounts, 0.15.0). */
  save(): void {
    try { localStorage.setItem(RUN_KEY, JSON.stringify(this.log)); } catch { /* storage full or blocked: the run still plays */ }
  }

  /** The saved run, replayed from its seed and log, or null. */
  static load(): Session | null {
    try {
      const raw = localStorage.getItem(RUN_KEY);
      if (!raw) return null;
      const log = JSON.parse(raw) as RunLog;
      return Number.isInteger(log.seed) && Array.isArray(log.commands) ? Session.fromLog(log) : null;
    } catch {
      return null;
    }
  }

  static fromLog(log: RunLog): Session {
    const s = new Session(log.seed);
    const out = applyAll(s.state, log.commands);
    s.state = out.state;
    const rejected = new Set(out.rejected.map((r) => r.index));
    s.log.commands.push(...log.commands.filter((_, i) => !rejected.has(i)));
    return s;
  }
}
