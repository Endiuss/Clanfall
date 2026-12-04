// Rules text written from effect data (0.9.0 Q1): cards, inspect and the wiki all read these strings.
import type { ByLevel, Effect, Per, Stat, Where } from "./effects.js";
import { CAMP_UNIT, UNITS } from "./battle/units.js";
import { FEATURE_INFO, TILE_INFO } from "./catalog.js";
import { RULES } from "./rules.js";
import type { StructureInfo } from "./structures.js";

const STAT_NAME: Record<Stat, string> = { hp: "Health", damage: "Damage", armor: "Armor", crit: "Crit", regen: "Regen", mending: "Mending" };
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** One level's number, or "a/b/c" when no level is given and the levels differ. */
export function amountText(a: ByLevel, level?: number): string {
  if (level !== undefined) return String(a[Math.min(Math.max(level, 1), 3) - 1]);
  return a[0] === a[1] && a[1] === a[2] ? String(a[0]) : a.join("/");
}

function statText(stat: Stat, amount: string): string {
  return stat === "crit" ? `+${amount}% Crit` : `+${amount} ${STAT_NAME[stat]}`;
}

function perText(per: Per | undefined): string {
  if (!per) return "";
  if ("neighbour" in per) return ` per neighbouring ${cap(per.neighbour)} structure`;
  if ("owned" in per) return ` per ${cap(per.owned)} structure you own`;
  if ("emptyHex" in per) return " per empty colonized hex";
  if ("silver" in per) return ` per ${per.silver} Silver held`;
  return ` per Kin working it (at most ${per.max})`;
}

function placeName(w: Where): string {
  return "nextTo" in w ? `next to a ${FEATURE_INFO[w.nextTo].name}` : `on ${TILE_INFO[w.on].name}`;
}

/** The sentence for one effect, at a level or for all levels. */
export function effectText(e: Effect, level?: number, tower = false): string {
  const amount = amountText(e.amount, level);
  let body: string;
  if (e.shape === "income") body = `pays ${amount} ${e.currency === "silver" ? "Silver" : "Insight"} each round${perText(e.per)}`;
  else if (e.shape === "self") body = `${tower ? "it gets" : "its units get"} ${statText(e.stat, amount)}${perText(e.per)}`;
  else {
    const who = e.to ? `neighbouring ${cap(e.to)} units` : "neighbouring units";
    body = e.growth ? `${who} get ${statText(e.stat, amount)} more for each round it has stood` : `${who} get ${statText(e.stat, amount)}${perText(e.per)}`;
  }
  const w = e.where;
  if (!w) return `${cap(body)}.`;
  if (w.mode === "only") return `${cap(placeName(w))}: ${body}.`;
  if (w.mode === "double") return `${cap(body)}, doubled ${placeName(w)}.`;
  return `${cap(body)}; ${placeName(w)}, ${"extra" in w ? amountText(w.extra, level) : ""} more.`;
}

/** A structure's whole rules text: what it sends or shoots, then each effect. At a level, or all levels as a/b/c. */
export function structureText(info: Pick<StructureInfo, "kind" | "role" | "fixedUnits" | "effects">, level?: number): string {
  const parts: string[] = [];
  const unit = CAMP_UNIT[info.kind];
  if (unit) {
    const u = UNITS[unit];
    const st = RULES.battle.units[unit];
    parts.push(info.fixedUnits ? `Sends ${info.fixedUnits} ${u.plural}, no Kin needed.` : `Sends one ${u.name} per Kin.`);
    const range = st.range / RULES.battle.hexUnits;
    if (range >= 3) parts.push(st.heal > 0 ? `${u.plural} mend the most hurt ally in range ${range}.` : `${u.plural} attack from range ${range}.`);
  }
  if (info.role === "tower") {
    const t = RULES.battle.towers[info.kind as keyof typeof RULES.battle.towers];
    if (t) parts.push(`Shoots a bolt every ${t.attackTicks / RULES.battle.ticksPerSecond} seconds (range ${t.range / RULES.battle.hexUnits}).`);
  }
  for (const e of info.effects) parts.push(effectText(e, level, info.role === "tower"));
  return parts.join(" ");
}

const SHORT: Record<Stat, string> = { hp: "HP", damage: "Dmg", armor: "Arm", crit: "Crit", regen: "Regen", mending: "Mend" };
const signed = (n: number): string => (n > 0 ? `+${n}` : String(n));

/** A preview label such as "+20 HP +2 Arm +1 Silver": every non-zero stat and currency, in a fixed order. */
export function previewText(bonus: Record<Stat, number>, silver = 0, insight = 0): string {
  const parts: string[] = [];
  for (const k of ["hp", "damage", "armor", "crit", "regen", "mending"] as const) {
    if (bonus[k] !== 0) parts.push(k === "crit" ? `${signed(bonus[k])}% Crit` : `${signed(bonus[k])} ${SHORT[k]}`);
  }
  if (silver !== 0) parts.push(`${signed(silver)} Silver`);
  if (insight !== 0) parts.push(`${signed(insight)} Insight`);
  return parts.join(" ");
}
