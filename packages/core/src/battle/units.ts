// Battle units: names and words for each unit; their numbers live in RULES.battle.units.
import { RULES } from "../rules.js";
import type { StructureKind } from "../structures.js";

export type UnitKind = "spearman" | "slinger" | "shieldbearer" | "herbwife" | "boar" | "hearthwarden";
export const UNIT_KINDS: readonly UnitKind[] = ["spearman", "slinger", "shieldbearer", "herbwife", "boar", "hearthwarden"];

export interface UnitInfo {
  readonly kind: UnitKind;
  readonly name: string;
  /** The structure that sends it, or null for the Hearthwarden (sent by the Longhearth). */
  readonly from: StructureKind | null;
  readonly summary: string;
  readonly plural: string;
}

export const UNITS: Readonly<Record<UnitKind, UnitInfo>> = {
  spearman: { kind: "spearman", name: "Spearman", plural: "Spearmen", from: "spear-camp", summary: "Front-line levy with a long spear." },
  slinger: { kind: "slinger", name: "Slinger", plural: "Slingers", from: "sling-camp", summary: "Throws stones from far behind the line." },
  shieldbearer: { kind: "shieldbearer", name: "Shieldbearer", plural: "Shieldbearers", from: "shieldwall-camp", summary: "Slow, heavily armored, holds the line." },
  herbwife: { kind: "herbwife", name: "Herbwife", plural: "Herbwives", from: "herb-hut", summary: "Mends the most hurt ally in range; never attacks." },
  boar: { kind: "boar", name: "Boar", plural: "Boars", from: "boar-run", summary: "Fast, tough tusker that charges the nearest enemy." },
  hearthwarden: { kind: "hearthwarden", name: "Hearthwarden", plural: "Hearthwardens", from: null, summary: "Neutral guardian every Longhearth sends into battle until clans arrive." },
};

/** Which unit a camp sends, one per Kin staffing it. */
export const CAMP_UNIT: Partial<Record<StructureKind, UnitKind>> = {
  "spear-camp": "spearman",
  "sling-camp": "slinger",
  "shieldwall-camp": "shieldbearer",
  "herb-hut": "herbwife",
  "boar-run": "boar",
};

export type UnitStats = (typeof RULES.battle.units)[UnitKind];
export const unitStats = (k: UnitKind): UnitStats => RULES.battle.units[k];
