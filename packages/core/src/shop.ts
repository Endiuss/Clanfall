// The shop: four offers a round drawn from the run's own random stream, with rarity odds by season.
// Weighted draws with no depletion (0.7.0 Q3): any structure can be offered again.
import { nextInt, type RngState } from "./rng.js";
import { RULES } from "./rules.js";
import { RARITIES, STRUCTURES, STRUCTURE_KINDS, type Rarity, type StructureKind } from "./structures.js";
import type { RunState, Shop } from "./types.js";

export type Season = keyof typeof RULES.shop.odds;
export const SEASONS: readonly Season[] = ["thaw", "bloom", "harvest", "frostmoon"];

/** The season of a round. Seasons arrive in 0.11.0; until then every round is Thaw. */
export function seasonOf(_round: number): Season {
  return "thaw";
}

/** Structures of a rarity the shop can offer. */
export function poolOf(rarity: Rarity): StructureKind[] {
  return STRUCTURE_KINDS.filter((k) => STRUCTURES[k].rarity === rarity);
}

/** Roll a rarity with the season's odds (percent, summing to 100). */
export function rollRarity(rng: RngState, season: Season): [Rarity, RngState] {
  const odds = RULES.shop.odds[season];
  const [roll, next] = nextInt(rng, 100);
  let acc = 0;
  for (let i = 0; i < RARITIES.length; i++) {
    acc += odds[i]!;
    if (roll < acc) return [RARITIES[i]!, next];
  }
  return [RARITIES[0]!, next];
}

/** One offer: a rarity by the odds, then a structure of that rarity (or the nearest lower rarity that has any). */
export function drawOffer(rng: RngState, season: Season): [StructureKind, RngState] {
  const [rarity, r1] = rollRarity(rng, season);
  let i = RARITIES.indexOf(rarity);
  while (i > 0 && poolOf(RARITIES[i]!).length === 0) i--;
  const pool = poolOf(RARITIES[i]!);
  const [pick, r2] = nextInt(r1, pool.length);
  return [pool[pick]!, r2];
}

/** A full set of offers. */
export function drawShop(rng: RngState, season: Season): { offers: StructureKind[]; rng: RngState } {
  const offers: StructureKind[] = [];
  let r = rng;
  for (let i = 0; i < RULES.shop.size; i++) {
    const [k, next] = drawOffer(r, season);
    offers.push(k);
    r = next;
  }
  return { offers, rng: r };
}

/** Silver for the next reroll this round: 1, 2, 4, 8, 12, then 12 each (0.7.0 Q2). */
export function rerollPrice(rerolls: number): number {
  const ladder = RULES.shop.reroll;
  return ladder[Math.min(rerolls, ladder.length - 1)]!;
}

/** The shop stream's first state for a run seed: its own stream, independent of the board's. */
export function shopSeed(seed: number): RngState {
  return (seed ^ 0x5b0ff1e5) | 0;
}

/** Redraw every offer from the run's shop stream. */
export function restock(state: RunState, shop: Partial<Shop> = {}): RunState {
  const d = drawShop(state.shopRng, seasonOf(state.round));
  return { ...state, shop: { offers: d.offers, locked: false, rerolls: 0, ...shop }, shopRng: d.rng };
}
