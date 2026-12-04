import type { InspectInfo } from "./debug-api.ts";
import { onPress } from "./press.ts";
import { FEATURE_INFO, LONGHEARTH_INFO, STRUCTURES, TILE_INFO, boardNeighbors, effectSummary, resolveEffects, structureAt, structureText, type RunState } from "@clanfall/core";

/** What can be done on this hex right now, ignoring cost (the command refuses with a reason if it cannot be paid). */
export function inspectInfo(state: RunState, id: number): InspectInfo | null {
  const board = state.board;
  const t = board.tiles[id];
  if (!t) return null;
  const hearth = id === board.hearth;
  const type = TILE_INFO[t.type];
  const feature = t.feature ? FEATURE_INFO[t.feature] : null;
  const s = structureAt(state, id);
  const info = s ? STRUCTURES[s.kind] : null;
  const summary = s ? effectSummary(resolveEffects(state), s.uid, state.structures) : { gives: [], gets: [] };
  const frontier = !t.colonized && !t.feature && boardNeighbors(board, id).some((n) => board.tiles[n]?.colonized);
  return {
    id,
    uid: s?.uid ?? null,
    title: hearth ? LONGHEARTH_INFO.name : info ? info.name : feature ? feature.name : `${type.name} hex`,
    type: type.name,
    feature: feature?.name ?? "none",
    colonized: t.colonized ? "colonized" : "uncolonized",
    structure: hearth ? LONGHEARTH_INFO.name : info ? info.name : "nothing",
    kin: s && info && info.kinCap > 0 ? `${s.kin} / ${info.kinCap}` : "none",
    coords: `${t.q}, ${t.r}`,
    text: hearth ? LONGHEARTH_INFO.summary : s && info ? structureText(info, s.level) : feature ? feature.summary : type.summary,
    gives: summary.gives,
    gets: summary.gets,
    actions: [
      ...(frontier ? (["colonize"] as const) : []),
      ...(s && info && info.kinCap > 0 ? (["staff", "unstaff"] as const) : []),
      ...(s ? (["sell"] as const) : []),
    ],
  };
}

const FIELDS = ["title", "type", "feature", "colonized", "structure", "kin", "coords", "text"] as const;
const ACTIONS = ["colonize", "staff", "unstaff", "sell"] as const;
export type InspectAction = (typeof ACTIONS)[number];

export class InspectPanel {
  constructor(private readonly root: HTMLElement, onClose: () => void, onAction: (a: InspectAction) => void) {
    onPress(root.querySelector<HTMLButtonElement>("[data-testid=inspect-close]")!, onClose);
    for (const a of ACTIONS) onPress(root.querySelector<HTMLButtonElement>(`[data-testid=action-${a}]`)!, () => onAction(a));
  }

  show(info: InspectInfo | null): void {
    this.root.hidden = info === null;
    if (!info) return;
    for (const f of FIELDS) this.root.querySelector(`[data-testid=inspect-${f}]`)!.textContent = info[f];
    for (const list of ["gives", "gets"] as const) {
      const ul = this.root.querySelector<HTMLElement>(`[data-testid=inspect-${list}]`)!;
      ul.replaceChildren(...info[list].map((line) => Object.assign(document.createElement("li"), { textContent: line })));
      ul.parentElement!.hidden = info[list].length === 0;
    }
    for (const a of ACTIONS) this.root.querySelector<HTMLButtonElement>(`[data-testid=action-${a}]`)!.hidden = !info.actions.includes(a);
  }
}
