// Structure catalog: every structure the shop can offer, as data. Effects other than income are described here
// and become live rules with the effect language in 0.9.0. Names and numbers are Clanfall's own.
import { RULES } from "./rules.js";

export type Rarity = "common" | "uncommon" | "rare" | "epic" | "legendary";
export const RARITIES: readonly Rarity[] = ["common", "uncommon", "rare", "epic", "legendary"];

export type Tag =
  | "levy" | "melee" | "ranged" | "healer" | "beast" | "arcane" | "sacred" | "folk" | "trade" | "scholar"
  | "tower" | "terrain" | "support" | "sellsword" | "unit" | "thane" | "hearth";
export const TAGS: readonly Tag[] = [
  "levy", "melee", "ranged", "healer", "beast", "arcane", "sacred", "folk", "trade", "scholar",
  "tower", "terrain", "support", "sellsword", "unit", "thane", "hearth",
];

/** camp: sends one unit per Kin staffed; tower: acts from its hex; support: buffs and income. */
export type Role = "camp" | "tower" | "support";

export type StructureKind =
  | "spear-camp" | "sling-camp" | "shieldwall-camp" | "herb-hut" | "field" | "woodshed" | "quarry" | "watch-fire"
  | "mead-hall" | "smithy" | "market-square" | "hunting-blind" | "boar-run" | "rune-stone";

export interface StructureInfo {
  readonly kind: StructureKind;
  readonly name: string;
  readonly rarity: Rarity;
  readonly tags: readonly Tag[];
  readonly role: Role;
  /** Most Kin it can hold: camps send one unit per Kin; a Quarry pays per Kin working. 0 = takes no Kin. */
  readonly kinCap: number;
  /** Camps that send a fixed number of units whatever their Kin (Boar Run). */
  readonly fixedUnits?: number;
  readonly icon: string;
  /** Rules text at level 1, shown on cards and in the wiki. */
  readonly text: string;
}

export const STRUCTURES: Readonly<Record<StructureKind, StructureInfo>> = {
  "spear-camp": {
    kind: "spear-camp", name: "Spear Camp", rarity: "common", tags: ["levy", "melee", "unit"], role: "camp", kinCap: 3,
    icon: "structure.spear-camp", text: "Sends one Spearman per Kin. Neighbouring Melee units get +5 Crit.",
  },
  "sling-camp": {
    kind: "sling-camp", name: "Sling Camp", rarity: "common", tags: ["levy", "ranged", "unit"], role: "camp", kinCap: 3,
    icon: "structure.sling-camp", text: "Sends one Slinger per Kin. Slingers throw stones from range 5.",
  },
  "shieldwall-camp": {
    kind: "shieldwall-camp", name: "Shieldwall Camp", rarity: "common", tags: ["levy", "melee", "unit"], role: "camp", kinCap: 3,
    icon: "structure.shieldwall-camp", text: "Sends one Shieldbearer per Kin. Neighbouring units get +15 Armor.",
  },
  "herb-hut": {
    kind: "herb-hut", name: "Herb Hut", rarity: "common", tags: ["folk", "healer", "unit"], role: "camp", kinCap: 3,
    icon: "structure.herb-hut", text: "Sends one Herbwife per Kin. Herbwives mend the most hurt ally in range 5.",
  },
  field: {
    kind: "field", name: "Field", rarity: "common", tags: ["folk", "trade", "support"], role: "support", kinCap: 0,
    icon: "structure.field", text: "Pays 1 Silver each round. Neighbouring units get +20 Health; on Loam, 4 more each round.",
  },
  woodshed: {
    kind: "woodshed", name: "Woodshed", rarity: "common", tags: ["folk", "trade", "support"], role: "support", kinCap: 0,
    icon: "structure.woodshed", text: "Next to a Grove: pays 1 Silver each round. Neighbouring Ranged units get +3 Damage.",
  },
  quarry: {
    kind: "quarry", name: "Quarry", rarity: "common", tags: ["folk", "trade"], role: "support", kinCap: 2,
    icon: "structure.quarry", text: "On Scree: pays 2 Silver each round, plus 1 for each Kin working it (at most 2).",
  },
  "watch-fire": {
    kind: "watch-fire", name: "Watch Fire", rarity: "common", tags: ["tower", "ranged"], role: "tower", kinCap: 0,
    icon: "structure.watch-fire", text: "Shoots a burning bolt every 2 seconds. +2 Damage per neighbouring Folk structure.",
  },
  "mead-hall": {
    kind: "mead-hall", name: "Mead Hall", rarity: "uncommon", tags: ["folk", "scholar", "support"], role: "support", kinCap: 0,
    icon: "structure.mead-hall", text: "Pays 1 Insight each round per neighbouring Levy structure. Neighbouring units get +1 Regen.",
  },
  smithy: {
    kind: "smithy", name: "Smithy", rarity: "uncommon", tags: ["folk", "support"], role: "support", kinCap: 0,
    icon: "structure.smithy", text: "Neighbouring units get +10 Armor per Melee structure you own; on Scree, 8 more.",
  },
  "market-square": {
    kind: "market-square", name: "Market Square", rarity: "uncommon", tags: ["trade", "folk"], role: "support", kinCap: 0,
    icon: "structure.market-square", text: "Pays 2 Silver each round, plus 1 per neighbouring Trade structure.",
  },
  "hunting-blind": {
    kind: "hunting-blind", name: "Hunting Blind", rarity: "uncommon", tags: ["folk", "trade", "support"], role: "support", kinCap: 0,
    icon: "structure.hunting-blind", text: "Pays 1 Silver each round, 2 on Thicket. Neighbouring units get +5 Damage.",
  },
  "boar-run": {
    kind: "boar-run", name: "Boar Run", rarity: "uncommon", tags: ["beast", "melee", "unit"], role: "camp", kinCap: 0, fixedUnits: 2,
    icon: "structure.boar-run", text: "Sends 2 Boars, no Kin needed. Boars get +4 Damage per neighbouring Beast structure.",
  },
  "rune-stone": {
    kind: "rune-stone", name: "Rune Stone", rarity: "uncommon", tags: ["sacred", "scholar"], role: "support", kinCap: 0,
    icon: "structure.rune-stone", text: "Next to a Crag: pays 1 Insight each round. Neighbouring Healers get +4 Mending.",
  },
};

export const STRUCTURE_KINDS = Object.keys(STRUCTURES) as StructureKind[];

export function priceOf(kind: StructureKind): number {
  return RULES.economy.price[STRUCTURES[kind].rarity];
}
