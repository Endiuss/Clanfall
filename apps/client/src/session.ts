import { createRun, type RunState } from "@clanfall/core";

/** Same shape `tools/replay.ts` reads, so a run played in the browser can be replayed in Node. */
export interface RunLog {
  seed: number;
  commands: unknown[];
}

/** One run in the browser: the current state and the command log that rebuilds it from the seed. */
export class Session {
  state: RunState;
  readonly log: RunLog;

  constructor(seed: number) {
    this.state = createRun(seed);
    this.log = { seed: this.state.seed, commands: [] };
  }
}
