import { describe, expect, it } from "vitest";
import fc from "fast-check";
import {
  NO_BONUS, STATS, STRUCTURES, STRUCTURE_KINDS, applyCommand, boardNeighbors, createRun, effectSummary, effectText, effectValue, fights, withPlacement,
  amountText, generateBoard, incomeOf, placementPreview, previewText, resolveEffects, structureText,
  type Board, type Effect, type EffectInput, type Structure, type StructureKind,
} from "../src/index.js";

/** A board with chosen tile types and features, colonized everywhere, for placing structures freely. */
function board(seed = 3): Board {
  const b = generateBoard(seed);
  return { ...b, tiles: b.tiles.map((t) => ({ ...t, colonized: true, feature: null })) };
}
const centre = (b: Board) => b.hearth;
const ring = (b: Board) => boardNeighbors(b, centre(b));
const at = (b: Board, tile: number, patch: Partial<Board["tiles"][number]>): Board =>
  ({ ...b, tiles: b.tiles.map((t) => (t.id === tile ? { ...t, ...patch } : t)) });
const put = (uid: number, kind: StructureKind, tile: number, level = 1, kin = 0, age = 0): Structure => ({ uid, kind, tile, level, kin, age });
const one = (e: Effect, s: Structure, input: EffectInput) =>
  effectValue(e, s, input, boardNeighbors(input.board, s.tile).map((n) => input.structures.find((o) => o.tile === n)).filter((o): o is Structure => !!o));

describe("give", () => {
  it("neighbouring units get the amount; non-neighbours and non-fighters get nothing", () => {
    const b = board();
    const [n1, n2] = ring(b);
    const far = b.tiles.find((t) => !ring(b).includes(t.id) && t.id !== centre(b))!.id;
    const st = [put(1, "shieldwall-camp", centre(b)), put(2, "spear-camp", n1!), put(3, "field", n2!), put(4, "sling-camp", far)];
    const r = resolveEffects({ board: b, structures: st });
    expect(r.bonus.get(2)!.armor).toBe(2);
    expect(r.bonus.get(3)).toBeUndefined();
    expect(r.bonus.get(4)?.armor ?? 0).toBe(0);
    expect(r.grants.filter((g) => g.from === 1)).toEqual([{ from: 1, to: 2, stat: "armor", amount: 2 }]);
  });

  it("a tag filter limits who gets it (Spear Camp: Melee only)", () => {
    const b = board();
    const [n1, n2] = ring(b);
    const r = resolveEffects({ board: b, structures: [put(1, "spear-camp", centre(b)), put(2, "shieldwall-camp", n1!), put(3, "sling-camp", n2!)] });
    expect(r.bonus.get(2)!.crit).toBe(5);
    expect(r.bonus.get(3)?.crit ?? 0).toBe(0);
  });

  it("values follow the level table a/b/c", () => {
    const b = board();
    const [n1] = ring(b);
    for (const lvl of [1, 2, 3]) {
      const r = resolveEffects({ board: b, structures: [put(1, "field", centre(b), lvl), put(2, "spear-camp", n1!)] });
      expect(r.bonus.get(2)!.hp).toBe(20 * lvl);
    }
  });

  it("the same buff from two sources adds up (0.9.0 Q3)", () => {
    const b = board();
    const [n1] = ring(b);
    const others = boardNeighbors(b, n1!).filter((t) => t !== centre(b));
    const r = resolveEffects({ board: b, structures: [put(1, "field", centre(b)), put(2, "field", others[0]!), put(3, "spear-camp", n1!)] });
    expect(r.bonus.get(3)!.hp).toBe(40);
  });
});

describe("self and collect", () => {
  it("Watch Fire gets +2 Damage per neighbouring Folk structure", () => {
    const b = board();
    const [n1, n2, n3] = ring(b);
    const r = resolveEffects({ board: b, structures: [put(1, "watch-fire", centre(b)), put(2, "field", n1!), put(3, "herb-hut", n2!), put(4, "spear-camp", n3!)] });
    expect(r.bonus.get(1)!.damage).toBe(4);
  });

  it("Boar Run collects per neighbouring Beast, and counts another Boar Run", () => {
    const b = board();
    const [n1] = ring(b);
    const r = resolveEffects({ board: b, structures: [put(1, "boar-run", centre(b)), put(2, "boar-run", n1!)] });
    expect(r.bonus.get(1)!.damage).toBe(4);
    expect(r.bonus.get(2)!.damage).toBe(4);
  });
});

describe("count", () => {
  it("Smithy: +1 Armor per Melee structure owned anywhere, to neighbours", () => {
    const b = board();
    const [n1] = ring(b);
    const far = b.tiles.filter((t) => !ring(b).includes(t.id) && t.id !== centre(b)).map((t) => t.id);
    const st = [put(1, "smithy", centre(b)), put(2, "spear-camp", n1!), put(3, "shieldwall-camp", far[0]!), put(4, "boar-run", far[1]!), put(5, "sling-camp", far[2]!)];
    const r = resolveEffects({ board: b, structures: st });
    expect(r.bonus.get(2)!.armor).toBe(3);
  });

  it("per empty colonized hex and per Silver held", () => {
    const b = board();
    const s = put(1, "spear-camp", centre(b));
    const empty = b.tiles.filter((t) => t.colonized && t.id !== b.hearth && t.id !== s.tile).length;
    expect(one({ shape: "self", stat: "hp", amount: [1, 2, 3], per: { emptyHex: true } }, s, { board: b, structures: [s] })).toBe(empty);
    expect(one({ shape: "self", stat: "hp", amount: [1, 2, 3], per: { silver: 5 } }, s, { board: b, structures: [s], silver: 17 })).toBe(3);
    expect(one({ shape: "self", stat: "hp", amount: [1, 2, 3], per: { silver: 5 } }, s, { board: b, structures: [s] })).toBe(0);
  });

  it("per Kin working it, capped", () => {
    const b = at(board(), board().hearth, { type: "scree" });
    for (const kin of [0, 1, 2, 3]) {
      const r = resolveEffects({ board: b, structures: [put(1, "quarry", b.hearth, 1, kin)] });
      expect(r.income.get(1)!.silver).toBe(2 + Math.min(kin, 2));
    }
  });
});

describe("tile", () => {
  it("only: Quarry pays nothing off Scree; Woodshed only next to a Grove; Rune Stone only next to a Crag", () => {
    const b = board();
    const t = centre(b);
    const meadow = at(b, t, { type: "meadow" });
    expect(resolveEffects({ board: meadow, structures: [put(1, "quarry", t, 1, 2)] }).income.get(1)).toBeUndefined();
    expect(resolveEffects({ board: at(b, t, { type: "scree" }), structures: [put(1, "quarry", t)] }).income.get(1)!.silver).toBe(2);
    expect(resolveEffects({ board: meadow, structures: [put(1, "woodshed", t)] }).income.get(1)).toBeUndefined();
    expect(resolveEffects({ board: at(meadow, ring(b)[0]!, { feature: "grove" }), structures: [put(1, "woodshed", t)] }).income.get(1)!.silver).toBe(1);
    expect(resolveEffects({ board: at(meadow, ring(b)[0]!, { feature: "crag" }), structures: [put(1, "rune-stone", t)] }).income.get(1)!.insight).toBe(1);
  });

  it("double: Hunting Blind pays twice on Thicket", () => {
    const b = board();
    const t = centre(b);
    expect(resolveEffects({ board: at(b, t, { type: "meadow" }), structures: [put(1, "hunting-blind", t, 2)] }).income.get(1)!.silver).toBe(2);
    expect(resolveEffects({ board: at(b, t, { type: "thicket" }), structures: [put(1, "hunting-blind", t, 2)] }).income.get(1)!.silver).toBe(4);
  });

  it("extra: Smithy on Scree gives 2 more Armor", () => {
    const b = board();
    const t = centre(b);
    const [n1] = ring(b);
    const st = [put(1, "smithy", t), put(2, "spear-camp", n1!)];
    expect(resolveEffects({ board: at(b, t, { type: "meadow" }), structures: st }).bonus.get(2)!.armor).toBe(1);
    expect(resolveEffects({ board: at(b, t, { type: "scree" }), structures: st }).bonus.get(2)!.armor).toBe(3);
  });
});

describe("round (growth)", () => {
  it("Field on Loam gives +4 Health more for every round it has stood", () => {
    const b = board();
    const t = centre(b);
    const [n1] = ring(b);
    for (const age of [0, 1, 3]) {
      const loam = resolveEffects({ board: at(b, t, { type: "loam" }), structures: [put(1, "field", t, 1, 0, age), put(2, "spear-camp", n1!)] });
      expect(loam.bonus.get(2)!.hp).toBe(20 + 4 * age);
      const meadow = resolveEffects({ board: at(b, t, { type: "meadow" }), structures: [put(1, "field", t, 1, 0, age), put(2, "spear-camp", n1!)] });
      expect(meadow.bonus.get(2)!.hp).toBe(20);
    }
  });

  it("every round start ages each structure by one", () => {
    let s = createRun(1);
    s = { ...s, structures: [put(1, "field", ring(s.board)[0]!)] };
    const r = applyCommand(s, { type: "nextRound" });
    expect(r.ok && r.value.structures[0]!.age).toBe(1);
  });
});

describe("income", () => {
  it("incomeOf pays the Longhearth plus every income effect, one line per paying structure", () => {
    const s0 = createRun(4);
    const [a, b2] = ring(s0.board);
    const s = { ...s0, structures: [put(1, "field", a!, 2), put(2, "market-square", b2!)] };
    const inc = incomeOf(s);
    expect(inc.lines).toEqual([
      { source: "Longhearth", silver: 10, insight: 4 },
      { source: "Field", silver: 2, insight: 0 },
      { source: "Market Square", silver: 2 + 1, insight: 0 },
    ]);
    expect(inc.silver).toBe(15);
  });
});

describe("resolution properties", () => {
  const kinds = fc.constantFrom(...STRUCTURE_KINDS);
  const settlement = fc.tuple(fc.integer({ min: 0, max: 50 }), fc.array(fc.tuple(kinds, fc.integer({ min: 1, max: 3 }), fc.integer({ min: 0, max: 3 }), fc.integer({ min: 0, max: 5 })), { maxLength: 18 }))
    .map(([seed, list]) => {
      const b = board(seed);
      const tiles = b.tiles.map((t) => t.id).filter((id) => id !== b.hearth);
      return { board: b, structures: list.slice(0, tiles.length).map(([k, lvl, kin, age], i) => put(i + 1, k, tiles[(i * 7) % tiles.length]!, lvl, kin, age)) };
    })
    .filter((x) => new Set(x.structures.map((s) => s.tile)).size === x.structures.length);

  it("the result does not depend on the order of structures, and every value is a non-negative integer", () => {
    fc.assert(fc.property(settlement, fc.integer(), (input, shuffle) => {
      const a = resolveEffects(input);
      const rev = [...input.structures].sort((x, y) => ((x.uid * 31 + shuffle) % 97) - ((y.uid * 31 + shuffle) % 97));
      const b = resolveEffects({ ...input, structures: rev });
      expect([...b.bonus].sort((x, y) => x[0] - y[0])).toEqual([...a.bonus].sort((x, y) => x[0] - y[0]));
      expect([...b.income].sort((x, y) => x[0] - y[0])).toEqual([...a.income].sort((x, y) => x[0] - y[0]));
      for (const blk of a.bonus.values()) for (const st of STATS) expect(Number.isInteger(blk[st]) && blk[st] >= 0).toBe(true);
      for (const g of a.grants) expect(Number.isInteger(g.amount) && g.amount > 0).toBe(true);
      // Bonuses only land on structures that field units or a tower.
      for (const uid of a.bonus.keys()) expect(fights(input.structures.find((s) => s.uid === uid)!.kind)).toBe(true);
      // The bonus map is exactly the sum of the stat grants.
      const sum = new Map<number, Record<string, number>>();
      for (const g of a.grants) if (g.to !== null) { const m = sum.get(g.to) ?? { ...NO_BONUS }; m[g.stat] = (m[g.stat] ?? 0) + g.amount; sum.set(g.to, m); }
      expect(new Map([...a.bonus].map(([k, v]) => [k, { ...v }]))).toEqual(sum);
    }), { numRuns: 300 });
  });

  it("an empty settlement resolves to nothing", () => {
    const r = resolveEffects({ board: board(), structures: [] });
    expect([r.bonus.size, r.income.size, r.grants.length]).toEqual([0, 0, 0]);
  });
});

describe("rules text from data (0.9.0 Q1)", () => {
  it("every structure's text is generated from its effects", () => {
    for (const k of STRUCTURE_KINDS) {
      const info = STRUCTURES[k];
      expect(info.text).toBe(structureText(info, 1));
      for (const e of info.effects) expect(info.text).toContain(effectText(e, 1, info.role === "tower").replace(/\.$/, ""));
    }
  });

  it("all levels print as a/b/c, one level as its number", () => {
    const e: Effect = { shape: "give", stat: "hp", amount: [20, 40, 60] };
    expect(effectText(e)).toBe("Neighbouring units get +20/40/60 Health.");
    expect(effectText(e, 3)).toBe("Neighbouring units get +60 Health.");
    expect(effectText({ shape: "income", currency: "silver", amount: [2, 2, 2] })).toBe("Pays 2 Silver each round.");
  });

  it("each shape has a sentence", () => {
    expect(effectText({ shape: "give", stat: "crit", amount: [5, 10, 15], to: "melee" }, 1)).toBe("Neighbouring Melee units get +5% Crit.");
    expect(effectText({ shape: "self", stat: "damage", amount: [4, 8, 12], per: { neighbour: "beast" } }, 1)).toBe("Its units get +4 Damage per neighbouring Beast structure.");
    expect(effectText({ shape: "self", stat: "damage", amount: [2, 4, 6], per: { neighbour: "folk" } }, 1, true)).toBe("It gets +2 Damage per neighbouring Folk structure.");
    expect(effectText({ shape: "give", stat: "armor", amount: [1, 2, 3], per: { owned: "melee" }, where: { on: "scree", mode: "extra", extra: [2, 4, 6] } }, 1))
      .toBe("Neighbouring units get +1 Armor per Melee structure you own; on Scree, 2 more.");
    expect(effectText({ shape: "income", currency: "silver", amount: [1, 2, 3], where: { on: "thicket", mode: "double" } }, 1)).toBe("Pays 1 Silver each round, doubled on Thicket.");
    expect(effectText({ shape: "income", currency: "insight", amount: [1, 2, 3], where: { nextTo: "crag", mode: "only" } }, 1)).toBe("Next to a Crag: pays 1 Insight each round.");
    expect(effectText({ shape: "give", stat: "hp", amount: [4, 8, 12], growth: true }, 1)).toBe("Neighbouring units get +4 Health more for each round it has stood.");
    expect(effectText({ shape: "self", stat: "hp", amount: [1, 1, 1], per: { emptyHex: true } }, 1)).toBe("Its units get +1 Health per empty colonized hex.");
    expect(effectText({ shape: "self", stat: "hp", amount: [1, 1, 1], per: { silver: 5 } }, 1)).toBe("Its units get +1 Health per 5 Silver held.");
    expect(effectText({ shape: "income", currency: "silver", amount: [1, 1, 1], per: { kin: true, max: 2 } }, 1)).toBe("Pays 1 Silver each round per Kin working it (at most 2).");
  });
});

describe("placement previews and summaries", () => {
  it("a moved or new structure resolves as if it stood there", () => {
    const b = board();
    const [n1, n2] = ring(b);
    const input = { board: b, structures: [put(1, "spear-camp", n1!), put(2, "field", b.tiles.find((t) => !ring(b).includes(t.id) && t.id !== centre(b))!.id)] };
    expect(resolveEffects(input).bonus.get(1)?.hp ?? 0).toBe(0);
    expect(resolveEffects(withPlacement(input, { uid: 2 }, centre(b))).bonus.get(1)!.hp).toBe(20);
    const added = withPlacement(input, { kind: "shieldwall-camp", level: 2 }, n2!);
    expect(added.structures.at(-1)).toEqual({ uid: 3, kind: "shieldwall-camp", tile: n2, level: 2, kin: 0 });
    expect(resolveEffects(added).bonus.get(1)?.armor ?? 0).toBe(boardNeighbors(b, n2!).includes(n1!) ? 4 : 0);
  });

  it("summaries name what a structure gives and gets", () => {
    const b = board();
    const [n1, n2] = ring(b);
    const st = [put(1, "field", centre(b)), put(2, "spear-camp", n1!), put(3, "sling-camp", n2!)];
    const r = resolveEffects({ board: b, structures: st });
    expect(effectSummary(r, 1, st)).toEqual({ gives: ["Pays 1 Silver a round", "+20 Health to 2 neighbours"], gets: [] });
    expect(effectSummary(r, 2, st).gets).toContain("+20 Health from Field");
    const solo = [put(1, "field", centre(b)), put(2, "spear-camp", n1!)];
    expect(effectSummary(resolveEffects({ board: b, structures: solo }), 1, solo).gives).toEqual(["Pays 1 Silver a round", "+20 Health to Spear Camp"]);
  });
});

describe("placement preview", () => {
  it("the placed structure's line is its whole bonus; neighbours show only what changes", () => {
    const b = board();
    const [n1, n2] = ring(b);
    const input = { board: b, structures: [put(1, "spear-camp", n1!), put(2, "field", n2!)] };
    const lines = placementPreview(input, { kind: "shieldwall-camp" }, centre(b));
    const placed = lines.find((l) => l.placed)!;
    expect(placed).toMatchObject({ uid: 3, tile: centre(b), silver: 0, insight: 0 });
    const after = resolveEffects(withPlacement(input, { kind: "shieldwall-camp" }, centre(b)));
    expect(placed.bonus).toEqual(after.bonus.get(3) ?? NO_BONUS);
    expect(lines.find((l) => l.uid === 1)!.bonus).toEqual({ ...NO_BONUS, armor: 2 });
    expect(lines.filter((l) => !l.placed).every((l) => STATS.some((k) => l.bonus[k] !== 0) || l.silver !== 0 || l.insight !== 0)).toBe(true);
  });

  it("moving a structure shows what others lose as negatives, and income it would pay", () => {
    const b = board();
    const [n1] = ring(b);
    const far = b.tiles.find((t) => !ring(b).includes(t.id) && t.id !== centre(b) && !boardNeighbors(b, t.id).includes(n1!))!.id;
    const input = { board: b, structures: [put(1, "field", centre(b)), put(2, "spear-camp", n1!)] };
    const lines = placementPreview(input, { uid: 1 }, far);
    expect(lines.find((l) => l.uid === 2)!.bonus.hp).toBe(-20);
    expect(lines.find((l) => l.uid === 1)).toMatchObject({ placed: true, silver: 1 });
  });

  it("a placement that changes nothing for others has only the placed line", () => {
    const b = board();
    const lines = placementPreview({ board: b, structures: [] }, { kind: "spear-camp" }, centre(b));
    expect(lines).toEqual([{ tile: centre(b), uid: 1, placed: true, bonus: NO_BONUS, silver: 0, insight: 0 }]);
  });

  it("preview lines equal the difference of the two resolutions (property)", () => {
    const b = board();
    const tiles = b.tiles.map((t) => t.id);
    fc.assert(fc.property(
      fc.uniqueArray(fc.constantFrom(...tiles), { minLength: 2, maxLength: 8 }),
      fc.array(fc.constantFrom(...STRUCTURE_KINDS), { minLength: 8, maxLength: 8 }),
      (spots, kinds) => {
        const [target, ...rest] = spots;
        const structures = rest.map((t, i) => put(i + 1, kinds[i]!, t, 1 + (i % 3), i % 3));
        const input = { board: b, structures };
        const before = resolveEffects(input);
        const after = resolveEffects(withPlacement(input, { kind: kinds[7]! }, target!));
        const lines = placementPreview(input, { kind: kinds[7]! }, target!);
        const placedUid = structures.length + 1;
        // Every structure whose bonus or income changes has a line, and the placed one always does.
        const NO_INCOME = { silver: 0, insight: 0 };
        const expected = [...structures.map((s) => s.uid), placedUid].filter((uid) => {
          if (uid === placedUid) return true;
          const a = after.bonus.get(uid) ?? NO_BONUS;
          const p = before.bonus.get(uid) ?? NO_BONUS;
          const ai = after.income.get(uid) ?? NO_INCOME;
          const bi = before.income.get(uid) ?? NO_INCOME;
          return STATS.some((k) => a[k] !== p[k]) || ai.silver !== bi.silver || ai.insight !== bi.insight;
        });
        expect(lines.map((l) => l.uid).sort((x, y) => x - y)).toEqual(expected.sort((x, y) => x - y));
        expect(lines.filter((l) => l.placed).map((l) => l.uid)).toEqual([placedUid]);
        for (const l of lines) {
          const a = after.bonus.get(l.uid) ?? NO_BONUS;
          const p = l.placed ? NO_BONUS : (before.bonus.get(l.uid) ?? NO_BONUS);
          for (const k of STATS) expect(l.bonus[k]).toBe(a[k] - p[k]);
          const ai = after.income.get(l.uid) ?? NO_INCOME;
          const bi = l.placed ? NO_INCOME : (before.income.get(l.uid) ?? NO_INCOME);
          expect({ silver: l.silver, insight: l.insight }).toEqual({ silver: ai.silver - bi.silver, insight: ai.insight - bi.insight });
        }
      },
    ));
  });
});

describe("preview text", () => {
  it("lists non-zero values in a fixed order with signs", () => {
    expect(previewText({ ...NO_BONUS, hp: 20, armor: 2, crit: 5 }, 1, 0)).toBe("+20 HP +2 Arm +5% Crit +1 Silver");
    expect(previewText({ ...NO_BONUS, damage: -4, regen: 1, mending: 3 }, 0, 2)).toBe("-4 Dmg +1 Regen +3 Mend +2 Insight");
    expect(previewText(NO_BONUS)).toBe("");
  });
});

describe("generated text, exact", () => {
  // The rules text players read, pinned word for word: all levels, then level 2.
  const TEXT: Record<StructureKind, [string, string]> = {
    "spear-camp": ["Sends one Spearman per Kin. Neighbouring Melee units get +5/10/15% Crit.", "Sends one Spearman per Kin. Neighbouring Melee units get +10% Crit."],
    "sling-camp": ["Sends one Slinger per Kin. Slingers attack from range 5.", "Sends one Slinger per Kin. Slingers attack from range 5."],
    "shieldwall-camp": ["Sends one Shieldbearer per Kin. Neighbouring units get +2/4/6 Armor.", "Sends one Shieldbearer per Kin. Neighbouring units get +4 Armor."],
    "herb-hut": ["Sends one Herbwife per Kin. Herbwives mend the most hurt ally in range 5.", "Sends one Herbwife per Kin. Herbwives mend the most hurt ally in range 5."],
    field: [
      "Pays 1/2/3 Silver each round. Neighbouring units get +20/40/60 Health. On Loam: neighbouring units get +4/8/12 Health more for each round it has stood.",
      "Pays 2 Silver each round. Neighbouring units get +40 Health. On Loam: neighbouring units get +8 Health more for each round it has stood.",
    ],
    woodshed: ["Next to a Grove: pays 1/2/3 Silver each round. Neighbouring Ranged units get +2/4/6 Damage.", "Next to a Grove: pays 2 Silver each round. Neighbouring Ranged units get +4 Damage."],
    quarry: [
      "On Scree: pays 2/4/6 Silver each round. On Scree: pays 1/2/3 Silver each round per Kin working it (at most 2).",
      "On Scree: pays 4 Silver each round. On Scree: pays 2 Silver each round per Kin working it (at most 2).",
    ],
    "watch-fire": [
      "Shoots a bolt every 2 seconds (range 6). It gets +2/4/6 Damage per neighbouring Folk structure.",
      "Shoots a bolt every 2 seconds (range 6). It gets +4 Damage per neighbouring Folk structure.",
    ],
    "mead-hall": [
      "Pays 1/2/3 Insight each round per neighbouring Levy structure. Neighbouring units get +1/2/3 Regen.",
      "Pays 2 Insight each round per neighbouring Levy structure. Neighbouring units get +2 Regen.",
    ],
    smithy: ["Neighbouring units get +1/2/3 Armor per Melee structure you own; on Scree, 2/4/6 more.", "Neighbouring units get +2 Armor per Melee structure you own; on Scree, 4 more."],
    "market-square": ["Pays 2/4/6 Silver each round. Pays 1/2/3 Silver each round per neighbouring Trade structure.", "Pays 4 Silver each round. Pays 2 Silver each round per neighbouring Trade structure."],
    "hunting-blind": ["Pays 1/2/3 Silver each round, doubled on Thicket. Neighbouring units get +3/6/9 Damage.", "Pays 2 Silver each round, doubled on Thicket. Neighbouring units get +6 Damage."],
    "boar-run": ["Sends 2 Boars, no Kin needed. Its units get +4/8/12 Damage per neighbouring Beast structure.", "Sends 2 Boars, no Kin needed. Its units get +8 Damage per neighbouring Beast structure."],
    "rune-stone": ["Next to a Crag: pays 1/2/3 Insight each round. Neighbouring Healer units get +4/8/12 Mending.", "Next to a Crag: pays 2 Insight each round. Neighbouring Healer units get +8 Mending."],
  };
  for (const k of STRUCTURE_KINDS) {
    it(`${k}`, () => {
      expect(structureText(STRUCTURES[k])).toBe(TEXT[k][0]);
      expect(structureText(STRUCTURES[k], 2)).toBe(TEXT[k][1]);
    });
  }

  it("a/b/c collapses only when all three levels match", () => {
    expect(amountText([3, 3, 3])).toBe("3");
    expect(amountText([1, 1, 2])).toBe("1/1/2");
    expect(amountText([1, 2, 2])).toBe("1/2/2");
    expect(amountText([1, 2, 3], 9)).toBe("3");
    expect(amountText([1, 2, 3], 0)).toBe("1");
  });
});

describe("count edge cases", () => {
  it("per empty colonized hex skips features, the Longhearth, uncolonized and occupied hexes", () => {
    const g = generateBoard(3);
    const [n1, n2, n3] = boardNeighbors(g, g.hearth);
    let b: Board = { ...g, tiles: g.tiles.map((t) => ({ ...t, colonized: false, feature: null })) };
    for (const id of [g.hearth, n1!, n2!, n3!]) b = at(b, id, { colonized: true });
    b = at(b, n3!, { feature: "grove" });
    const s = put(1, "spear-camp", n1!);
    const input = { board: b, structures: [s] };
    expect(one({ shape: "self", stat: "hp", amount: [1, 2, 3], per: { emptyHex: true } }, s, input)).toBe(1); // only n2
  });

  it("a give without growth ignores age", () => {
    const b = board();
    const [n1] = ring(b);
    const r = resolveEffects({ board: at(b, centre(b), { type: "meadow" }), structures: [put(1, "field", centre(b), 1, 0, 5), put(2, "spear-camp", n1!)] });
    expect(r.bonus.get(2)!.hp).toBe(20);
  });

  it("grants come out the same, in the same order, whatever order structures are given in", () => {
    const b = board();
    const [n1, n2, n3] = ring(b);
    const st = [put(3, "field", centre(b)), put(1, "spear-camp", n1!), put(2, "shieldwall-camp", n2!), put(4, "smithy", n3!)];
    const a = resolveEffects({ board: b, structures: st });
    const r = resolveEffects({ board: b, structures: [...st].reverse() });
    expect(r.grants).toEqual(a.grants);
    expect(a.grants.map((g) => g.from)).toEqual([...a.grants.map((g) => g.from)].sort((x, y) => x - y));
    expect(placementPreview({ board: b, structures: [...st].reverse() }, { kind: "field" }, ring(b)[3]!).map((l) => l.uid))
      .toEqual(placementPreview({ board: b, structures: st }, { kind: "field" }, ring(b)[3]!).map((l) => l.uid).sort((x, y) => x - y));
  });
});

describe("summaries and previews, more", () => {
  it("names Insight income, self bonuses and gets from itself, and only this structure's gives", () => {
    const b = board();
    const [n1, n2] = ring(b);
    const st = [put(1, "mead-hall", centre(b)), put(2, "spear-camp", n1!), put(3, "watch-fire", n2!)];
    const field = [...st, put(4, "field", boardNeighbors(b, n2!).find((t) => t !== centre(b) && !ring(b).includes(t))!)];
    const r = resolveEffects({ board: b, structures: field });
    expect(effectSummary(r, 1, field).gives).toEqual(["Pays 1 Insight a round", "+1 Regen to 2 neighbours"]);
    expect(effectSummary(r, 3, field)).toEqual({ gives: [], gets: ["+1 Regen from Mead Hall", "+4 Damage from itself", "+20 Health from Field"] });
    expect(effectSummary(r, 4, field).gives).toEqual(["Pays 1 Silver a round", "+20 Health to 2 neighbours"]);
  });

  it("a neighbour whose income alone changes still gets a line", () => {
    const b = board();
    const [n1] = ring(b);
    const input = { board: b, structures: [put(1, "market-square", centre(b))] };
    const lines = placementPreview(input, { kind: "field" }, n1!);
    expect(lines.find((l) => l.uid === 1)).toEqual({ tile: centre(b), uid: 1, placed: false, bonus: NO_BONUS, silver: 1, insight: 0 });
    const levy = placementPreview({ board: b, structures: [put(1, "mead-hall", centre(b))] }, { kind: "spear-camp" }, n1!);
    expect(levy.find((l) => l.uid === 1)).toEqual({ tile: centre(b), uid: 1, placed: false, bonus: NO_BONUS, silver: 0, insight: 1 });
    const moved = placementPreview({ board: b, structures: [put(1, "market-square", centre(b)), put(2, "field", n1!)] }, { uid: 2 }, n1!);
    expect(moved.find((l) => l.uid === 2)).toEqual({ tile: n1, uid: 2, placed: true, bonus: NO_BONUS, silver: 1, insight: 0 });
  });
});

describe("effect summary sums grants per neighbour", () => {
  it("two Health grants to one neighbour read as one amount, not as two neighbours", () => {
    const b0 = board();
    const [n1, n2] = ring(b0);
    // A level-1 Field on Loam, 5 rounds old: +20 Health and +4 x 5 = +20 more from growth, to the same Spear Camp.
    const b = at(b0, centre(b0), { type: "loam" });
    const structures = [put(1, "field", centre(b), 1, 0, 5), put(2, "spear-camp", n1!)];
    const r = resolveEffects({ board: b, structures });
    expect(r.grants.filter((g) => g.from === 1 && g.to === 2)).toHaveLength(2);
    expect(effectSummary(r, 1, structures).gives).toEqual(["Pays 1 Silver a round", "+40 Health to Spear Camp"]);
    // With a second neighbour getting the same total, the two group again.
    const two = [...structures, put(3, "shieldwall-camp", n2!)];
    expect(effectSummary(resolveEffects({ board: b, structures: two }), 1, two).gives).toContain("+40 Health to 2 neighbours");
  });

  it("equal totals to several neighbours still group as N neighbours", () => {
    const b = board();
    const [n1, n2] = ring(b);
    const structures = [put(1, "field", centre(b)), put(2, "spear-camp", n1!), put(3, "sling-camp", n2!)];
    expect(effectSummary(resolveEffects({ board: b, structures }), 1, structures).gives).toContain("+20 Health to 2 neighbours");
  });
});
