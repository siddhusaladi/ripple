// Plan-view badges on the map (DOM, crisp at any size): at each place where routes cross, when each
// actor would get there if nobody stopped. Shown only before a replay; see src/game/plan.ts.
import { actorColor, meetings, plannedRoutes } from "../game/plan";
import type { TimelineController } from "../game/TimelineController";
import type { SimulationResult } from "../simulation/types";

export class PlanLayer {
  private builtFor: SimulationResult | null = null;
  private readonly badges: HTMLElement[] = [];

  constructor(
    private readonly layer: HTMLElement,
    private readonly cols: number,
    private readonly rows: number,
  ) {}

  update(tl: TimelineController, show: boolean): void {
    const visible = show && tl.phase === "ready";
    if (visible && this.builtFor !== tl.result) this.rebuild(tl);
    for (const badge of this.badges) badge.hidden = !visible;
  }

  private rebuild(tl: TimelineController): void {
    for (const badge of this.badges) badge.remove();
    this.badges.length = 0;
    const puzzle = tl.puzzle;
    for (const meeting of meetings(puzzle, plannedRoutes(puzzle, tl.result))) {
      const node = puzzle.nodes.find((n) => n.id === meeting.nodeId)!;
      const badge = document.createElement("div");
      badge.className = "meet";
      badge.title = "When each would get here if nobody stopped (seconds after 7:00)";
      for (const { actorId, tick } of meeting.etas) {
        const row = document.createElement("div");
        const name = document.createElement("b");
        name.style.color = actorColor(puzzle, actorId);
        const label = puzzle.actors.find((a) => a.id === actorId)?.label.replace(/^the /, "") ?? actorId;
        const full = document.createElement("span");
        full.className = "full";
        full.textContent = label;
        const short = document.createElement("span");
        short.className = "short";
        short.textContent = label.charAt(0).toUpperCase();
        name.append(full, short);
        row.append(name, ` :${String(tick).padStart(2, "0")}`);
        badge.append(row);
      }
      badge.style.left = `${((node.x + 0.5) / this.cols) * 100}%`;
      badge.style.top = `${((node.y + 0.5) / this.rows) * 100}%`;
      this.layer.append(badge);
      this.badges.push(badge);
    }
    this.builtFor = tl.result;
  }
}
