import { RULES } from "./rules.js";
import type { Clan, MatchState } from "./types.js";

export function ownedTiles(state: MatchState, clan: Clan): number {
  return state.tiles.filter((t) => t.owner === clan.id).length;
}

/** One production tick for one clan. Food is clamped at zero; starvation costs output, not villagers (yet). */
export function produce(state: MatchState, clan: Clan): Clan {
  const r = clan.resources;
  const food = r.food + clan.jobs.farmer * RULES.foodPerFarmer - clan.villagers * RULES.foodPerVillager;
  const starving = food < 0;
  const output = starving ? 0 : 1;
  return {
    ...clan,
    resources: {
      food: Math.max(0, food),
      wood: r.wood + clan.jobs.woodcutter * RULES.woodPerWoodcutter * output,
      gold: r.gold + clan.jobs.miner * RULES.goldPerMiner * output,
      renown: r.renown + ownedTiles(state, clan) * RULES.renownPerTile,
    },
  };
}

/** Advance the idle/incremental economy by n ticks. */
export function advance(state: MatchState, ticks: number): MatchState {
  let s = state;
  for (let i = 0; i < ticks; i++) {
    s = { ...s, tick: s.tick + 1, clans: s.clans.map((c) => produce(s, c)) };
  }
  return s;
}
