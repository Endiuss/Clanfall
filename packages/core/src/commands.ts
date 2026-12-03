import { RULES } from "./rules.js";
import { ownedTiles } from "./economy.js";
import { JOBS, type Clan, type Command, type CommandError, type MatchState, type PlayerId, type Result } from "./types.js";

function findClan(state: MatchState, id: PlayerId): Clan | undefined {
  return state.clans.find((c) => c.id === id);
}

function replaceClan(state: MatchState, clan: Clan): MatchState {
  return { ...state, clans: state.clans.map((c) => (c.id === clan.id ? clan : c)) };
}

/** Validate and apply one command. Pure: never mutates `state`. */
export function applyCommand(state: MatchState, player: PlayerId, cmd: Command): Result<MatchState, CommandError> {
  const clan = findClan(state, player);
  if (!clan) return { ok: false, error: "unknown-player" };

  switch (cmd.type) {
    case "assign": {
      if (!Number.isInteger(cmd.count) || cmd.count < 0) return { ok: false, error: "invalid-count" };
      const others = JOBS.filter((j) => j !== cmd.job).reduce((n, j) => n + clan.jobs[j], 0);
      if (others + cmd.count > clan.villagers) return { ok: false, error: "not-enough-villagers" };
      return { ok: true, value: replaceClan(state, { ...clan, jobs: { ...clan.jobs, [cmd.job]: cmd.count } }) };
    }
    case "claim": {
      const tile = state.tiles[cmd.tile];
      if (!tile) return { ok: false, error: "tile-not-found" };
      if (tile.owner !== null) return { ok: false, error: "tile-owned" };
      const adjacent = tile.neighbors.some((n) => state.tiles[n]?.owner === player);
      if (!adjacent) return { ok: false, error: "tile-not-adjacent" };
      const cost = claimCost(state, clan);
      if (clan.resources.wood < cost) return { ok: false, error: "not-enough-wood" };
      const tiles = state.tiles.map((t) => (t.id === tile.id ? { ...t, owner: player } : t));
      const paid: Clan = { ...clan, resources: { ...clan.resources, wood: clan.resources.wood - cost } };
      return { ok: true, value: replaceClan({ ...state, tiles }, paid) };
    }
  }
}

export function claimCost(state: MatchState, clan: Clan): number {
  return ownedTiles(state, clan) * RULES.claimWoodPerOwnedTile;
}
