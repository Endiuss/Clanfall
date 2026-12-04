// Player-facing description of every game element. The wiki (tools/wiki.ts) and the client's panels read this,
// so names, text and numbers never drift from the rules. Numbers come from RULES only.
import { RULES } from "./rules.js";
import type { Feature, TileType } from "./types.js";

export interface TileInfo {
  name: string;
  icon: string;
  summary: string;
  /** Percent chance on a hex without a feature. */
  weight: number;
}

export interface FeatureInfo {
  name: string;
  icon: string;
  summary: string;
}

export const TILE_INFO: Readonly<Record<TileType, TileInfo>> = {
  meadow: {
    name: "Meadow",
    icon: "tile.meadow",
    summary: "Open grass. The plain ground most of a settlement stands on; nothing special grows here.",
    weight: RULES.board.tileWeights.meadow,
  },
  loam: {
    name: "Loam",
    icon: "tile.loam",
    summary: "Dark, rich soil. Fields and other growing things do better on Loam.",
    weight: RULES.board.tileWeights.loam,
  },
  scree: {
    name: "Scree",
    icon: "tile.scree",
    summary: "Loose stone and gravel. Quarries and smiths want Scree.",
    weight: RULES.board.tileWeights.scree,
  },
  thicket: {
    name: "Thicket",
    icon: "tile.thicket",
    summary: "Wild brush and brambles. Hunters and beasts thrive in a Thicket.",
    weight: RULES.board.tileWeights.thicket,
  },
};

export const FEATURE_INFO: Readonly<Record<Feature, FeatureInfo>> = {
  grove: {
    name: "Grove",
    icon: "feature.grove",
    summary: "A stand of old trees. Nothing can be built on it, but it counts as Terrain for its neighbours.",
  },
  crag: {
    name: "Crag",
    icon: "feature.crag",
    summary: "A rocky outcrop. Nothing can be built on it, but it counts as Terrain for its neighbours.",
  },
};

export const LONGHEARTH_INFO = {
  name: "Longhearth",
  icon: "structure.longhearth",
  summary: "The great hall at the centre of every settlement. It never moves and cannot be sold.",
} as const;
