// Player-facing description of every game element. The wiki (tools/wiki.ts) and later the client's
// tooltips read this, so names, text and numbers never drift from the rules. Numbers come from RULES only.
import { RULES } from "./rules.js";
import type { Biome, Job, Resources } from "./types.js";

export type ResourceKey = keyof Resources;

export interface ResourceInfo {
  name: string;
  icon: string;
  summary: string;
  start: number;
}

export interface JobInfo {
  name: string;
  icon: string;
  summary: string;
  produces: ResourceKey;
  perTick: number;
}

export interface BiomeInfo {
  name: string;
  icon: string;
  summary: string;
}

export const RESOURCE_ORDER: readonly ResourceKey[] = ["food", "wood", "gold", "renown"];

export const RESOURCES: Readonly<Record<ResourceKey, ResourceInfo>> = {
  food: {
    name: "Food",
    icon: "icon.resource.food",
    summary: "Feeds villagers. Every villager eats each tick; at zero food the clan starves and its woodcutters and miners stop working.",
    start: RULES.startingResources.food,
  },
  wood: {
    name: "Wood",
    icon: "icon.resource.wood",
    summary: "Spent to claim new territory. Each claim costs more than the last.",
    start: RULES.startingResources.wood,
  },
  gold: {
    name: "Gold",
    icon: "icon.resource.gold",
    summary: "Mined from the hills. Stored for buildings, trade and the army in later versions.",
    start: RULES.startingResources.gold,
  },
  renown: {
    name: "Renown",
    icon: "icon.resource.renown",
    summary: "The clan's fame. Every owned tile adds renown each tick; the higher renown leads the match.",
    start: RULES.startingResources.renown,
  },
};

export const JOB_INFO: Readonly<Record<Job, JobInfo>> = {
  farmer: {
    name: "Farmer",
    icon: "icon.job.farmer",
    summary: "Works the fields. The only source of food, so keep enough farmers to feed everyone.",
    produces: "food",
    perTick: RULES.foodPerFarmer,
  },
  woodcutter: {
    name: "Woodcutter",
    icon: "icon.job.woodcutter",
    summary: "Fells trees for wood, which pays for new territory. Idle while the clan is starving.",
    produces: "wood",
    perTick: RULES.woodPerWoodcutter,
  },
  miner: {
    name: "Miner",
    icon: "icon.job.miner",
    summary: "Digs gold. Idle while the clan is starving.",
    produces: "gold",
    perTick: RULES.goldPerMiner,
  },
};

export const BIOME_INFO: Readonly<Record<Biome, BiomeInfo>> = {
  plains: {
    name: "Plains",
    icon: "tile.plains",
    summary: "Open grassland. Every clan's capital starts on plains.",
  },
  forest: {
    name: "Forest",
    icon: "tile.forest",
    summary: "Birch and pine woods.",
  },
  mountain: {
    name: "Mountain",
    icon: "tile.mountain",
    summary: "Rocky high ground.",
  },
  coast: {
    name: "Coast",
    icon: "tile.coast",
    summary: "Shoreline facing the cold sea.",
  },
};

/** Wood needed to claim one more tile when the clan already owns `owned` tiles. */
export function claimCostFor(owned: number): number {
  return owned * RULES.claimWoodPerOwnedTile;
}
