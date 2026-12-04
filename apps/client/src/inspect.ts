import type { InspectInfo } from "./debug-api.ts";
import { FEATURE_INFO, LONGHEARTH_INFO, TILE_INFO, type Board } from "@clanfall/core";

export function inspectInfo(board: Board, id: number): InspectInfo | null {
  const t = board.tiles[id];
  if (!t) return null;
  const hearth = id === board.hearth;
  const type = TILE_INFO[t.type];
  const feature = t.feature ? FEATURE_INFO[t.feature] : null;
  return {
    id,
    title: hearth ? LONGHEARTH_INFO.name : feature ? feature.name : `${type.name} hex`,
    type: type.name,
    feature: feature?.name ?? "none",
    colonized: t.colonized ? "colonized" : "uncolonized",
    structure: hearth ? LONGHEARTH_INFO.name : "nothing",
    coords: `${t.q}, ${t.r}`,
    text: hearth ? LONGHEARTH_INFO.summary : feature ? feature.summary : type.summary,
  };
}

const FIELDS = ["title", "type", "feature", "colonized", "structure", "coords", "text"] as const;

export class InspectPanel {
  constructor(private readonly root: HTMLElement, onClose: () => void) {
    root.querySelector<HTMLButtonElement>("[data-testid=inspect-close]")!.addEventListener("click", onClose);
  }

  show(info: InspectInfo | null): void {
    this.root.hidden = info === null;
    if (!info) return;
    for (const f of FIELDS) this.root.querySelector(`[data-testid=inspect-${f}]`)!.textContent = info[f];
  }
}
