// Structure catalog: every structure the shop can offer, as data. What each does is effect data (effects.ts, 0.9.0);
// its rules text is written from that data, never by hand. Names and numbers are Clanfall's own.
import { structureText } from "./effect-text.js";
import type { Effect } from "./effects.js";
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
  /** What it does, as effect data: values for levels 1, 2 and 3. */
  readonly effects: readonly Effect[];
  /** Rules text at level 1, written from the effect data; cards and the wiki show it. */
  readonly text: string;
}

const CATALOG: Readonly<Record<StructureKind, Omit<StructureInfo, "text">>> = {
  "spear-camp": {
    kind: "spear-camp", name: "Spear Camp", rarity: "common", tags: ["levy", "melee", "unit"], role: "camp", kinCap: 3,
    icon: "structure.spear-camp",
    effects: [{ shape: "give", stat: "crit", amount: [5, 10, 15], to: "melee" }],
  },
  "sling-camp": {
    kind: "sling-camp", name: "Sling Camp", rarity: "common", tags: ["levy", "ranged", "unit"], role: "camp", kinCap: 3,
    icon: "structure.sling-camp",
    effects: [],
  },
  "shieldwall-camp": {
    kind: "shieldwall-camp", name: "Shieldwall Camp", rarity: "common", tags: ["levy", "melee", "unit"], role: "camp", kinCap: 3,
    icon: "structure.shieldwall-camp",
    effects: [{ shape: "give", stat: "armor", amount: [2, 4, 6] }],
  },
  "herb-hut": {
    kind: "herb-hut", name: "Herb Hut", rarity: "common", tags: ["folk", "healer", "unit"], role: "camp", kinCap: 3,
    icon: "structure.herb-hut",
    effects: [],
  },
  field: {
    kind: "field", name: "Field", rarity: "common", tags: ["folk", "trade", "support"], role: "support", kinCap: 0,
    icon: "structure.field",
    effects: [{ shape: "income", currency: "silver", amount: [1, 2, 3] }, { shape: "give", stat: "hp", amount: [20, 40, 60] }, { shape: "give", stat: "hp", amount: [4, 8, 12], growth: true, where: { on: "loam", mode: "only" } }],
  },
  woodshed: {
    kind: "woodshed", name: "Woodshed", rarity: "common", tags: ["folk", "trade", "support"], role: "support", kinCap: 0,
    icon: "structure.woodshed",
    effects: [{ shape: "income", currency: "silver", amount: [1, 2, 3], where: { nextTo: "grove", mode: "only" } }, { shape: "give", stat: "damage", amount: [2, 4, 6], to: "ranged" }],
  },
  quarry: {
    kind: "quarry", name: "Quarry", rarity: "common", tags: ["folk", "trade"], role: "support", kinCap: 2,
    icon: "structure.quarry",
    effects: [{ shape: "income", currency: "silver", amount: [2, 4, 6], where: { on: "scree", mode: "only" } }, { shape: "income", currency: "silver", amount: [1, 2, 3], per: { kin: true, max: 2 }, where: { on: "scree", mode: "only" } }],
  },
  "watch-fire": {
    kind: "watch-fire", name: "Watch Fire", rarity: "common", tags: ["tower", "ranged"], role: "tower", kinCap: 0,
    icon: "structure.watch-fire",
    effects: [{ shape: "self", stat: "damage", amount: [2, 4, 6], per: { neighbour: "folk" } }],
  },
  "mead-hall": {
    kind: "mead-hall", name: "Mead Hall", rarity: "uncommon", tags: ["folk", "scholar", "support"], role: "support", kinCap: 0,
    icon: "structure.mead-hall",
    effects: [{ shape: "income", currency: "insight", amount: [1, 2, 3], per: { neighbour: "levy" } }, { shape: "give", stat: "regen", amount: [1, 2, 3] }],
  },
  smithy: {
    kind: "smithy", name: "Smithy", rarity: "uncommon", tags: ["folk", "support"], role: "support", kinCap: 0,
    icon: "structure.smithy",
    effects: [{ shape: "give", stat: "armor", amount: [1, 2, 3], per: { owned: "melee" }, where: { on: "scree", mode: "extra", extra: [2, 4, 6] } }],
  },
  "market-square": {
    kind: "market-square", name: "Market Square", rarity: "uncommon", tags: ["trade", "folk"], role: "support", kinCap: 0,
    icon: "structure.market-square",
    effects: [{ shape: "income", currency: "silver", amount: [2, 4, 6] }, { shape: "income", currency: "silver", amount: [1, 2, 3], per: { neighbour: "trade" } }],
  },
  "hunting-blind": {
    kind: "hunting-blind", name: "Hunting Blind", rarity: "uncommon", tags: ["folk", "trade", "support"], role: "support", kinCap: 0,
    icon: "structure.hunting-blind",
    effects: [{ shape: "income", currency: "silver", amount: [1, 2, 3], where: { on: "thicket", mode: "double" } }, { shape: "give", stat: "damage", amount: [3, 6, 9] }],
  },
  "boar-run": {
    kind: "boar-run", name: "Boar Run", rarity: "uncommon", tags: ["beast", "melee", "unit"], role: "camp", kinCap: 0, fixedUnits: 2,
    icon: "structure.boar-run",
    effects: [{ shape: "self", stat: "damage", amount: [4, 8, 12], per: { neighbour: "beast" } }],
  },
  "rune-stone": {
    kind: "rune-stone", name: "Rune Stone", rarity: "uncommon", tags: ["sacred", "scholar"], role: "support", kinCap: 0,
    icon: "structure.rune-stone",
    effects: [{ shape: "income", currency: "insight", amount: [1, 2, 3], where: { nextTo: "crag", mode: "only" } }, { shape: "give", stat: "mending", amount: [4, 8, 12], to: "healer" }],
  },
};

export const STRUCTURES: Readonly<Record<StructureKind, StructureInfo>> = Object.fromEntries(
  Object.entries(CATALOG).map(([k, info]) => [k, { ...info, text: structureText(info, 1) }]),
) as Record<StructureKind, StructureInfo>;

export const STRUCTURE_KINDS = Object.keys(STRUCTURES) as StructureKind[];

export function priceOf(kind: StructureKind): number {
  return RULES.economy.price[STRUCTURES[kind].rarity];
}
